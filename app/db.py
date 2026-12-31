from __future__ import annotations

import hashlib
import os
import re
import secrets
import sqlite3
import time
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

DATA_DIR = Path(os.environ.get("DATA_DIR", "./data"))
DB_PATH = DATA_DIR / "nochevieja2026.db"
MADRID_TZ = ZoneInfo("Europe/Madrid")

VALID_PALETTES = ("gold", "rose", "cyan", "violet", "emerald")
VALID_REACTIONS = ("spark", "cheer", "hug")

VALID_CLIENT_EVENTS = (
    "star_unveil",
    "share_wa",
    "share_tg",
    "share_copy",
    "story_download",
    "bonfire_burn",
    "bells_play",
    "ambient_mode",
    "sky_search",
)

ALL_EVENT_TYPES = (
    "home_view",
    "star_view",
    "star_unveil",
    "star_create",
    "spark_sent",
    "cheer_sent",
    "hug_sent",
    "og_preview",
    "share_wa",
    "share_tg",
    "share_copy",
    "story_download",
    "bonfire_burn",
    "bells_play",
    "ambient_mode",
    "sky_search",
)

AUGURIES_ES = [
    "En 2027 tu café estará a la temperatura exacta al primer sorbo tres mañanas seguidas.",
    "Una conversación pendiente se resolverá con un abrazo corto y diez kilos menos en la espalda.",
    "Un viaje improvisado a última hora saldrá infinitamente mejor que cualquiera planificado con meses.",
    "Encontrarás algo que dabas por perdido desde 2023 justo el día que dejaste de buscarlo.",
    "Tendrás domingos enteros sin sentir la más mínima culpa por no hacer absolutamente nada útil.",
    "El semáforo que siempre te corta el paso se pondrá en verde tres segundos antes de que llegues.",
    "Descubrirás una canción nueva que escucharás en bucle hasta que te cambie el humor de un mes entero.",
    "Un trámite que te daba pereza histórica se resolverá en dos clics y un silencio casi sospechoso.",
    "Alguien te dirá algo bonito de pasada y añadirá «no tiene importancia», pero te durará todo el año.",
    "Dormirás ocho horas del tirón sin despertarte a las 03:40 a repasar conversaciones de hace cinco años.",
    "Una decisión pequeña tomada por pura intuición te ahorrará semanas de ruido innecesario.",
    "Habrá una sobremesa con risas tan largas que nadie mirará el móvil durante cuatro horas seguidas.",
    "El USB —y una oportunidad importante— entrarán bien a la primera.",
    "Aprenderás a soltar a tiempo algo que pesaba, y descubrirás lo ligero que se camina después.",
    "Verás un atardecer tan bueno en 2027 que decidirás no hacerle foto solo para guardártelo entero.",
    "Alguien que aprecias mucho se acordará de ti al escuchar una broma absurda y te escribirá sin motivo.",
    "Tu planta más testaruda (o ese proyecto que parecía dormido) brotará cuando menos lo vigiles.",
    "Brindarás por una noticia buena que todavía hoy ni siquiera sospechas que está en camino.",
]

AUGURIES_EN = [
    "In 2027 your morning coffee will hit the exact perfect temperature on the first sip three days in a row.",
    "An overdue conversation will end with a warm laugh and ten pounds lifted off your shoulders.",
    "A last-minute spontaneous trip will turn out far better than anything planned months ahead.",
    "Something lost since 2023 will quietly reappear on the exact afternoon you stop looking for it.",
    "You will enjoy entire slow Sundays without a single drop of guilt about not being productive.",
    "A song you haven't heard yet will become the soundtrack to one of your favorite months.",
    "Someone will pay you an offhand compliment and say 'it's nothing'—and you'll carry its warmth all year.",
    "You'll sleep eight uninterrupted hours without waking at 3:42 a.m. to replay something from 2018.",
    "A small decision made on pure instinct will spare you weeks of unnecessary noise.",
    "There will be a dinner table laugh so good that nobody checks their phone for four hours straight.",
    "You will let go of one heavy thing right on time and marvel at how light the next step feels.",
    "You'll toast to a piece of genuinely wonderful news that isn't even on your radar yet.",
]

