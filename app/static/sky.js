(() => {
  const PALETTES = {
    gold: [246, 204, 114],
    rose: [250, 162, 192],
    cyan: [132, 222, 255],
    violet: [198, 170, 255],
    emerald: [142, 238, 196]
  };
  const PALETTE_KEYS = Object.keys(PALETTES);

  class NightSkyEngine {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.onStarSelect = callbacks.onStarSelect || (() => {});
      this.onUserSpark = callbacks.onUserSpark || (() => {});

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.bgStars = [];
      this.communityStars = [];
      this.starMap = new Map();
      this.focusedSlug = null;
      this.hoveredStar = null;

      this.particles = [];
      this.rockets = [];
      this.userAnchors = [];
      this.embers = [];
      this.burnOverlay = null;
      this.skyBanner = null;
      this.watermarkClock = { main: "", label: "", emphasize: false };
      this.ambientBreeze = false;
      this._lastBreeze = 0;

      this._isDown = false;
      this._downPos = { x: 0, y: 0 };
      this._lastDrag = 0;

      this._initResizeObserver();
      this._bindPointer();
      requestAnimationFrame((t) => this._loop(t));
    }

    _initResizeObserver() {
      const updateSize = () => {
        this.width = this.canvas.clientWidth || window.innerWidth;
        this.height = this.canvas.clientHeight || window.innerHeight;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.floor(this.width * this.dpr);
        this.canvas.height = Math.floor(this.height * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this._rebuildBgStars();
      };

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => updateSize());
        ro.observe(this.canvas);
      } else {
        window.addEventListener("resize", updateSize);
      }
      updateSize();
    }

    _rebuildBgStars() {
      this.bgStars.length = 0;
      const count = Math.min(220, Math.floor((this.width * this.height) / 9200));
      const tints = [
        [230, 238, 255],
        [255, 242, 218],
        [205, 224, 255]
      ];
      for (let i = 0; i < count; i++) {
        this.bgStars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.92,
          r: Math.random() * 1.35 + 0.35,
          baseA: Math.random() * 0.5 + 0.14,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.018 + 0.004,
          rgb: tints[i % tints.length]
        });
      }
    }

    setCommunityStars(stars, focusedSlug = null) {
      this.communityStars = Array.isArray(stars) ? stars : [];
      this.starMap = new Map();
      for (const s of this.communityStars) {
        if (s && s.slug) this.starMap.set(s.slug, s);
      }
      if (focusedSlug !== null) {
        this.focusedSlug = focusedSlug;
      }
    }

    highlightStar(star) {
      if (!star) return;
      this.focusedSlug = star.slug;
      const sx = star.sky_x * this.width;
      const sy = star.sky_y * this.height;
      this.burst(sx, sy, star.palette || "gold", 1.15, "ring");
      window.nightAudio?.playSpark(star.sky_x, star.sky_y, true);
    }

    launchShootingStarTo(star) {
      if (!star) return;
      const tx = star.sky_x * this.width;
      const ty = star.sky_y * this.height;
      if (this.reducedMotion) {
        this.burst(tx, ty, star.palette || "gold", 1.0, "willow");
        return;
      }
      const startX = Math.max(40, Math.min(this.width - 40, tx + (Math.random() - 0.5) * this.width * 0.42));
      const startY = this.height * 0.96;
      const ctrlX = (startX + tx) * 0.5 + (Math.random() - 0.5) * 140;
      const ctrlY = Math.min(startY, ty) - 60;
      const rgb = PALETTES[star.palette] || PALETTES.gold;

      this.rockets.push({
        startX,
        startY,
        ctrlX,
        ctrlY,
        tx,
        ty,
        x: startX,
        y: startY,
        px: startX,
        py: startY,
        rgb,
        palette: star.palette || "gold",
        skyX: star.sky_x,
        skyY: star.sky_y,
        startTime: performance.now(),
        duration: 880
      });
    }

    setWatermarkClock(mainText, labelText = "", emphasize = false) {
      this.watermarkClock.main = mainText || "";
      this.watermarkClock.label = labelText || "";
      this.watermarkClock.emphasize = Boolean(emphasize);
    }

    setAmbientBreeze(enabled) {
      this.ambientBreeze = Boolean(enabled);
    }

    _findCommunityStarAt(x, y) {
      let best = null;
      let bestDist = 26;
      for (const s of this.communityStars) {
        const sx = s.sky_x * this.width;
        const sy = s.sky_y * this.height;
        const d = Math.hypot(x - sx, y - sy);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      return best;
    }

    _bindPointer() {
      this.canvas.addEventListener("pointerdown", (e) => {
        this._isDown = true;
        this._downPos = { x: e.clientX, y: e.clientY };

        const hit = this._findCommunityStarAt(e.clientX, e.clientY);
        if (hit) {
          this.burst(hit.sky_x * this.width, hit.sky_y * this.height, hit.palette, 0.8, "peony");
          window.nightAudio?.playSpark(hit.sky_x, hit.sky_y, false);
          this.onStarSelect(hit);
          return;
        }

        const style = Math.random() > 0.68 ? "ring" : Math.random() > 0.45 ? "willow" : "peony";
        this.burst(e.clientX, e.clientY, null, 1.0, style);
        window.nightAudio?.playSpark(e.clientX / Math.max(1, this.width), e.clientY / Math.max(1, this.height), true);
        this.onUserSpark();
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (!this._isDown) {
          const hit = this._findCommunityStarAt(e.clientX, e.clientY);
          this.hoveredStar = hit;
          this.canvas.style.cursor = hit ? "pointer" : "crosshair";
          return;
        }
        const now = performance.now();
        if (now - this._lastDrag > 135) {
          this._lastDrag = now;
          this.burst(e.clientX, e.clientY, null, 0.46, "peony");
          window.nightAudio?.playSpark(e.clientX / Math.max(1, this.width), e.clientY / Math.max(1, this.height), false);
        }
      });

      window.addEventListener("pointerup", () => {
        this._isDown = false;
      });
    }

    burst(x, y, paletteKey = null, intensity = 1, style = "peony") {
      const key = PALETTES[paletteKey]
        ? paletteKey
        : PALETTE_KEYS[Math.floor(Math.random() * PALETTE_KEYS.length)];
      const rgb = PALETTES[key];

      this.userAnchors.push({
        x,
        y,
        rgb,
        life: 1,
        decay: 0.0014,
        vx: (Math.random() - 0.5) * 0.09,
        vy: (Math.random() - 0.5) * 0.07
      });
      if (this.userAnchors.length > 22) this.userAnchors.shift();

      const mult = this.reducedMotion ? 0.35 : 1;
      const baseCount = Math.max(10, Math.floor((34 + Math.random() * 20) * intensity * mult));

      if (style === "ring") {
        const tilt = 0.45 + Math.random() * 0.35;
        const rot = Math.random() * Math.PI;
        const speed = 2.4 * (0.8 + intensity * 0.3);
        for (let i = 0; i < baseCount; i++) {
          const a = (Math.PI * 2 * i) / baseCount;
          const rx = Math.cos(a) * speed;
          const ry = Math.sin(a) * speed * tilt;
          const vx = rx * Math.cos(rot) - ry * Math.sin(rot);
          const vy = rx * Math.sin(rot) + ry * Math.cos(rot);
          this.particles.push({
            x,
            y,
            px: x,
            py: y,
            vx,
            vy,
            rgb,
            size: 1.9,
            life: 1,
            decay: 0.011 + Math.random() * 0.006,
            gravity: 0.018,
            drag: 0.982
          });
        }
        return;
      }

      if (style === "willow") {
        for (let i = 0; i < baseCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = (0.8 + Math.random() * 3.1) * (0.8 + intensity * 0.3);
          this.particles.push({
            x,
            y,
            px: x,
            py: y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.5,
            rgb: [252, 219, 146],
            size: Math.random() * 2.1 + 1.1,
            life: 1,
            decay: 0.006 + Math.random() * 0.006,
            gravity: 0.036,
            drag: 0.974,
            trail: true
          });
        }
        return;
      }

      // Peony + bright inner core
      for (let i = 0; i < baseCount; i++) {
        const a = (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.22;
        const inner = i % 4 === 0;
        const sp = (inner ? 0.6 + Math.random() * 1.2 : 1.3 + Math.random() * 2.6) * (0.8 + intensity * 0.25);
        this.particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          rgb: inner ? [255, 248, 228] : rgb,
          size: inner ? 1.6 : Math.random() * 2.3 + 0.95,
          life: 1,
          decay: 0.009 + Math.random() * 0.01,
          gravity: 0.024,
          drag: 0.979,
          trail: !inner
        });
      }
    }

    launchGrandShow(paletteKey = "gold", shells = 5) {
      for (let i = 0; i < shells; i++) {
        setTimeout(() => {
          const tx = this.width * (0.2 + Math.random() * 0.6);
          const ty = this.height * (0.16 + Math.random() * 0.36);
          const styles = ["willow", "ring", "peony"];
          const st = styles[i % styles.length];
          const pal = i % 2 === 0 ? paletteKey : PALETTE_KEYS[(i + 1) % PALETTE_KEYS.length];
          this.burst(tx, ty, pal, 1.25, st);
          window.nightAudio?.playSpark(tx / Math.max(1, this.width), ty / Math.max(1, this.height), i === 0);
        }, i * 260);
      }
    }

    showSkyBanner(text, durationMs = 2400) {
      this.skyBanner = {
        text,
        start: performance.now(),
        duration: durationMs
      };
    }

    burnTextToEmbers(rawText) {
      const text = (rawText || "").trim().slice(0, 84);
      if (!text) return;

      const off = document.createElement("canvas");
      const ow = Math.min(760, Math.max(320, Math.floor(this.width * 0.86)));
      const oh = 180;
      off.width = ow;
      off.height = oh;
      const octx = off.getContext("2d");

      const fontSize = text.length > 42 ? 26 : text.length > 24 ? 34 : 42;
      octx.fillStyle = "#ffffff";
      octx.font = `700 ${fontSize}px Georgia, serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";

      const words = text.split(/\s+/);
      const lines = [];
      let cur = "";
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (octx.measureText(test).width > ow - 44 && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);

      const lineSlice = lines.slice(0, 2);
      const lineH = fontSize * 1.28;
      const startY = oh / 2 - ((lineSlice.length - 1) * lineH) / 2;
      lineSlice.forEach((ln, idx) => {
        octx.fillText(ln, ow / 2, startY + idx * lineH);
      });

      const img = octx.getImageData(0, 0, ow, oh).data;
      const step = this.reducedMotion ? 5 : 3;
      const originX = (this.width - ow) / 2;
      const originY = this.height * 0.44 - oh / 2;
      const now = performance.now();

      for (let y = 0; y < oh; y += step) {
        for (let x = 0; x < ow; x += step) {
          const alpha = img[(y * ow + x) * 4 + 3];
          if (alpha > 110) {
            const delay = 480 + (x / ow) * 950 + Math.random() * 220;
            this.embers.push({
              x: originX + x,
              y: originY + y,
              vx: (Math.random() - 0.35) * 1.15,
              vy: -(0.7 + Math.random() * 2.1),
              size: Math.random() * 2.1 + 1.0,
              igniteAt: now + delay,
              life: 1,
              decay: 0.007 + Math.random() * 0.009,
              seed: Math.random() * 10
            });
          }
        }
      }
      window.nightAudio?.playFireEmbers();
    }

    _drawFourPointStar(ctx, x, y, outerR, innerR, fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    _loop(now) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      // Soft nocturnal trail clear
      ctx.fillStyle = "rgba(6, 9, 21, 0.24)";
      ctx.fillRect(0, 0, w, h);

      // Subtle horizon glow
      const grad = ctx.createRadialGradient(w * 0.5, h * 1.08, 10, w * 0.5, h * 1.08, Math.max(w, h) * 0.65);
      grad.addColorStop(0, "rgba(38, 52, 112, 0.09)");
      grad.addColorStop(1, "rgba(6, 9, 21, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Background twinkling stars
      for (const s of this.bgStars) {
        s.phase += s.speed;
        const a = Math.max(0.05, s.baseA + Math.sin(s.phase) * 0.14);
        ctx.fillStyle = `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ambient Breeze slow distant fireworks when Salon Mode is active
      if (this.ambientBreeze && now - this._lastBreeze > 3400) {
        this._lastBreeze = now;
        const bx = w * (0.16 + Math.random() * 0.68);
        const by = h * (0.15 + Math.random() * 0.42);
        const styles = ["willow", "ring", "peony"];
        this.burst(bx, by, null, 0.9, styles[Math.floor(Math.random() * styles.length)]);
      }

      // Giant Translucent Sky Watermark Countdown (reactive to firework flashes)
      if (this.watermarkClock.main && !this.skyBanner) {
        const flashBoost = Math.min(0.095, this.particles.length * 0.00085);
        const baseFill = this.watermarkClock.emphasize ? 0.13 : 0.068;
        const baseStroke = this.watermarkClock.emphasize ? 0.24 : 0.125;
        const breathe = this.reducedMotion ? 0 : Math.sin(now * 0.0012) * 0.01;
        const fillAlpha = Math.max(0.03, baseFill + breathe + flashBoost);
        const strokeAlpha = Math.max(0.06, baseStroke + breathe + flashBoost * 1.35);

        const isLandscape = w >= h;
        const fontPx = Math.floor(
          isLandscape ? Math.min(h * 0.31, w * 0.165, 230) : Math.min(w * 0.195, 118)
        );
        const centerY = isLandscape ? h * 0.5 : h * 0.46;

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (this.watermarkClock.label) {
          const labelPx = Math.max(11, Math.floor(fontPx * 0.13));
          ctx.font = `600 ${labelPx}px system-ui, -apple-system, sans-serif`;
          ctx.fillStyle = `rgba(243, 201, 105, ${Math.min(0.38, strokeAlpha * 1.1)})`;
          ctx.fillText(this.watermarkClock.label, w * 0.5, centerY - fontPx * 0.62);
        }

        ctx.font = `700 ${fontPx}px Georgia, "Liberation Serif", serif`;
        ctx.fillStyle = `rgba(246, 209, 126, ${fillAlpha})`;
        ctx.strokeStyle = `rgba(255, 242, 204, ${strokeAlpha})`;
        ctx.lineWidth = isLandscape ? 1.5 : 1.1;
        ctx.fillText(this.watermarkClock.main, w * 0.5, centerY);
        ctx.strokeText(this.watermarkClock.main, w * 0.5, centerY);
        ctx.restore();
      }

      // 1) Delicate spatial constellation threads across physically nearby stars
      const cLen = this.communityStars.length;
      const maxSpatialDist = cLen > 100 ? 132 : 165;
      for (let i = 0; i < cLen; i++) {
        const s1 = this.communityStars[i];
        const x1 = s1.sky_x * w;
        const y1 = s1.sky_y * h;

        for (let j = i + 1; j < cLen; j++) {
          const s2 = this.communityStars[j];
          const x2 = s2.sky_x * w;
          const y2 = s2.sky_y * h;
          if (Math.abs(x1 - x2) > maxSpatialDist || Math.abs(y1 - y2) > maxSpatialDist) continue;
          const dist = Math.hypot(x1 - x2, y1 - y2);
          if (dist < maxSpatialDist) {
            const alpha = (1 - dist / maxSpatialDist) * 0.1;
            ctx.strokeStyle = `rgba(224, 214, 185, ${alpha})`;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }

      // 2) Permanent Golden Genealogy Constellation Threads (mother -> daughter via parent_slug)
      const activeSlug = this.hoveredStar?.slug || this.focusedSlug || null;
      for (let i = 0; i < cLen; i++) {
        const child = this.communityStars[i];
        if (!child.parent_slug) continue;
        const parent = this.starMap.get(child.parent_slug);
        if (!parent) continue;

        const x1 = parent.sky_x * w;
        const y1 = parent.sky_y * h;
        const x2 = child.sky_x * w;
        const y2 = child.sky_y * h;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const curveLift = Math.min(48, Math.max(14, dist * 0.14));
        const ctrlX = (x1 + x2) * 0.5;
        const ctrlY = (y1 + y2) * 0.5 - curveLift;

        const isRelatedActive =
          activeSlug && (activeSlug === child.slug || activeSlug === parent.slug);

        ctx.save();
        ctx.strokeStyle = isRelatedActive
          ? "rgba(255, 226, 150, 0.82)"
          : "rgba(246, 204, 114, 0.34)";
        ctx.lineWidth = isRelatedActive ? 1.85 : 1.15;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
        ctx.stroke();

        // Subtle traveling spark along mother -> daughter bond
        if (!this.reducedMotion) {
          const t = ((now * 0.00038 + i * 0.27) % 1 + 1) % 1;
          const omt = 1 - t;
          const px = omt * omt * x1 + 2 * omt * t * ctrlX + t * t * x2;
          const py = omt * omt * y1 + 2 * omt * t * ctrlY + t * t * y2;
          ctx.fillStyle = isRelatedActive
            ? "rgba(255, 248, 220, 0.95)"
            : "rgba(246, 209, 126, 0.62)";
          ctx.beginPath();
          ctx.arc(px, py, isRelatedActive ? 2.3 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3) Live Shooting Stars / Rockets arriving for newly lit community stars
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const rk = this.rockets[i];
        const elapsed = now - rk.startTime;
        const t = Math.min(1, elapsed / rk.duration);
        const ease = 1 - Math.pow(1 - t, 2.2);
        const omt = 1 - ease;

        rk.px = rk.x;
        rk.py = rk.y;
        rk.x = omt * omt * rk.startX + 2 * omt * ease * rk.ctrlX + ease * ease * rk.tx;
        rk.y = omt * omt * rk.startY + 2 * omt * ease * rk.ctrlY + ease * ease * rk.ty;

        ctx.strokeStyle = `rgba(${rk.rgb[0]}, ${rk.rgb[1]}, ${rk.rgb[2]}, 0.88)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rk.px, rk.py);
        ctx.lineTo(rk.x, rk.y);
        ctx.stroke();

        this._drawFourPointStar(ctx, rk.x, rk.y, 6, 2, "rgba(255, 250, 236, 0.96)");

        if (Math.random() < 0.75) {
          this.particles.push({
            x: rk.x,
            y: rk.y,
            px: rk.x,
            py: rk.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8 + 0.25,
            rgb: rk.rgb,
            size: 1.4,
            life: 0.75,
            decay: 0.032,
            gravity: 0.015,
            drag: 0.96,
            trail: false
          });
        }

        if (t >= 1) {
          this.rockets.splice(i, 1);
          this.burst(rk.tx, rk.ty, rk.palette, 1.2, "willow");
          window.nightAudio?.playSpark(rk.skyX, rk.skyY, true);
        }
      }

      // 4) Draw named community stars
      for (let i = 0; i < cLen; i++) {
        const s = this.communityStars[i];
        const sx = s.sky_x * w;
        const sy = s.sky_y * h;
        const rgb = PALETTES[s.palette] || PALETTES.gold;
        const isFocused = this.focusedSlug && s.slug === this.focusedSlug;
        const isHovered = this.hoveredStar && s.slug === this.hoveredStar.slug;
        const pulse = this.reducedMotion ? 1 : 0.88 + Math.sin(now * 0.0024 + i * 1.7) * 0.16;
        const energy = (s.sparks || 1) + (s.cheers || 0) * 1.3 + (s.hugs || 0) * 1.3;
        const baseR = (isFocused ? 6.5 : isHovered ? 5.6 : 3.6 + Math.min(2.4, energy * 0.05)) * pulse;

        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${isFocused || isHovered ? 0.28 : 0.14})`;
        ctx.beginPath();
        ctx.arc(sx, sy, baseR * 2.7, 0, Math.PI * 2);
        ctx.fill();

        if (isFocused || isHovered) {
          ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.55)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, baseR * 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        this._drawFourPointStar(ctx, sx, sy, baseR * 1.55, baseR * 0.48, "rgba(255, 249, 232, 0.95)");

        if (isHovered || isFocused) {
          ctx.font = "600 12px system-ui, -apple-system, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(255, 248, 228, 0.92)";
          ctx.fillText(s.recipient, sx, sy - baseR * 3.8 - 4);
        }
      }

      // User interactive spark constellation anchors
      for (let i = this.userAnchors.length - 1; i >= 0; i--) {
        const a = this.userAnchors[i];
        a.x += a.vx;
        a.y += a.vy;
        a.life -= a.decay;
        if (a.life <= 0) {
          this.userAnchors.splice(i, 1);
          continue;
        }
        for (let j = i - 1; j >= 0; j--) {
          const b = this.userAnchors[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 195) {
            const al = (1 - d / 195) * Math.min(a.life, b.life) * 0.25;
            ctx.strokeStyle = `rgba(243, 201, 105, ${al})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${a.rgb[0]}, ${a.rgb[1]}, ${a.rgb[2]}, ${a.life * 0.8})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sky number / 2027 banner during 12 Campanadas
      if (this.skyBanner) {
        const elapsed = now - this.skyBanner.start;
        if (elapsed > this.skyBanner.duration) {
          this.skyBanner = null;
        } else {
          const t = elapsed / this.skyBanner.duration;
          const alpha = t < 0.15 ? t / 0.15 : t > 0.78 ? (1 - t) / 0.22 : 1;
          ctx.save();
          ctx.font = `700 ${Math.min(130, Math.floor(w * 0.22))}px Georgia, serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = `rgba(255, 236, 178, ${Math.max(0, alpha * 0.88)})`;
          ctx.shadowColor = "rgba(243, 201, 105, 0.55)";
          ctx.shadowBlur = 32;
          ctx.fillText(this.skyBanner.text, w * 0.5, h * 0.28);
          ctx.restore();
        }
      }

      // Firework particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        const [r, g, b] = p.rgb;
        if (p.trail) {
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${p.life * 0.65})`;
          ctx.lineWidth = Math.max(0.8, p.size * p.life);
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, p.size * p.life), 0, Math.PI * 2);
        ctx.fill();
      }

      // Bonfire disintegrating text embers
      for (let i = this.embers.length - 1; i >= 0; i--) {
        const em = this.embers[i];
        if (now < em.igniteAt) {
          const heat = Math.max(0, 1 - (em.igniteAt - now) / 420);
          const g = Math.floor(235 - heat * 55);
          const b = Math.floor(210 - heat * 140);
          ctx.fillStyle = `rgba(255, ${g}, ${b}, 0.92)`;
          ctx.fillRect(em.x, em.y, 2.3, 2.3);
          continue;
        }

        em.vx += Math.sin(now * 0.006 + em.seed) * 0.035;
        em.x += em.vx;
        em.y += em.vy;
        em.life -= em.decay;

        if (em.life <= 0) {
          this.embers.splice(i, 1);
          continue;
        }

        const l = em.life;
        const r = 255;
        const g = Math.floor(90 + l * 145);
        const b = Math.floor(20 + l * l * 120);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${l})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size * (0.4 + l * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame((t) => this._loop(t));
    }

    /**
     * Render a crisp 1080x1920 vertical PNG card for Instagram Stories / WhatsApp Status
     * with dynamic font sizing, midnight lock privacy, exact /d/{slug} link, and Web Share API support.
     */
    async exportStoryCard(star, lang = "es") {
      const W = 1080;
      const H = 1920;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d");

      const rgb = PALETTES[star.palette] || PALETTES.gold;
      const accentCss = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
      const isPastMidnight = Date.now() >= new Date(2027, 0, 1, 0, 0, 0).getTime();
      const isLockedNow = Boolean(star.unlock_midnight) && !isPastMidnight;

      // Deep twilight vertical background
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#050712");
      bg.addColorStop(0.52, "#0c1229");
      bg.addColorStop(1, "#182146");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      // Soft celestial radial aura
      const aura = g.createRadialGradient(W / 2, 430, 20, W / 2, 430, 440);
      aura.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.24)`);
      aura.addColorStop(1, "rgba(12, 18, 41, 0)");
      g.fillStyle = aura;
      g.fillRect(0, 0, W, H);

      // Deterministic starfield
      let hash = 2166136261;
      const slug = star.slug || "nv2026";
      for (let i = 0; i < slug.length; i++) {
        hash ^= slug.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      const rand = () => {
        hash ^= hash << 13;
        hash ^= hash >>> 17;
        hash ^= hash << 5;
        return ((hash >>> 0) % 10000) / 10000;
      };

      for (let i = 0; i < 95; i++) {
        const sx = 60 + rand() * (W - 120);
        const sy = 60 + rand() * (H - 120);
        const sr = 1.2 + rand() * 2.2;
        g.fillStyle = `rgba(232, 238, 255, ${0.18 + rand() * 0.5})`;
        g.beginPath();
        g.arc(sx, sy, sr, 0, Math.PI * 2);
        g.fill();
      }

      // Double gold editorial frame
      g.strokeStyle = "rgba(243, 201, 105, 0.52)";
      g.lineWidth = 3;
      g.strokeRect(48, 48, W - 96, H - 96);
      g.strokeStyle = "rgba(255, 255, 255, 0.14)";
      g.lineWidth = 1.5;
      g.strokeRect(64, 64, W - 128, H - 128);

      // Top badge
      g.textAlign = "center";
      g.font = "700 26px system-ui, -apple-system, sans-serif";
      g.fillStyle = accentCss;
      const numStr = String(star.number || 1).padStart(4, "0");
      const badge =
        lang === "en"
          ? `✦  STAR #${numStr}  ·  ${isPastMidnight ? "NEW YEAR 2027" : "NEW YEAR'S EVE 2026"}  ✦`
          : `✦  ESTRELLA #${numStr}  ·  ${isPastMidnight ? "AÑO NUEVO 2027" : "NOCHEVIEJA 2026"}  ✦`;
      g.fillText(badge, W / 2, 148);

      // Astrolabe + custom constellation
      const cx = W / 2;
      const cy = 408;
      g.strokeStyle = "rgba(243, 201, 105, 0.22)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, 195, 0, Math.PI * 2);
      g.stroke();

      g.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.35)`;
      g.beginPath();
      g.arc(cx, cy, 138, 0, Math.PI * 2);
      g.stroke();

      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rand() * 0.6;
        const r = 50 + rand() * 115;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      g.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.62)`;
      g.lineWidth = 2.6;
      g.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      });
      g.closePath();
      g.stroke();

      pts.forEach(([px, py], idx) => {
        if (idx === 0) {
          this._drawFourPointStar(g, px, py, 24, 7, "#fff7df");
        } else {
          g.fillStyle = "#fff7df";
          g.beginPath();
          g.arc(px, py, 5.5, 0, Math.PI * 2);
          g.fill();
        }
      });

      // Recipient Title
      g.fillStyle = "#fffaf0";
      g.font = "700 68px Georgia, serif";
      const recPrefix = lang === "en" ? "For " : "Para ";
      const recLines = this._wrapCanvasText(g, `${recPrefix}${star.recipient}`, W - 210);
      let y = 708;
      recLines.slice(0, 2).forEach((ln) => {
        g.fillText(ln, W / 2, y);
        y += 80;
      });

      // Message quote (protect sealed midnight capsules + elastic font size so 380 chars never clip)
      y += 22;
      const displayMsg = isLockedNow
        ? lang === "en"
          ? "🔒 Midnight Capsule — Sealed until the clock strikes 00:00 · 2027"
          : "🔒 Cápsula de medianoche — Sellada hasta que den las 00:00 · 2027"
        : `«${star.message || ""}»`;

      const tiers = [
        { size: 42, lineH: 56, maxLines: 7 },
        { size: 35, lineH: 47, maxLines: 9 },
        { size: 29, lineH: 39, maxLines: 12 }
      ];
      let chosenTier = tiers[tiers.length - 1];
      let msgLines = [];
      for (const tier of tiers) {
        g.font = `italic ${tier.size}px Georgia, serif`;
        const wrapped = this._wrapCanvasText(g, displayMsg, W - 220);
        msgLines = wrapped;
        chosenTier = tier;
        if (wrapped.length <= tier.maxLines) break;
      }

      g.fillStyle = isLockedNow ? "#ffe4a0" : "rgba(248, 244, 234, 0.95)";
      g.font = `italic ${chosenTier.size}px Georgia, serif`;
      const shownLines = msgLines.slice(0, chosenTier.maxLines);
      if (msgLines.length > chosenTier.maxLines && shownLines.length > 0) {
        shownLines[shownLines.length - 1] = shownLines[shownLines.length - 1].replace(/\.*$/, "") + "…";
      }
      shownLines.forEach((ln) => {
        g.fillText(ln, W / 2, y);
        y += chosenTier.lineH;
      });

      // Sender
      y += 18;
      g.fillStyle = "#f3c969";
      g.font = "600 34px system-ui, -apple-system, sans-serif";
      g.fillText(`— ${star.sender}`, W / 2, y);

      // Augury card box near bottom
      const boxY = Math.min(1490, Math.max(y + 54, 1410));
      const boxH = 236;
      g.fillStyle = "rgba(255, 255, 255, 0.05)";
      g.strokeStyle = "rgba(243, 201, 105, 0.34)";
      g.lineWidth = 2;
      g.beginPath();
      if (g.roundRect) {
        g.roundRect(106, boxY, W - 212, boxH, 28);
      } else {
        g.rect(106, boxY, W - 212, boxH);
      }
      g.fill();
      g.stroke();

      g.fillStyle = "#f3c969";
      g.font = "700 23px system-ui, -apple-system, sans-serif";
      g.fillText(
        lang === "en" ? "🔮  2027 AUGURY" : "🔮  AUGURIO PARA 2027",
        W / 2,
        boxY + 52
      );

      g.fillStyle = "#f6f1e3";
      g.font = "italic 30px Georgia, serif";
      const augLines = this._wrapCanvasText(g, star.augury || "", W - 280);
      let ay = boxY + 104;
      augLines.slice(0, 3).forEach((ln) => {
        g.fillText(ln, W / 2, ay);
        ay += 42;
      });

      // Footer with exact star URL (/d/{slug})
      const directPath = star.slug ? `2026.deft.work/d/${star.slug}` : "2026.deft.work";
      g.fillStyle = "#f6cc72";
      g.font = "700 29px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
      g.fillText(directPath, W / 2, H - 134);

      g.fillStyle = "rgba(232, 224, 204, 0.72)";
      g.font = "500 23px system-ui, -apple-system, sans-serif";
      g.fillText(
        lang === "en"
          ? "✦  Light a star in the shared sky · 2026 → 2027  ✦"
          : "✦  Enciende tu estrella en el cielo compartido · 2026 → 2027  ✦",
        W / 2,
        H - 92
      );

      const safeName = (star.recipient || "nochevieja")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "estrella";
      const filename = `estrella-2027-${safeName}.png`;

      const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
      if (!blob) return;

      // Prefer native mobile share sheet (WhatsApp Status, Instagram Stories, Save Image on iOS/Android)
      if (typeof File !== "undefined" && navigator.canShare && navigator.share) {
        try {
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: lang === "en" ? `✦ A star for ${star.recipient}` : `✦ Una estrella para ${star.recipient}`,
              text: `https://${directPath}`
            });
            return;
          }
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }

      // Desktop & fallback clean Blob URL download
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
    }

    _wrapCanvasText(ctx, text, maxWidth) {
      const paragraphs = String(text || "").split(/\r?\n/);
      const lines = [];
      for (const para of paragraphs) {
        const words = para.trim().split(/\s+/).filter(Boolean);
        if (!words.length) {
          if (lines.length) lines.push("");
          continue;
        }
        let current = "";
        for (const word of words) {
          // Break single extra-long unbroken tokens safely
          if (ctx.measureText(word).width > maxWidth) {
            if (current) {
              lines.push(current);
              current = "";
            }
            let chunk = "";
            for (const ch of word) {
              if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            current = chunk;
            continue;
          }
          const candidate = current ? `${current} ${word}` : word;
          if (ctx.measureText(candidate).width > maxWidth && current) {
            lines.push(current);
            current = word;
          } else {
            current = candidate;
          }
        }
        if (current) lines.push(current);
      }
      return lines;
    }
  }

  window.NightSkyEngine = NightSkyEngine;
})();
