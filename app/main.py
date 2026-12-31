from __future__ import annotations

import functools
import hashlib
import hmac
import io
import json
import os
import time
from collections import OrderedDict, defaultdict, deque
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from fastapi import Cookie, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from PIL import Image, ImageDraw
from pydantic import BaseModel, Field

from .db import (
    AUGURIES_EN,
    AUGURIES_ES,
    VALID_CLIENT_EVENTS,
    VALID_REACTIONS,
    admin_delete_star,
    admin_update_star,
    create_star,
    get_admin_overview,
    get_sky_snapshot,
    get_star_by_slug,
    init_db,
    react_star,
    record_bot_preview,
    record_event,
    search_public_stars,
    spark_star,
)
from .og_card import render_og_card

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_HTTPS_BASE = os.environ.get("PUBLIC_HTTPS_BASE", "https://2026.deft.work").rstrip("/")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "").strip()
SESSION_SECRET = os.environ.get("SESSION_SECRET", "nv2026-deft-work-session-secret").strip()
ADMIN_COOKIE = "nv2026_admin_session"

app = FastAPI(title="Nochevieja 2026 · 2026.deft.work", docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


class SlidingRateLimiter:
    def __init__(self, max_hits: int, window_seconds: int) -> None:
        self.max_hits = max_hits
        self.window = window_seconds
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        q = self.hits[key]
        while q and now - q[0] > self.window:
            q.popleft()
        if len(q) >= self.max_hits:
            return False
        q.append(now)
        return True


# Generous per-IP limits so shared dinner Wi-Fi / mobile CGNAT never hits false 429s at 22:00
create_limiter = SlidingRateLimiter(max_hits=60, window_seconds=600)
spark_limiter = SlidingRateLimiter(max_hits=180, window_seconds=60)
event_limiter = SlidingRateLimiter(max_hits=240, window_seconds=60)
login_limiter = SlidingRateLimiter(max_hits=8, window_seconds=300)

# In-memory LRU cache for 1200x630 OpenGraph PNG cards (absorbs WhatsApp/Telegram bursts in <0.1ms)
_OG_STAR_CACHE_MAX = 512
_OG_STAR_TTL_SEC = 900.0
_og_star_cache: OrderedDict[str, tuple[float, bytes]] = OrderedDict()
_og_home_cache: tuple[float, bytes] | None = None


def _invalidate_og_cache(slug: str | None = None) -> None:
    global _og_home_cache
    _og_home_cache = None
    if slug:
        _og_star_cache.pop(slug.strip().lower(), None)
    else:
        _og_star_cache.clear()


def _get_cached_home_og() -> bytes:
    global _og_home_cache
    now = time.monotonic()
    if _og_home_cache and now < _og_home_cache[0]:
        return _og_home_cache[1]
    sky = get_sky_snapshot(limit=16)
    png = render_og_card(star=None, total_stars=sky["total_stars"])
    _og_home_cache = (now + 30.0, png)
    return png


def _get_cached_star_og(slug: str) -> bytes:
    clean = slug.strip().lower()[:16]
    now = time.monotonic()
    cached = _og_star_cache.get(clean)
    if cached and now < cached[0]:
        _og_star_cache.move_to_end(clean)
        return cached[1]
    star = get_star_by_slug(clean, increment_view=False)
    sky = get_sky_snapshot(limit=16)
    png = render_og_card(star=star, total_stars=sky["total_stars"])
    if star is not None:
        _og_star_cache[clean] = (now + _OG_STAR_TTL_SEC, png)
        _og_star_cache.move_to_end(clean)
        while len(_og_star_cache) > _OG_STAR_CACHE_MAX:
            _og_star_cache.popitem(last=False)
    return png


@functools.lru_cache(maxsize=1)
def _render_favicon_png() -> bytes:
    img = Image.new("RGBA", (32, 32), (7, 10, 24, 255))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([1, 1, 30, 30], radius=7, fill=(12, 18, 41, 255), outline=(246, 204, 114, 150), width=1)
    pts = [(16, 4), (19, 13), (28, 16), (19, 19), (16, 28), (13, 19), (4, 16), (13, 13)]
    d.polygon(pts, fill=(246, 204, 114, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _client_ip(request: Request) -> str:
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _safe_json_for_script(payload: dict[str, Any]) -> str:
    return json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")


def _make_admin_token() -> str:
    material = f"nv2026-admin-v1:{ADMIN_PASSWORD}".encode("utf-8")
    return hmac.new(SESSION_SECRET.encode("utf-8"), material, hashlib.sha256).hexdigest()


def _is_admin_authed(cookie_val: str | None) -> bool:
    if not ADMIN_PASSWORD:
        return False
    if not cookie_val:
        return False
    return hmac.compare_digest(cookie_val, _make_admin_token())


def require_admin(
    nv2026_admin_session: str | None = Cookie(default=None),
) -> None:
    if not ADMIN_PASSWORD:
        raise HTTPException(
            status_code=503,
            detail="ADMIN_PASSWORD no está configurada en el servidor.",
        )
    if not _is_admin_authed(nv2026_admin_session):
        raise HTTPException(status_code=401, detail="Sesión de administrador requerida.")


def _set_admin_cookie(response: Response, request: Request) -> None:
    is_https = (
        request.headers.get("x-forwarded-proto") == "https"
        or request.url.scheme == "https"
    )
    response.set_cookie(
        key=ADMIN_COOKIE,
        value=_make_admin_token(),
        httponly=True,
        samesite="lax",
        secure=is_https,
        max_age=14 * 24 * 3600,
    )


def _classify_bot(ua: str) -> tuple[str, str, str] | None:
    """Return ('social'|'crawler', platform_label, short_ua) when User-Agent is an automated bot."""
    low = (ua or "").lower()
    if not low:
        return ("crawler", "Monitor", "Sin User-Agent")
    if "whatsapp" in low:
        return ("social", "WhatsApp", "WhatsApp Preview")
    if "telegrambot" in low or ("telegram" in low and "mozilla" not in low):
        return ("social", "Telegram", "TelegramBot")
    if "twitterbot" in low:
        return ("social", "X / Twitter", "Twitterbot")
    if "facebookexternalhit" in low or "facebot" in low or "meta-externalagent" in low:
        return ("social", "Facebook / Instagram", "Meta ExternalHit")
    if "discordbot" in low:
        return ("social", "Discord", "Discordbot")
    if "slackbot" in low or "slack-imgproxy" in low:
        return ("social", "Slack", "Slackbot")
    if "linkedinbot" in low:
        return ("social", "LinkedIn", "LinkedInBot")
    if "applebot" in low or ("cfnetwork" in low and "darwin" in low and "safari" not in low):
        return ("social", "iMessage / Apple", "Apple Preview")

    crawler_markers = (
        "python-httpx",
        "python-requests",
        "curl/",
        "wget/",
        "go-http-client",
        "uptime",
        "googlebot",
        "bingbot",
        "duckduckbot",
        "yandexbot",
        "baiduspider",
        "ahrefsbot",
        "semrushbot",
        "bytespider",
        "gptbot",
        "claudebot",
        "headlesschrome",
    )
    for marker in crawler_markers:
        if marker in low:
            return ("crawler", "Monitor / Crawler", marker)
    return None


def _visitor_dimensions(request: Request) -> list[tuple[str, str]]:
    ua = (request.headers.get("user-agent") or "").lower()
    if any(k in ua for k in ("ipad", "tablet")):
        device = "Tablet"
    elif any(k in ua for k in ("mobile", "android", "iphone")):
        device = "Móvil"
    else:
        device = "Ordenador"

    accept_lang = request.headers.get("accept-language") or ""
    first_lang = accept_lang.split(",", 1)[0].split(";", 1)[0].strip().lower()
    lang_code = first_lang.split("-", 1)[0][:6] if first_lang else "otro"
    if not lang_code:
        lang_code = "otro"

    ref = (request.headers.get("referer") or "").strip()
    ref_label = "Directo / WhatsApp / App"
    if ref:
        try:
            host = urlparse(ref).netloc.lower().replace("www.", "")
            if host and host != "2026.deft.work":
                ref_label = host[:40]
            elif host == "2026.deft.work":
                ref_label = "Interno (2026.deft.work)"
        except Exception:
            pass

    return [
        ("device", device),
        ("lang", lang_code),
        ("referrer", ref_label),
    ]


@app.on_event("startup")
def on_startup() -> None:
    init_db()


class CreateStarPayload(BaseModel):
    recipient: str = Field(..., min_length=1, max_length=48)
    sender: str = Field(..., min_length=1, max_length=48)
    message: str = Field(..., min_length=3, max_length=380)
    palette: str = Field(default="gold", max_length=16)
    lang: str = Field(default="es", max_length=4)
    unlock_midnight: bool = Field(default=False)
    is_public: bool = Field(default=True)
    parent_slug: str | None = Field(default=None, max_length=16)


class ReactStarPayload(BaseModel):
    kind: str = Field(default="spark", max_length=12)


class ClientEventPayload(BaseModel):
    event: str = Field(..., min_length=2, max_length=32)
    slug: str | None = Field(default=None, max_length=16)


class AdminLoginPayload(BaseModel):
    password: str = Field(..., min_length=1, max_length=128)


class AdminStarPatchPayload(BaseModel):
    is_public: bool | None = None
    recipient: str | None = Field(default=None, max_length=48)
    sender: str | None = Field(default=None, max_length=48)
    message: str | None = Field(default=None, max_length=380)
    palette: str | None = Field(default=None, max_length=16)
    unlock_midnight: bool | None = None


def _render_page(request: Request, star: dict[str, Any] | None = None) -> HTMLResponse:
    sky = get_sky_snapshot(limit=160)
    if star:
        lang = star.get("lang", "es")
        rec = star["recipient"]
        snd = star["sender"]
        slug = star["slug"]
        if lang == "en":
            meta_title = f"✦ {snd} lit a star for {rec} · New Year's Eve 2026"
            meta_desc = f"Open star #{star['number']:04d} in the shared sky of 2026 — includes a personal dedication and a 2027 augury."
        else:
            meta_title = f"✦ {snd} ha encendido una estrella para {rec} · Nochevieja 2026"
            meta_desc = f"Abre la estrella #{star['number']:04d} del cielo de Nochevieja 2026 — incluye una dedicatoria personal y tu augurio para 2027."
        canonical_url = f"{PUBLIC_HTTPS_BASE}/d/{slug}"
        og_image_url = f"{PUBLIC_HTTPS_BASE}/og/{slug}.png"
    else:
        meta_title = "Nochevieja 2026 · Enciende una estrella para quien iluminó tu año"
        meta_desc = (
            "Dedica una estrella con constelación y augurio de 2027, quema en chispas lo malo de 2026 "
            "y celebra las 12 campanadas bajo un cielo compartido en tiempo real."
        )
        canonical_url = f"{PUBLIC_HTTPS_BASE}/"
        og_image_url = f"{PUBLIC_HTTPS_BASE}/og/home.png"

    boot_data = {
        "baseUrl": PUBLIC_HTTPS_BASE,
        "focusedStar": star,
        "sky": sky,
        "auguries": {
            "es": AUGURIES_ES,
            "en": AUGURIES_EN,
        },
    }

    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "meta_title": meta_title,
            "meta_desc": meta_desc,
            "canonical_url": canonical_url,
            "og_image_url": og_image_url,
            "boot_json": _safe_json_for_script(boot_data),
            "total_stars": sky["total_stars"],
        },
    )


@app.get("/favicon.ico")
@app.get("/favicon.png")
def favicon() -> Response:
    return Response(
        content=_render_favicon_png(),
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/", response_class=HTMLResponse)
def home(request: Request) -> HTMLResponse:
    bot = _classify_bot(request.headers.get("user-agent", ""))
    if bot is None:
        record_event("home_view", dimensions=_visitor_dimensions(request))
    elif bot[0] == "social":
        record_bot_preview("home", bot[1], bot[2])
    return _render_page(request, star=None)


@app.get("/d/{slug}", response_class=HTMLResponse)
def view_dedication(slug: str, request: Request) -> HTMLResponse:
    bot = _classify_bot(request.headers.get("user-agent", ""))
    is_human = bot is None
    star = get_star_by_slug(slug, increment_view=is_human)
    if is_human and star:
        record_event("star_view", dimensions=_visitor_dimensions(request))
    elif bot and bot[0] == "social":
        record_bot_preview(slug, bot[1], bot[2])
    return _render_page(request, star=star)


@app.get("/og/home.png")
def og_home(request: Request) -> Response:
    bot = _classify_bot(request.headers.get("user-agent", ""))
    if bot and bot[0] == "social":
        record_bot_preview("home", bot[1], bot[2])
    png = _get_cached_home_og()
    return Response(
        content=png,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=300"},
    )


@app.get("/og/{slug}.png")
def og_star(slug: str, request: Request) -> Response:
    bot = _classify_bot(request.headers.get("user-agent", ""))
    if bot and bot[0] == "social":
        record_bot_preview(slug, bot[1], bot[2])
    png = _get_cached_star_og(slug)
    return Response(
        content=png,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@app.get("/api/sky")
def api_sky() -> dict[str, Any]:
    return get_sky_snapshot(limit=160)


@app.get("/api/stars/search")
def api_search_stars(q: str = Query(default="", max_length=64)) -> dict[str, Any]:
    if q.strip():
        record_event("sky_search")
    return {"stars": search_public_stars(query=q, limit=48)}


@app.post("/api/stars")
def api_create_star(payload: CreateStarPayload, request: Request) -> dict[str, Any]:
    ip = _client_ip(request)
    if not create_limiter.allow(ip):
        raise HTTPException(
            status_code=429,
            detail="Has encendido muchas estrellas seguidas. Espera un par de minutos y vuelve a intentarlo.",
        )
    rec = payload.recipient.strip()
    snd = payload.sender.strip()
    msg = payload.message.strip()
    if not rec or not snd or len(msg) < 3:
        raise HTTPException(status_code=422, detail="Completa destinatario, remitente y mensaje.")

    star = create_star(
        recipient=rec,
        sender=snd,
        message=msg,
        palette=payload.palette,
        lang=payload.lang,
        unlock_midnight=payload.unlock_midnight,
        is_public=payload.is_public,
        parent_slug=payload.parent_slug,
    )
    _invalidate_og_cache(None)
    share_url = f"{PUBLIC_HTTPS_BASE}/d/{star['slug']}"
    og_url = f"{PUBLIC_HTTPS_BASE}/og/{star['slug']}.png"
    return {
        "star": star,
        "share_url": share_url,
        "og_url": og_url,
    }


@app.post("/api/stars/{slug}/spark")
def api_spark_star(slug: str, request: Request) -> dict[str, Any]:
    ip = _client_ip(request)
    if not spark_limiter.allow(ip):
        raise HTTPException(status_code=429, detail="Demasiados destellos seguidos.")
    sparks = spark_star(slug)
    if sparks is None:
        raise HTTPException(status_code=404, detail="Estrella no encontrada.")
    record_event("spark_sent")
    return {"slug": slug, "sparks": sparks}


@app.post("/api/stars/{slug}/react")
def api_react_star(
    slug: str,
    payload: ReactStarPayload,
    request: Request,
) -> dict[str, Any]:
    ip = _client_ip(request)
    if not spark_limiter.allow(ip):
        raise HTTPException(status_code=429, detail="Demasiadas reacciones seguidas.")
    kind = payload.kind.strip().lower()
    if kind not in VALID_REACTIONS:
        raise HTTPException(status_code=422, detail="Reacción no válida.")
    counts = react_star(slug, kind=kind)
    if counts is None:
        raise HTTPException(status_code=404, detail="Estrella no encontrada.")
    record_event(f"{kind}_sent")
    return {"slug": slug, "kind": kind, **counts}


@app.post("/api/event")
def api_client_event(payload: ClientEventPayload, request: Request) -> dict[str, str]:
    ip = _client_ip(request)
    if not event_limiter.allow(ip):
        return {"status": "throttled"}
    ev = payload.event.strip().lower()
    if ev not in VALID_CLIENT_EVENTS:
        raise HTTPException(status_code=422, detail="Evento no reconocido.")
    record_event(ev)
    return {"status": "ok"}


# --- Admin & Viral Traceability Panel (/admin and /stats) ---


@app.get("/stats")
def stats_redirect(key: str | None = Query(default=None)) -> RedirectResponse:
    target = f"/admin?key={key}" if key else "/admin"
    return RedirectResponse(url=target, status_code=302)


@app.get("/admin", response_class=HTMLResponse)
def admin_page(
    request: Request,
    key: str | None = Query(default=None),
    nv2026_admin_session: str | None = Cookie(default=None),
) -> Response:
    if key and ADMIN_PASSWORD and hmac.compare_digest(key.strip(), ADMIN_PASSWORD):
        redirect = RedirectResponse(url="/admin", status_code=303)
        _set_admin_cookie(redirect, request)
        return redirect

    authed = _is_admin_authed(nv2026_admin_session)
    return templates.TemplateResponse(
        request=request,
        name="admin.html",
        context={
            "authenticated": authed,
            "auth_configured": bool(ADMIN_PASSWORD),
            "base_url": PUBLIC_HTTPS_BASE,
        },
        headers={
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
        },
    )


@app.post("/api/admin/login")
def api_admin_login(
    payload: AdminLoginPayload,
    request: Request,
    response: Response,
) -> dict[str, str]:
    if not ADMIN_PASSWORD:
        raise HTTPException(
            status_code=503,
            detail="ADMIN_PASSWORD no está configurada en el contenedor.",
        )
    ip = _client_ip(request)
    if not login_limiter.allow(ip):
        raise HTTPException(
            status_code=429,
            detail="Demasiados intentos. Espera 5 minutos antes de probar otra vez.",
        )
    if not hmac.compare_digest(payload.password.strip(), ADMIN_PASSWORD):
        raise HTTPException(status_code=401, detail="Clave de administrador incorrecta.")
    _set_admin_cookie(response, request)
    return {"status": "ok"}


@app.post("/api/admin/logout")
def api_admin_logout(response: Response) -> dict[str, str]:
    response.delete_cookie(ADMIN_COOKIE)
    return {"status": "ok"}


@app.get("/api/admin/overview", dependencies=[Depends(require_admin)])
def api_admin_overview() -> dict[str, Any]:
    return get_admin_overview()


@app.patch("/api/admin/stars/{slug}", dependencies=[Depends(require_admin)])
def api_admin_patch_star(
    slug: str,
    payload: AdminStarPatchPayload,
) -> dict[str, Any]:
    if payload.message is not None and len(payload.message.strip()) < 3:
        raise HTTPException(status_code=422, detail="El mensaje debe tener al menos 3 caracteres.")
    if payload.recipient is not None and not payload.recipient.strip():
        raise HTTPException(status_code=422, detail="El destinatario no puede quedar vacío.")
    if payload.sender is not None and not payload.sender.strip():
        raise HTTPException(status_code=422, detail="El remitente no puede quedar vacío.")
    updated = admin_update_star(
        slug=slug,
        is_public=payload.is_public,
        recipient=payload.recipient,
        sender=payload.sender,
        message=payload.message,
        palette=payload.palette,
        unlock_midnight=payload.unlock_midnight,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Estrella no encontrada.")
    _invalidate_og_cache(slug)
    return {"status": "ok", "star": updated}


@app.delete("/api/admin/stars/{slug}", dependencies=[Depends(require_admin)])
def api_admin_delete_star(slug: str) -> dict[str, str]:
    if not admin_delete_star(slug):
        raise HTTPException(status_code=404, detail="Estrella no encontrada.")
    _invalidate_og_cache(slug)
    return {"status": "ok", "deleted": slug}


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}