STARTER_STARS = [
    ("Los que siempre están", "Eloy", "Gracias por sostener los días raros y celebrar los buenos sin pedir explicaciones. Que 2027 nos encuentre cerca y sin prisa.", "gold", 14),
    ("Mamá y Papá", "Lucía", "Por cada mesa puesta, cada llamada a tiempo y cada abrazo que arregla el invierno entero. Feliz 2027.", "rose", 19),
    ("El grupo del pueblo", "Dani", "Que nunca nos falte una terraza al sol, una historia exagerada y una excusa mala para volver a juntarnos.", "cyan", 11),
    ("Quien lee esto hoy", "Una desconocida", "Si 2026 ha sido cuesta arriba, respira hondo: has llegado hasta aquí. Que el año nuevo te trate con cariño.", "violet", 27),
    ("Marta", "Javi", "Contigo hasta los martes lluviosos de noviembre tuvieron luz propia. Vamos a por un 2027 memorable.", "gold", 16),
    ("Mis abuelos", "Sofía", "Aunque falte una silla, cada Nochevieja seguís encendiendo todas las luces de la casa.", "rose", 31),
    ("Los que están lejos", "Mateo", "Da igual el huso horario: a medianoche miramos exactamente el mismo cielo. Nos vemos pronto.", "cyan", 15),
    ("Mi yo de enero", "Clara", "Menos listas infinitas, más tardes tranquilas y más decir que sí a lo que de verdad ilusiona.", "emerald", 12),
    ("El equipo de guardia", "Álvaro", "Para quienes pasan esta noche cuidando hospitales, trenes, servidores o calles para que el resto brinde tranquilo.", "gold", 24),
    ("Elena", "Pablo", "Por todas las carcajadas a destiempo que nos salvaron el año. No cambies nunca.", "violet", 9),
    ("La familia elegida", "Nora", "Que en 2027 sigamos convirtiendo cualquier salón pequeño en el mejor sitio del mundo.", "emerald", 13),
    ("Un nuevo comienzo", "Leo", "Dejamos atrás el ruido de 2026. Lo mejor todavía está sin estrenar.", "gold", 18),
]

PUBLIC_BLOCKLIST_RE = re.compile(
    r"(https?://|www\.|bit\.ly|t\.me/|telegram\.me|casino|crypto|viagra|porn|puta|gilipollas|cabr[oó]n|mierda\s+pa)",
    re.IGNORECASE,
)


def _connect() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA busy_timeout=5000;")
    return conn


def _hour_bucket(ts: int | None = None) -> str:
    dt = datetime.fromtimestamp(ts if ts is not None else time.time(), tz=MADRID_TZ)
    return dt.strftime("%Y-%m-%d %H:00")


def _format_madrid_ts(ts: int) -> str:
    dt = datetime.fromtimestamp(ts, tz=MADRID_TZ)
    return dt.strftime("%d/%m %H:%M:%S")


def _sky_position(star_num: int, slug: str) -> tuple[float, float]:
    """Distribute stars harmoniously across the upper/mid sky (x: 0.08..0.92, y: 0.12..0.72)."""
    digest = hashlib.sha256(f"{star_num}:{slug}".encode("utf-8")).digest()
    jx = (digest[0] / 255.0 - 0.5) * 0.08
    jy = (digest[1] / 255.0 - 0.5) * 0.08
    phi1 = (star_num * 0.61803398875) % 1.0
    phi2 = (star_num * 0.38196601125 + (digest[2] / 255.0) * 0.25) % 1.0
    x = max(0.07, min(0.93, 0.09 + phi1 * 0.82 + jx))
    y = max(0.11, min(0.73, 0.13 + phi2 * 0.56 + jy))
    return round(x, 4), round(y, 4)


def pick_augury(seed_str: str, lang: str = "es") -> tuple[int, str]:
    pool = AUGURIES_EN if lang == "en" else AUGURIES_ES
    idx = int(hashlib.sha256(seed_str.encode("utf-8")).hexdigest()[:8], 16) % len(pool)
    return idx, pool[idx]


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS stars (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT NOT NULL UNIQUE,
                recipient TEXT NOT NULL,
                sender TEXT NOT NULL,
                message TEXT NOT NULL,
                palette TEXT NOT NULL DEFAULT 'gold',
                augury_idx INTEGER NOT NULL DEFAULT 0,
                lang TEXT NOT NULL DEFAULT 'es',
                unlock_midnight INTEGER NOT NULL DEFAULT 0,
                is_public INTEGER NOT NULL DEFAULT 1,
                sky_x REAL NOT NULL DEFAULT 0.5,
                sky_y REAL NOT NULL DEFAULT 0.35,
                sparks INTEGER NOT NULL DEFAULT 1,
                cheers INTEGER NOT NULL DEFAULT 0,
                hugs INTEGER NOT NULL DEFAULT 0,
                views INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                parent_slug TEXT DEFAULT NULL,
                is_seed INTEGER NOT NULL DEFAULT 0
            );
            """
        )
        existing_cols = {
            row["name"] for row in conn.execute("PRAGMA table_info(stars);").fetchall()
        }
        if "parent_slug" not in existing_cols:
            conn.execute("ALTER TABLE stars ADD COLUMN parent_slug TEXT DEFAULT NULL;")
        if "is_seed" not in existing_cols:
            conn.execute("ALTER TABLE stars ADD COLUMN is_seed INTEGER NOT NULL DEFAULT 0;")
        if "cheers" not in existing_cols:
            conn.execute("ALTER TABLE stars ADD COLUMN cheers INTEGER NOT NULL DEFAULT 0;")
        if "hugs" not in existing_cols:
            conn.execute("ALTER TABLE stars ADD COLUMN hugs INTEGER NOT NULL DEFAULT 0;")

        conn.execute(
            "UPDATE stars SET is_seed = 1 WHERE id <= 12 AND slug GLOB 's26[0-9][0-9]*';"
        )

        conn.execute("CREATE INDEX IF NOT EXISTS idx_stars_public ON stars(is_public, id DESC);")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_stars_parent ON stars(parent_slug);")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS hourly_events (
                hour_bucket TEXT NOT NULL,
                event_type TEXT NOT NULL,
                count INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (hour_bucket, event_type)
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS og_bot_hits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                target_slug TEXT NOT NULL,
                platform TEXT NOT NULL,
                ua_short TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_og_bot_hits_created ON og_bot_hits(created_at DESC);"
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS dimension_counts (
                dim_type TEXT NOT NULL,
                dim_key TEXT NOT NULL,
                count INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (dim_type, dim_key)
            );
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM stars;").fetchone()[0]
        if count == 0:
            now = int(time.time()) - 3600
            for idx, (rec, snd, msg, pal, spk) in enumerate(STARTER_STARS, start=1):
                slug = f"s26{idx:02d}" + secrets.token_hex(2)
                sx, sy = _sky_position(idx, slug)
                aug_idx, _ = pick_augury(slug, "es")
                conn.execute(
                    """
                    INSERT INTO stars (
                        slug, recipient, sender, message, palette, augury_idx, lang,
                        unlock_midnight, is_public, sky_x, sky_y, sparks, cheers, hugs,
                        views, created_at, parent_slug, is_seed
                    ) VALUES (?, ?, ?, ?, ?, ?, 'es', 0, 1, ?, ?, ?, 0, 0, 0, ?, NULL, 1);
                    """,
                    (slug, rec, snd, msg, pal, aug_idx, sx, sy, spk, now + idx * 180),
                )
        conn.commit()


def record_event(
    event_type: str,
    dimensions: list[tuple[str, str]] | None = None,
) -> None:
    bucket = _hour_bucket()
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO hourly_events (hour_bucket, event_type, count)
            VALUES (?, ?, 1)
            ON CONFLICT(hour_bucket, event_type) DO UPDATE SET count = count + 1;
            """,
            (bucket, event_type),
        )
        if dimensions:
            for dim_type, dim_key in dimensions:
                if dim_type and dim_key:
                    conn.execute(
                        """
                        INSERT INTO dimension_counts (dim_type, dim_key, count)
                        VALUES (?, ?, 1)
                        ON CONFLICT(dim_type, dim_key) DO UPDATE SET count = count + 1;
                        """,
                        (dim_type[:24], dim_key[:48]),
                    )
        conn.commit()


def record_bot_preview(target_slug: str, platform: str, ua_short: str) -> None:
    now = int(time.time())
    bucket = _hour_bucket(now)
    clean_slug = (target_slug or "home").strip().lower()[:16]
    clean_platform = (platform or "Otro").strip()[:32]
    clean_ua = (ua_short or "Bot").strip()[:48]
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO og_bot_hits (target_slug, platform, ua_short, created_at)
            VALUES (?, ?, ?, ?);
            """,
            (clean_slug, clean_platform, clean_ua, now),
        )
        conn.execute(
            """
            INSERT INTO hourly_events (hour_bucket, event_type, count)
            VALUES (?, 'og_preview', 1)
            ON CONFLICT(hour_bucket, event_type) DO UPDATE SET count = count + 1;
            """,
            (bucket,),
        )
        conn.execute(
            """
            INSERT INTO dimension_counts (dim_type, dim_key, count)
            VALUES ('bot_platform', ?, 1)
            ON CONFLICT(dim_type, dim_key) DO UPDATE SET count = count + 1;
            """,
            (clean_platform,),
        )
        conn.execute(
            """
            DELETE FROM og_bot_hits
            WHERE id NOT IN (SELECT id FROM og_bot_hits ORDER BY id DESC LIMIT 5000);
            """
        )
        conn.commit()


def _generate_unique_slug(conn: sqlite3.Connection) -> str:
    alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
    for _ in range(12):
        slug = "".join(secrets.choice(alphabet) for _ in range(7))
        row = conn.execute("SELECT 1 FROM stars WHERE slug = ?;", (slug,)).fetchone()
        if not row:
            return slug
    return secrets.token_urlsafe(7).lower()[:9]


def _serialize_star(row: sqlite3.Row, include_private_fields: bool = True) -> dict[str, Any]:
    lang = row["lang"] if row["lang"] in ("es", "en") else "es"
    pool = AUGURIES_EN if lang == "en" else AUGURIES_ES
    augury_text = pool[row["augury_idx"] % len(pool)]
    keys = row.keys()
    parent_slug = row["parent_slug"] if "parent_slug" in keys else None
    cheers = int(row["cheers"]) if "cheers" in keys else 0
    hugs = int(row["hugs"]) if "hugs" in keys else 0
    data: dict[str, Any] = {
        "number": int(row["id"]),
        "slug": row["slug"],
        "recipient": row["recipient"],
        "sender": row["sender"],
        "palette": row["palette"],
        "lang": lang,
        "unlock_midnight": bool(row["unlock_midnight"]),
        "sky_x": float(row["sky_x"]),
        "sky_y": float(row["sky_y"]),
        "sparks": int(row["sparks"]),
        "cheers": cheers,
        "hugs": hugs,
        "created_at": int(row["created_at"]),
    }
    if parent_slug:
        data["parent_slug"] = parent_slug
    if include_private_fields:
        data["message"] = row["message"]
        data["augury"] = augury_text
        data["is_public"] = bool(row["is_public"])
        data["views"] = int(row["views"])
    else:
        if row["unlock_midnight"]:
            data["preview"] = (
                "Locked until 00:00 · 2027" if lang == "en" else "Cápsula sellada hasta las 00:00 · 2027"
            )
        else:
            msg = row["message"].strip()
            data["preview"] = msg if len(msg) <= 140 else msg[:137].rstrip() + "…"
    return data


def create_star(
    recipient: str,
    sender: str,
    message: str,
    palette: str = "gold",
    lang: str = "es",
    unlock_midnight: bool = False,
    is_public: bool = True,
    parent_slug: str | None = None,
) -> dict[str, Any]:
    clean_rec = " ".join(recipient.strip().split())[:48]
    clean_snd = " ".join(sender.strip().split())[:48]
    clean_msg = message.strip()[:380]
    clean_pal = palette if palette in VALID_PALETTES else "gold"
    clean_lang = "en" if lang == "en" else "es"
    clean_parent = parent_slug.strip().lower()[:16] if parent_slug else None

    effective_public = bool(is_public)
    combined = f"{clean_rec} {clean_snd} {clean_msg}"
    if effective_public and PUBLIC_BLOCKLIST_RE.search(combined):
        effective_public = False

    now = int(time.time())
    bucket = _hour_bucket(now)
    with _connect() as conn:
        if clean_parent:
            exists = conn.execute(
                "SELECT 1 FROM stars WHERE slug = ?;", (clean_parent,)
            ).fetchone()
            if not exists:
                clean_parent = None

        slug = _generate_unique_slug(conn)
        next_num_row = conn.execute("SELECT COALESCE(MAX(id), 0) + 1 FROM stars;").fetchone()
        approx_num = int(next_num_row[0]) if next_num_row else 1
        sx, sy = _sky_position(approx_num, slug)
        aug_idx, _ = pick_augury(f"{slug}:{clean_rec}:{now}", clean_lang)
        cur = conn.execute(
            """
            INSERT INTO stars (
                slug, recipient, sender, message, palette, augury_idx, lang,
                unlock_midnight, is_public, sky_x, sky_y, sparks, cheers, hugs,
                views, created_at, parent_slug, is_seed
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 0, 0, ?, ?, 0);
            """,
            (
                slug,
                clean_rec,
                clean_snd,
                clean_msg,
                clean_pal,
                aug_idx,
                clean_lang,
                1 if unlock_midnight else 0,
                1 if effective_public else 0,
                sx,
                sy,
                now,
                clean_parent,
            ),
        )
        star_id = cur.lastrowid
        conn.execute(
            """
            INSERT INTO hourly_events (hour_bucket, event_type, count)
            VALUES (?, 'star_create', 1)
            ON CONFLICT(hour_bucket, event_type) DO UPDATE SET count = count + 1;
            """,
            (bucket,),
        )
        row = conn.execute("SELECT * FROM stars WHERE id = ?;", (star_id,)).fetchone()
        conn.commit()
    return _serialize_star(row, include_private_fields=True)


def get_star_by_slug(slug: str, increment_view: bool = False) -> dict[str, Any] | None:
    clean = slug.strip().lower()[:16]
    if not clean:
        return None
    with _connect() as conn:
        if increment_view:
            conn.execute("UPDATE stars SET views = views + 1 WHERE slug = ?;", (clean,))
            conn.commit()
        row = conn.execute("SELECT * FROM stars WHERE slug = ?;", (clean,)).fetchone()
    if not row:
        return None
    return _serialize_star(row, include_private_fields=True)


def react_star(slug: str, kind: str = "spark") -> dict[str, int] | None:
    clean = slug.strip().lower()[:16]
    if not clean:
        return None
    col_map = {
        "spark": "sparks",
        "cheer": "cheers",
        "hug": "hugs",
    }
    col = col_map.get(kind, "sparks")
    with _connect() as conn:
        cur = conn.execute(f"UPDATE stars SET {col} = {col} + 1 WHERE slug = ?;", (clean,))
        if cur.rowcount == 0:
            return None
        conn.commit()
        row = conn.execute(
            "SELECT sparks, cheers, hugs FROM stars WHERE slug = ?;", (clean,)
        ).fetchone()
    if not row:
        return None
    return {
        "sparks": int(row["sparks"]),
        "cheers": int(row["cheers"]),
        "hugs": int(row["hugs"]),
    }


def spark_star(slug: str) -> int | None:
    counts = react_star(slug, "spark")
    return counts["sparks"] if counts else None


def get_sky_snapshot(limit: int = 160) -> dict[str, Any]:
    safe_limit = max(12, min(240, int(limit)))
    recent_quota = min(safe_limit, max(72, int(safe_limit * 0.7)))

    with _connect() as conn:
        stats_row = conn.execute(
            """
            SELECT
                COUNT(*) AS total_stars,
                COALESCE(SUM(sparks), 0) AS total_sparks,
                COALESCE(SUM(cheers), 0) AS total_cheers,
                COALESCE(SUM(hugs), 0) AS total_hugs
            FROM stars;
            """
        ).fetchone()
        recent_rows = conn.execute(
            "SELECT * FROM stars WHERE is_public = 1 ORDER BY id DESC LIMIT ?;",
            (recent_quota,),
        ).fetchall()

        combined_rows = list(recent_rows)
        remaining = safe_limit - len(recent_rows)
        if remaining > 0 and recent_rows:
            min_recent_id = min(int(r["id"]) for r in recent_rows)
            top_older_rows = conn.execute(
                """
                SELECT * FROM stars
                WHERE is_public = 1 AND id < ?
                ORDER BY (sparks + cheers + hugs) DESC, views DESC, id DESC
                LIMIT ?;
                """,
                (min_recent_id, remaining),
            ).fetchall()
            combined_rows.extend(top_older_rows)

        # Also ensure any public parent_slug referenced by visible stars is included so threads draw cleanly
        visible_slugs = {r["slug"] for r in combined_rows}
        missing_parents = [
            r["parent_slug"]
            for r in combined_rows
            if r["parent_slug"] and r["parent_slug"] not in visible_slugs
        ]
        if missing_parents:
            placeholders = ",".join("?" for _ in missing_parents[:24])
            parent_rows = conn.execute(
                f"SELECT * FROM stars WHERE is_public = 1 AND slug IN ({placeholders});",
                tuple(missing_parents[:24]),
            ).fetchall()
            for pr in parent_rows:
                if pr["slug"] not in visible_slugs:
                    combined_rows.append(pr)
                    visible_slugs.add(pr["slug"])

    return {
        "total_stars": int(stats_row["total_stars"]) if stats_row else 0,
        "total_sparks": int(stats_row["total_sparks"]) if stats_row else 0,
        "total_cheers": int(stats_row["total_cheers"]) if stats_row else 0,
        "total_hugs": int(stats_row["total_hugs"]) if stats_row else 0,
        "stars": [_serialize_star(r, include_private_fields=False) for r in combined_rows],
    }


def search_public_stars(query: str = "", limit: int = 48) -> list[dict[str, Any]]:
    safe_limit = max(6, min(100, int(limit)))
    raw = (query or "").strip()
    with _connect() as conn:
        if not raw:
            rows = conn.execute(
                "SELECT * FROM stars WHERE is_public = 1 ORDER BY is_seed ASC, id DESC LIMIT ?;",
                (safe_limit,),
            ).fetchall()
        else:
            num_candidate: int | None = None
            stripped_num = raw.lstrip("#").lstrip("0")
            if raw.lstrip("#").isdigit():
                num_candidate = int(stripped_num) if stripped_num else 0
            escaped = raw.lower().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            like_pat = f"%{escaped}%"
            if num_candidate is not None:
                rows = conn.execute(
                    """
                    SELECT * FROM stars
                    WHERE is_public = 1
                      AND (
                        id = ?
                        OR LOWER(recipient) LIKE ? ESCAPE '\\'
                        OR LOWER(sender) LIKE ? ESCAPE '\\'
                        OR LOWER(slug) LIKE ? ESCAPE '\\'
                      )
                    ORDER BY (CASE WHEN id = ? THEN 0 ELSE 1 END), is_seed ASC, id DESC
                    LIMIT ?;
                    """,
                    (num_candidate, like_pat, like_pat, like_pat, num_candidate, safe_limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM stars
                    WHERE is_public = 1
                      AND (
                        LOWER(recipient) LIKE ? ESCAPE '\\'
                        OR LOWER(sender) LIKE ? ESCAPE '\\'
                        OR LOWER(slug) LIKE ? ESCAPE '\\'
                      )
                    ORDER BY is_seed ASC, id DESC
                    LIMIT ?;
                    """,
                    (like_pat, like_pat, like_pat, safe_limit),
                ).fetchall()
    return [_serialize_star(r, include_private_fields=False) for r in rows]


def admin_update_star(
    slug: str,
    is_public: bool | None = None,
    recipient: str | None = None,
    sender: str | None = None,
    message: str | None = None,
    palette: str | None = None,
    unlock_midnight: bool | None = None,
) -> dict[str, Any] | None:
    clean = slug.strip().lower()[:16]
    if not clean:
        return None
    with _connect() as conn:
        row = conn.execute("SELECT * FROM stars WHERE slug = ?;", (clean,)).fetchone()
        if not row:
            return None

        updates: list[str] = []
        params: list[Any] = []

        if is_public is not None:
            updates.append("is_public = ?")
            params.append(1 if is_public else 0)
        if recipient is not None:
            clean_rec = " ".join(recipient.strip().split())[:48]
            if clean_rec:
                updates.append("recipient = ?")
                params.append(clean_rec)
        if sender is not None:
            clean_snd = " ".join(sender.strip().split())[:48]
            if clean_snd:
                updates.append("sender = ?")
                params.append(clean_snd)
        if message is not None:
            clean_msg = message.strip()[:380]
            if len(clean_msg) >= 3:
                updates.append("message = ?")
                params.append(clean_msg)
        if palette is not None and palette in VALID_PALETTES:
            updates.append("palette = ?")
            params.append(palette)
        if unlock_midnight is not None:
            updates.append("unlock_midnight = ?")
            params.append(1 if unlock_midnight else 0)

        if updates:
            params.append(clean)
            conn.execute(
                f"UPDATE stars SET {', '.join(updates)} WHERE slug = ?;",
                tuple(params),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM stars WHERE slug = ?;", (clean,)).fetchone()
    return _serialize_star(row, include_private_fields=True)


def admin_delete_star(slug: str) -> bool:
    clean = slug.strip().lower()[:16]
    if not clean:
        return False
    with _connect() as conn:
        conn.execute(
            "UPDATE stars SET parent_slug = NULL WHERE parent_slug = ?;",
            (clean,),
        )
        cur = conn.execute("DELETE FROM stars WHERE slug = ?;", (clean,))
        conn.commit()
        return cur.rowcount > 0


def get_admin_overview() -> dict[str, Any]:
    now_ts = int(time.time())
    now_dt = datetime.fromtimestamp(now_ts, tz=MADRID_TZ)

    with _connect() as conn:
        star_rows = conn.execute("SELECT * FROM stars ORDER BY id DESC;").fetchall()
        hourly_rows = conn.execute(
            "SELECT hour_bucket, event_type, count FROM hourly_events ORDER BY hour_bucket ASC;"
        ).fetchall()
        bot_rows = conn.execute(
            """
            SELECT b.id, b.target_slug, b.platform, b.ua_short, b.created_at,
                   s.id AS star_number, s.sender, s.recipient
            FROM og_bot_hits b
            LEFT JOIN stars s ON s.slug = b.target_slug
            ORDER BY b.id DESC
            LIMIT 35;
            """
        ).fetchall()
        bot_totals_rows = conn.execute(
            """
            SELECT platform, COUNT(*) AS total
            FROM og_bot_hits
            GROUP BY platform
            ORDER BY total DESC;
            """
        ).fetchall()
        dim_rows = conn.execute(
            "SELECT dim_type, dim_key, count FROM dimension_counts ORDER BY count DESC;"
        ).fetchall()

    by_slug: dict[str, dict[str, Any]] = {}
    children_map: dict[str, list[str]] = {}
    palette_counts: dict[str, int] = {p: 0 for p in VALID_PALETTES}
    organic_created_by_hour: dict[str, int] = {}

    for r in star_rows:
        slug = r["slug"]
        keys = r.keys()
        is_seed = bool(r["is_seed"]) or (int(r["id"]) <= 12 and slug.startswith("s26"))
        parent = r["parent_slug"]
        pal = r["palette"] if r["palette"] in palette_counts else "gold"
        palette_counts[pal] = palette_counts.get(pal, 0) + 1
        if not is_seed:
            hb = _hour_bucket(int(r["created_at"]))
            organic_created_by_hour[hb] = organic_created_by_hour.get(hb, 0) + 1

        sparks = int(r["sparks"])
        cheers = int(r["cheers"]) if "cheers" in keys else 0
        hugs = int(r["hugs"]) if "hugs" in keys else 0

        item = {
            "number": int(r["id"]),
            "slug": slug,
            "sender": r["sender"],
            "recipient": r["recipient"],
            "message": r["message"],
            "palette": pal,
            "lang": r["lang"] if r["lang"] in ("es", "en") else "es",
            "is_public": bool(r["is_public"]),
            "is_seed": is_seed,
            "unlock_midnight": bool(r["unlock_midnight"]),
            "views": int(r["views"]),
            "sparks": sparks,
            "cheers": cheers,
            "hugs": hugs,
            "parent_slug": parent,
            "created_at": int(r["created_at"]),
            "created_label": _format_madrid_ts(int(r["created_at"])),
        }
        by_slug[slug] = item

    for slug, item in by_slug.items():
        p = item["parent_slug"]
        if p and p in by_slug and p != slug:
            children_map.setdefault(p, []).append(slug)
        else:
            item["parent_slug"] = None

    def count_descendants(slug: str, seen: set[str] | None = None) -> int:
        visited = seen or {slug}
        total = 0
        for child in children_map.get(slug, []):
            if child not in visited:
                visited.add(child)
                total += 1 + count_descendants(child, visited)
        return total

    def compute_generation(slug: str) -> int:
        gen = 0
        curr = by_slug[slug]["parent_slug"]
        seen = {slug}
        while curr and curr in by_slug and curr not in seen:
            seen.add(curr)
            gen += 1
            curr = by_slug[curr]["parent_slug"]
        return gen

    max_generation = 0
    for slug, item in by_slug.items():
        direct_children = children_map.get(slug, [])
        item["children_count"] = len(direct_children)
        item["descendants_count"] = count_descendants(slug)
        gen = compute_generation(slug)
        item["generation"] = gen
        if gen > max_generation:
            max_generation = gen
        if item["parent_slug"] and item["parent_slug"] in by_slug:
            p_star = by_slug[item["parent_slug"]]
            item["parent_label"] = f"#{p_star['number']:04d} ({p_star['sender']} → {p_star['recipient']})"
        else:
            item["parent_label"] = None

    def build_tree_node(slug: str, depth: int = 0, seen: set[str] | None = None) -> dict[str, Any]:
        visited = seen or {slug}
        st = by_slug[slug]
        kids = []
        if depth < 8:
            for c_slug in sorted(children_map.get(slug, []), key=lambda s: by_slug[s]["number"]):
                if c_slug not in visited:
                    kids.append(build_tree_node(c_slug, depth + 1, visited | {c_slug}))
        return {
            "number": st["number"],
            "slug": st["slug"],
            "sender": st["sender"],
            "recipient": st["recipient"],
            "views": st["views"],
            "sparks": st["sparks"],
            "cheers": st["cheers"],
            "hugs": st["hugs"],
            "is_seed": st["is_seed"],
            "generation": st["generation"],
            "descendants_count": st["descendants_count"],
            "children": kids,
        }

    viral_trees = [
        build_tree_node(slug)
        for slug, st in sorted(by_slug.items(), key=lambda kv: kv[1]["number"])
        if st["parent_slug"] is None and st["children_count"] > 0
    ]

    event_totals: dict[str, int] = {ev: 0 for ev in ALL_EVENT_TYPES}
    hourly_map: dict[str, dict[str, int]] = {}
    for hr in hourly_rows:
        hb = hr["hour_bucket"]
        ev = hr["event_type"]
        cnt = int(hr["count"])
        event_totals[ev] = event_totals.get(ev, 0) + cnt
        hourly_map.setdefault(hb, {})[ev] = cnt

    for hb, created_cnt in organic_created_by_hour.items():
        recorded = hourly_map.setdefault(hb, {}).get("star_create", 0)
        if created_cnt > recorded:
            diff = created_cnt - recorded
            hourly_map[hb]["star_create"] = created_cnt
            event_totals["star_create"] = event_totals.get("star_create", 0) + diff

    current_hour_dt = now_dt.replace(minute=0, second=0, microsecond=0)
    window_buckets = [
        (current_hour_dt - timedelta(hours=offset)).strftime("%Y-%m-%d %H:00")
        for offset in range(17, -1, -1)
    ]
    all_buckets = sorted(set(window_buckets) | set(hourly_map.keys()))[-24:]

    timeline = []
    for hb in all_buckets:
        ev_map = hourly_map.get(hb, {})
        short_label = hb[11:16]
        day_label = hb[8:10] + "/" + hb[5:7]
        shares = ev_map.get("share_wa", 0) + ev_map.get("share_tg", 0) + ev_map.get("share_copy", 0)
        rituals = (
            ev_map.get("bonfire_burn", 0)
            + ev_map.get("bells_play", 0)
            + ev_map.get("story_download", 0)
        )
        reactions = (
            ev_map.get("spark_sent", 0)
            + ev_map.get("cheer_sent", 0)
            + ev_map.get("hug_sent", 0)
        )
        timeline.append(
            {
                "bucket": hb,
                "label": f"{short_label}",
                "day": day_label,
                "home_view": ev_map.get("home_view", 0),
                "star_view": ev_map.get("star_view", 0),
                "star_unveil": ev_map.get("star_unveil", 0),
                "star_create": ev_map.get("star_create", 0),
                "og_preview": ev_map.get("og_preview", 0),
                "spark_sent": reactions,
                "shares": shares,
                "rituals": rituals,
            }
        )

    stars_list = list(by_slug.values())
    total_stars = len(stars_list)
    organic_list = [s for s in stars_list if not s["is_seed"]]
    seed_list = [s for s in stars_list if s["is_seed"]]
    spawned_stars = sum(1 for s in organic_list if s["parent_slug"] is not None)

    total_views_db = sum(s["views"] for s in stars_list)
    organic_views_db = sum(s["views"] for s in organic_list)
    effective_star_views = max(total_views_db, event_totals.get("star_view", 0))

    total_sparks = sum(s["sparks"] for s in stars_list)
    total_cheers = sum(s["cheers"] for s in stars_list)
    total_hugs = sum(s["hugs"] for s in stars_list)
    organic_sparks = sum(s["sparks"] for s in organic_list)

    k_factor = round(spawned_stars / len(organic_list), 2) if organic_list else 0.0
    total_shares = (
        event_totals.get("share_wa", 0)
        + event_totals.get("share_tg", 0)
        + event_totals.get("share_copy", 0)
    )

    dimensions: dict[str, list[dict[str, Any]]] = {
        "device": [],
        "lang": [],
        "referrer": [],
        "palette": [
            {"key": pal, "count": cnt}
            for pal, cnt in sorted(palette_counts.items(), key=lambda kv: -kv[1])
            if cnt > 0
        ],
    }
    for dr in dim_rows:
        dtype = dr["dim_type"]
        if dtype in dimensions:
            dimensions[dtype].append({"key": dr["dim_key"], "count": int(dr["count"])})

    bot_platforms = [
        {"platform": r["platform"], "count": int(r["total"])} for r in bot_totals_rows
    ]
    total_bot_hits = sum(item["count"] for item in bot_platforms)

    recent_bots = []
    for br in bot_rows:
        slug = br["target_slug"]
        if slug == "home":
            target_label = "Portada (2026.deft.work)"
        elif br["star_number"]:
            target_label = f"#{int(br['star_number']):04d} · {br['sender']} → {br['recipient']}"
        else:
            target_label = f"/d/{slug}"
        recent_bots.append(
            {
                "id": int(br["id"]),
                "slug": slug,
                "platform": br["platform"],
                "ua_short": br["ua_short"],
                "target_label": target_label,
                "time_label": _format_madrid_ts(int(br["created_at"])),
            }
        )

    return {
        "generated_at": now_ts,
        "generated_label": _format_madrid_ts(now_ts),
        "kpis": {
            "total_stars": total_stars,
            "organic_stars": len(organic_list),
            "seed_stars": len(seed_list),
            "public_stars": sum(1 for s in stars_list if s["is_public"]),
            "private_stars": sum(1 for s in stars_list if not s["is_public"]),
            "midnight_stars": sum(1 for s in stars_list if s["unlock_midnight"]),
            "total_views": effective_star_views,
            "organic_views": organic_views_db,
            "home_views": event_totals.get("home_view", 0),
            "unveils": event_totals.get("star_unveil", 0),
            "total_sparks": total_sparks,
            "total_cheers": total_cheers,
            "total_hugs": total_hugs,
            "total_reactions": total_sparks + total_cheers + total_hugs,
            "organic_sparks": organic_sparks,
            "og_previews": max(total_bot_hits, event_totals.get("og_preview", 0)),
            "spawned_stars": spawned_stars,
            "max_generation": max_generation,
            "k_factor": k_factor,
            "total_shares": total_shares,
            "share_wa": event_totals.get("share_wa", 0),
            "share_tg": event_totals.get("share_tg", 0),
            "share_copy": event_totals.get("share_copy", 0),
            "story_downloads": event_totals.get("story_download", 0),
            "bonfires": event_totals.get("bonfire_burn", 0),
            "bells_played": event_totals.get("bells_play", 0),
            "ambient_activations": event_totals.get("ambient_mode", 0),
            "sky_searches": event_totals.get("sky_search", 0),
        },
        "timeline": timeline,
        "bot_radar": {
            "total": total_bot_hits,
            "platforms": bot_platforms,
            "recent": recent_bots,
        },
        "viral_trees": viral_trees,
        "dimensions": dimensions,
        "stars": stars_list,
    }
