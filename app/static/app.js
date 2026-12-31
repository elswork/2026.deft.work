(() => {
  const bootEl = document.getElementById("boot-data");
  const BOOT = bootEl
    ? JSON.parse(bootEl.textContent)
    : {
        baseUrl: window.location.origin,
        focusedStar: null,
        sky: { total_stars: 12, stars: [] },
        auguries: { es: [], en: [] }
      };

  const I18N = {
    es: {
      brand_name: "Nochevieja 2026",
      brand_name_2027: "Año Nuevo 2027",
      stars_lit_label: "estrellas encendidas",
      sound_on: "Sonido",
      sound_off: "Silencio",
      stop_btn: "Detener",
      hero_eyebrow: "El cielo compartido · 31 de diciembre",
      hero_eyebrow_2027: "Primer cielo de 2027 · ¡Feliz Año Nuevo!",
      hero_title: "Enciende una estrella para quien iluminó tu 2026",
      hero_title_2027: "Enciende tu estrella de Año Nuevo para quien iluminó tu 2026",
      hero_sub:
        "Toca el cielo para lanzar pólvora silenciosa, pulsa cualquier estrella encendida para leer su deseo o dedica una cápsula personal con augurio para 2027.",
      hero_sub_2027:
        "¡Ya estamos en 2027! Explora los deseos encendidos esta noche o dedica una estrella con augurio de Año Nuevo a quien más quieras.",
      open_my_star: "Abrir mi estrella",
      react_spark: "Destello",
      react_cheer: "Brindar",
      react_hug: "Abrazo",
      peek_open: "Abrir →",
      augury_title: "🔮 Tu augurio para 2027",
      augury_reroll: "↻ Otra chispa",
      cta_dedicate_other_short: "Dedicar a otra persona",
      btn_story_card: "Guardar postal Stories",
      btn_share_star: "Compartir enlace",
      btn_explore_sky: "Ver el cielo",
      dock_dedicate: "Dedicar una estrella",
      dock_my_star: "Mi dedicatoria",
      dock_burn: "Quemar algo de 2026",
      dock_bells: "Las 12 Campanadas",
      hud_footnote:
        "Toca o arrastra en el cielo para lanzar chispas · Pulsa una estrella brillante para leer su deseo · 2026.deft.work",
      compose_title: "Dedica una estrella de Nochevieja",
      compose_title_2027: "Dedica una estrella de Año Nuevo 2027",
      compose_lead:
        "Crea un enlace único con su propia constelación, tu mensaje y un augurio de buena suerte para 2027. Listo para enviar por WhatsApp o Telegram.",
      label_recipient: "¿Para quién es?",
      label_sender: "¿De parte de quién?",
      label_presets: "Inspiración en un toque (puedes editarlo libremente)",
      preset_warm: "🥂 Cariño real",
      preset_humor: "😂 Humor fino",
      preset_family: "🫂 Familia",
      preset_friends: "🚀 Amigos",
      preset_calm: "🌙 Calma",
      label_message: "Tu dedicatoria",
      label_palette: "Color de su constelación",
      pal_gold: "Oro Champán",
      pal_rose: "Rosa Aurora",
      pal_cyan: "Azul Egeo",
      pal_violet: "Violeta Nébula",
      pal_emerald: "Esmeralda",
      label_delivery: "Apertura de la cápsula",
      mode_instant: "🔓 Abrir al instante",
      mode_midnight: "🕛 Sellada hasta las 00:00",
      label_public_sky: "Encender también esta estrella en el cielo público compartido",
      btn_create_star: "Encender estrella y crear enlace",
      btn_creating: "Encendiendo estrella…",
      share_title: "¡Tu estrella ya brilla en el cielo!",
      btn_copy: "Copiar",
      copied: "Copiado",
      copy_failed: "Error al copiar",
      btn_native_share: "Compartir con otra app…",
      btn_download_story: "Postal 9:16 (Stories)",
      btn_view_ceremony: "Ver cómo se abre",
      burn_title: "La Hoguera Silenciosa de 2026",
      burn_lead:
        "Escribe una carga, una prisa o un mal rato que quieras dejar atrás en 2026. Es 100 % privado: nunca se envía al servidor y verás cómo cada letra se deshace en chispas hacia la noche.",
      burn_c1: "Las prisas constantes",
      burn_c2: "La culpa por descansar",
      burn_c3: "El ruido que no sumaba",
      burn_c4: "Lo que no dependía de mí",
      burn_label: "¿Qué se queda en 2026?",
      burn_submit: "Convertir en ceniza y chispas",
      burn_released: "✦ Soltado. Entras en 2027 más ligero.",
      explore_title: "Buscar en el cielo compartido",
      explore_lead:
        "Encuentra cualquier estrella pública por destinatario, remitente o número (#0014) para localizarla en el firmamento o abrir su deseo.",
      explore_search_label: "Buscar estrella",
      explore_search_placeholder: "Busca un nombre o #número…",
      explore_locate: "🌌 En cielo",
      explore_open: "💌 Abrir",
      explore_empty: "No hemos encontrado ninguna estrella pública con esa búsqueda.",
      happy_2027: "🥂 ¡Feliz 2027!",
      ambient_mode: "Modo salón",
      landscape_recommend: "Gira el móvil en horizontal para ver el cielo panorámico y la gran cuenta atrás",
      watermark_label: "CUENTA ATRÁS · 2027",
      watermark_2027_label: "¡BIENVENIDO, NUEVO AÑO!"
    },
    en: {
      brand_name: "New Year's Eve 2026",
      brand_name_2027: "New Year 2027",
      stars_lit_label: "stars lit tonight",
      sound_on: "Sound",
      sound_off: "Muted",
      stop_btn: "Stop",
      hero_eyebrow: "The Shared Midnight Sky · Dec 31",
      hero_eyebrow_2027: "First Sky of 2027 · Happy New Year!",
      hero_title: "Light a star for someone who brightened your 2026",
      hero_title_2027: "Light a New Year star for someone who brightened your 2026",
      hero_sub:
        "Tap the sky for silent fireworks, touch any glowing star to read its wish, or send a personal midnight capsule with a 2027 augury.",
      hero_sub_2027:
        "Welcome to 2027! Explore the wishes lit across the sky tonight or send a New Year star and 2027 augury to someone you love.",
      open_my_star: "Open my star",
      react_spark: "Spark",
      react_cheer: "Toast",
      react_hug: "Hug",
      peek_open: "Open →",
      augury_title: "🔮 Your 2027 augury",
      augury_reroll: "↻ Another spark",
      cta_dedicate_other_short: "Light for someone else",
      btn_story_card: "Save Story card",
      btn_share_star: "Share link",
      btn_explore_sky: "Explore sky",
      dock_dedicate: "Dedicate a star",
      dock_my_star: "My dedication",
      dock_burn: "Burn 2026 baggage",
      dock_bells: "The 12 Midnight Bells",
      hud_footnote:
        "Tap or drag the sky for sparks · Touch any bright star to read its wish · 2026.deft.work",
      compose_title: "Dedicate a New Year's Eve Star",
      compose_title_2027: "Dedicate a 2027 New Year Star",
      compose_lead:
        "Create a unique link with its own constellation, your message, and a good-luck augury for 2027—ready for WhatsApp or Telegram.",
      label_recipient: "Who is it for?",
      label_sender: "From whom?",
      label_presets: "One-tap inspiration (freely editable)",
      preset_warm: "🥂 Genuine warmth",
      preset_humor: "😂 Gentle humor",
      preset_family: "🫂 Family",
      preset_friends: "🚀 True friends",
      preset_calm: "🌙 Calm wish",
      label_message: "Your dedication",
      label_palette: "Constellation color",
      pal_gold: "Champagne Gold",
      pal_rose: "Aurora Rose",
      pal_cyan: "Aegean Blue",
      pal_violet: "Nebula Violet",
      pal_emerald: "Emerald",
      label_delivery: "Capsule unlock mode",
      mode_instant: "🔓 Open immediately",
      mode_midnight: "🕛 Sealed until 00:00",
      label_public_sky: "Also light this star in the shared public sky",
      btn_create_star: "Light star & create link",
      btn_creating: "Lighting star…",
      share_title: "Your star is shining in the sky!",
      btn_copy: "Copy",
      copied: "Copied",
      copy_failed: "Copy failed",
      btn_native_share: "Share via another app…",
      btn_download_story: "9:16 Story Card",
      btn_view_ceremony: "Preview unveiling",
      burn_title: "The Silent Bonfire of 2026",
      burn_lead:
        "Write down one worry, rush, or heavy moment to leave behind in 2026. 100% private on your device—watch every letter dissolve into rising embers.",
      burn_c1: "Constant rushing",
      burn_c2: "Guilt about resting",
      burn_c3: "Unnecessary noise",
      burn_c4: "Things outside my control",
      burn_label: "What stays behind in 2026?",
      burn_submit: "Turn into ash & sparks",
      burn_released: "✦ Released. You step into 2027 lighter.",
      explore_title: "Search the shared sky",
      explore_lead:
        "Find any public star by recipient, sender, or #number to highlight it in the night sky or open its full wish.",
      explore_search_label: "Search star",
      explore_search_placeholder: "Search a name or #number…",
      explore_locate: "🌌 In sky",
      explore_open: "💌 Open",
      explore_empty: "No public stars matched that search.",
      happy_2027: "🥂 Happy 2027!",
      ambient_mode: "Ambient mode",
      landscape_recommend: "Rotate your phone sideways for the panoramic sky & giant background countdown",
      watermark_label: "COUNTDOWN TO 2027",
      watermark_2027_label: "WELCOME, NEW YEAR!"
    }
  };

  const PRESETS = {
    es: {
      warm: [
        "Gracias por haber hecho que 2026 pesara menos y brillara bastante más. Ojalá 2027 nos regale tiempo sin mirar el reloj.",
        "Entre tanto ruido de este año, coincidir contigo ha sido de lo mejor de mi 2026. Que el año nuevo te traiga calma y cosas bonitas.",
        "No quería despedir 2026 con un mensaje copiado y pegado: gracias de corazón por estar ahí cuando hacía falta."
      ],
      humor: [
        "Sobrevivimos a 2026 con dignidad discutible pero risas innegables. Que en 2027 nos toque menos drama y más sobremesas largas.",
        "Mi propósito para 2027 es no hacer listas de propósitos, salvo uno: seguir echándonos unas risas como las de este año.",
        "Te encendí una estrella porque salía más barato que un jamón ibérico y engorda menos. ¡Feliz 2027!"
      ],
      family: [
        "Da igual cuántas vueltas dé el año: saber que estáis ahí sigue siendo el mejor refugio del mundo. Feliz entrada en 2027.",
        "Por cada comida juntos, cada llamada a tiempo y todo el cariño que dais sin pedir nada a cambio. Os quiero muchísimo.",
        "Que 2027 nos traiga salud, tranquilidad en casa y muchas excusas para sentarnos alrededor de la misma mesa."
      ],
      friends: [
        "Por las cenas improvisadas que arreglan semanas enteras y por los amigos que no necesitan verse a diario para estar siempre cerca.",
        "Si 2027 viene con curvas, al menos ya sé con quién merece la pena subirse al coche. ¡Por otro año memorable!",
        "Que nunca nos falte una terraza, una historia exagerada y diez minutos más antes de irnos a casa. ¡Feliz 2027!"
      ],
      calm: [
        "Que 2027 vaya despacio donde tenga que ir despacio, y que te regale mañanas tranquilas y noches de dormir del tirón.",
        "Te deseo un año nuevo sin prisas prestadas: menos obligaciones absurdas y más sitios donde se respire a gusto.",
        "Respira hondo: 2026 ya está hecho. Que lo que empieza esta medianoche te trate con muchísima suavidad."
      ]
    },
    en: {
      warm: [
        "Thank you for making 2026 feel lighter and brighter. Here's to unhurried hours and good memories together in 2027.",
        "Skipping the copy-pasted chain texts tonight just to say: having you in my corner was one of the best parts of 2026.",
        "May 2027 meet you with warmth, good health, and plenty of reasons to smile without rushing."
      ],
      humor: [
        "We survived 2026 with questionable grace and undeniable laughs. May 2027 bring less plot twists and better snacks.",
        "My only 2027 resolution is zero resolutions—except keeping our best running jokes alive all year.",
        "I lit a star for you because fireworks are illegal in my living room. Happy 2027!"
      ],
      family: [
        "No matter how fast the year spins, knowing you're there remains home base. Wishing us a warm, healthy 2027.",
        "For every shared table, timely phone call, and quiet kindness all year long—thank you and happy New Year.",
        "May 2027 bring peace at home, good health, and plenty of long dinners together."
      ],
      friends: [
        "To spontaneous nights that fix entire weeks, and friends who pick right back up no matter how busy life gets.",
        "Whatever 2027 throws at us, I'm glad you're part of the crew. Let's make it one to remember!",
        "May we never run out of good coffee, bad excuses to hang out, and laughs that last past midnight."
      ],
      calm: [
        "Wishing you an unhurried 2027: fewer borrowed pressures, deeper sleep, and quiet mornings you actually enjoy.",
        "Take a deep breath—2026 is done. May the year ahead treat you gently from day one.",
        "Here's to letting go of what weighed too much and stepping into 2027 feeling light."
      ]
    }
  };

  const SENDER_STORAGE_KEY = "nv2026_sender_name";
  const isFinePointer = () => window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  const urlLang = new URLSearchParams(window.location.search).get("lang");
  let lang = urlLang === "en" || BOOT.focusedStar?.lang === "en" ? "en" : "es";

  let currentStar = BOOT.focusedStar || null;
  let lastCreatedStar = BOOT.focusedStar || null;
  let composeParentStar = null;
  let skyData = BOOT.sky || { total_stars: 12, stars: [] };
  const knownSlugs = new Set((skyData.stars || []).map((s) => s.slug));
  if (currentStar?.slug) knownSlugs.add(currentStar.slug);

  let presetCounters = { warm: 0, humor: 0, family: 0, friends: 0, calm: 0 };
  let whisperTimer = null;
  let userSparkCount = 0;
  let auguryCursor = 0;
  let midnightCelebrated = false;
  let postMidnightAdapted = false;
  let bellsTimers = [];
  let bellsRunning = false;
  let ambientActive = false;

  // DOM elements
  const canvas = document.getElementById("sky-canvas");
  const homeHero = document.getElementById("home-hero");
  const unveilBox = document.getElementById("unveil-box");
  const dedicationCard = document.getElementById("dedication-card");
  const dockReopenBtn = document.getElementById("dock-reopen-star-btn");
  const liveStarsCountEl = document.getElementById("live-stars-count");
  const countdownTextEl = document.getElementById("countdown-text");
  const langBtn = document.getElementById("lang-btn");
  const soundBtn = document.getElementById("sound-btn");
  const soundIcon = document.getElementById("sound-icon");
  const soundLabel = document.getElementById("sound-label");
  const skyWhisper = document.getElementById("sky-whisper");
  const srAnnouncer = document.getElementById("sr-announcer");

  const starPeek = document.getElementById("star-peek");
  const peekTitle = document.getElementById("peek-title");
  const peekMsg = document.getElementById("peek-msg");
  const peekSender = document.getElementById("peek-sender");
  const peekSparkBtn = document.getElementById("peek-spark-btn");
  const peekSparkCount = document.getElementById("peek-spark-count");
  const peekCheerBtn = document.getElementById("peek-cheer-btn");
  const peekCheerCount = document.getElementById("peek-cheer-count");
  const peekHugBtn = document.getElementById("peek-hug-btn");
  const peekHugCount = document.getElementById("peek-hug-count");
  const peekOpenLink = document.getElementById("peek-open-link");
  let activePeekStar = null;

  const composeDialog = document.getElementById("compose-dialog");
  const shareDialog = document.getElementById("share-dialog");
  const burnDialog = document.getElementById("burn-dialog");
  const exploreDialog = document.getElementById("explore-dialog");
  const exploreSearchInput = document.getElementById("explore-search-input");
  const exploreResultsEl = document.getElementById("explore-results");

  function t(key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.es[key] || key;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function announceSR(msg) {
    if (!srAnnouncer) return;
    srAnnouncer.textContent = "";
    requestAnimationFrame(() => {
      srAnnouncer.textContent = msg;
    });
  }

  function trackEvent(eventName, slug = null) {
    try {
      const payload = JSON.stringify({
        event: eventName,
        slug: slug || currentStar?.slug || lastCreatedStar?.slug || null
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/event", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function showWhisper(text, duration = 5600) {
    clearTimeout(whisperTimer);
    skyWhisper.classList.remove("visible");
    setTimeout(() => {
      skyWhisper.textContent = text;
      skyWhisper.classList.add("visible");
    }, 140);
    whisperTimer = setTimeout(() => {
      skyWhisper.classList.remove("visible");
    }, duration);
  }

  function starToPreviewShape(star) {
    if (!star) return null;
    if (star.preview !== undefined) return star;
    return {
      ...star,
      preview: star.unlock_midnight && !isPastMidnight2027()
        ? lang === "en"
          ? "Locked until 00:00 · 2027"
          : "Cápsula sellada hasta las 00:00 · 2027"
        : (star.message || "").slice(0, 140)
    };
  }

  // Always guarantee currentStar is present in the canvas star list even if private or older than top 160
  function syncCanvasStars(focusedOverride = undefined) {
    const list = Array.isArray(skyData.stars) ? [...skyData.stars] : [];
    if (currentStar && !list.some((s) => s.slug === currentStar.slug)) {
      list.unshift(starToPreviewShape(currentStar));
    }
    const focusSlug = focusedOverride !== undefined ? focusedOverride : currentStar?.slug || null;
    skyEngine.setCommunityStars(list, focusSlug);
  }

  // Initialize Canvas Engine
  const skyEngine = new window.NightSkyEngine(canvas, {
    onStarSelect(star) {
      openStarPeek(star);
    },
    onUserSpark() {
      if (!starPeek.hidden) {
        starPeek.hidden = true;
      }
      userSparkCount++;
      if (!currentStar && userSparkCount === 1) {
        homeHero.classList.add("quiet");
      }
      if (userSparkCount % 3 === 1) {
        const pool = BOOT.auguries?.[lang] || BOOT.auguries?.es || [];
        if (pool.length) {
          const line = pool[(auguryCursor++) % pool.length];
          showWhisper(`✦ ${line}`, 6000);
        }
      }
    }
  });
  syncCanvasStars(currentStar?.slug || null);

  // --- Modern Web Guidance Dialog & Top-Layer Helpers ---
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations ? dialog.getAnimations({ subtree: true }) : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 380))
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
    dialog.returnValue = "";
  }

  // Fallback for Invoker Commands (`command="show-modal"` / `command="close"`)
  if (!("commandForElement" in HTMLButtonElement.prototype)) {
    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-dialog]");
      if (openBtn) {
        const dlg = document.getElementById(openBtn.getAttribute("data-open-dialog"));
        if (dlg && !dlg.open) dlg.showModal();
        return;
      }
      const closeBtn = e.target.closest("[data-close-dialog]");
      if (closeBtn) {
        const dlg = document.getElementById(closeBtn.getAttribute("data-close-dialog"));
        if (dlg) closeTopLayer(dlg);
      }
    });
  }

  for (const dlg of document.querySelectorAll("dialog.nv-dialog")) {
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeTopLayer(dlg);
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dlg.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e);
      });
      dlg.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e)) closeTopLayer(dlg);
      });
    }
  }

  // --- Copy Button (`command="--copy"` + fallback) ---
  const copyTimers = new WeakMap();
  let lastCopyAnnouncement = "";

  function legacyCopy(text) {
    const prev = document.activeElement;
    const field = Object.assign(document.createElement("textarea"), { value: text });
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
    document.body.append(field);
    field.select();
    try {
      return document.execCommand("copy");
    } finally {
      field.remove();
      prev?.focus?.({ preventScroll: true });
    }
  }

  function reportCopy(button, ok) {
    const tip = button.nextElementSibling;
    clearTimeout(copyTimers.get(button));
    button.removeAttribute("data-copied");
    button.removeAttribute("data-failed");
    let message = ok ? t("copied") : t("copy_failed");
    if (message === lastCopyAnnouncement) message += "\u00A0";
    lastCopyAnnouncement = message;

    if (tip) tip.textContent = "";
    void button.offsetWidth;
    button.setAttribute(ok ? "data-copied" : "data-failed", "");
    if (tip) {
      requestAnimationFrame(() => {
        tip.textContent = message;
      });
    }
    copyTimers.set(
      button,
      setTimeout(() => {
        button.removeAttribute("data-copied");
        button.removeAttribute("data-failed");
        if (tip) tip.textContent = "";
      }, 2200)
    );
  }

  async function performCopy(button, target) {
    const text = target.matches("input, textarea") ? target.value : target.innerText.trim();
    if (!text) return;
    let copiedOk = false;
    try {
      await navigator.clipboard.writeText(text);
      copiedOk = true;
    } catch {
      copiedOk = Boolean(legacyCopy(text));
    }
    reportCopy(button, copiedOk);
    if (copiedOk && target.id === "share-url-input") {
      trackEvent("share_copy", lastCreatedStar?.slug || null);
    }
  }

  if ("CommandEvent" in window) {
    document.addEventListener(
      "command",
      (event) => {
        if (event.command && event.command.startsWith("--copy")) {
          performCopy(event.source, event.target);
        }
      },
      true
    );
  } else {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command^="--copy"]');
      if (!button) return;
      const target = document.getElementById(button.getAttribute("commandfor"));
      if (target) performCopy(button, target);
    });
  }

  // --- Post-Midnight (00:00 -> Jan 1, 2027) Smooth Adaptation ---
  function isPastMidnight2027() {
    const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
    return Date.now() >= target;
  }

  function applyPhaseCopy() {
    const past00 = isPastMidnight2027();
    const deliveryGroup = document.getElementById("delivery-field-group");
    const instantRadio = document.getElementById("unlock-mode-instant");

    if (deliveryGroup) {
      deliveryGroup.hidden = past00;
      if (past00 && instantRadio) {
        instantRadio.checked = true;
      }
    }

    const brandSpan = document.querySelector('#home-brand-link [data-i18n="brand_name"]');
    if (brandSpan) brandSpan.textContent = t(past00 ? "brand_name_2027" : "brand_name");

    const eyebrowEl = document.getElementById("hero-eyebrow-text");
    if (eyebrowEl) eyebrowEl.textContent = t(past00 ? "hero_eyebrow_2027" : "hero_eyebrow");

    const heroTitleEl = document.getElementById("hero-title-text");
    if (heroTitleEl) heroTitleEl.textContent = t(past00 ? "hero_title_2027" : "hero_title");

    const heroSubEl = document.getElementById("hero-sub-text");
    if (heroSubEl) heroSubEl.textContent = t(past00 ? "hero_sub_2027" : "hero_sub");

    const composeTitleEl = document.getElementById("compose-title");
    if (composeTitleEl) composeTitleEl.textContent = t(past00 ? "compose_title_2027" : "compose_title");
  }

  // --- Localization ---
  function applyTranslations() {
    document.documentElement.lang = lang;
    langBtn.textContent = lang.toUpperCase();
    for (const el of document.querySelectorAll("[data-i18n]")) {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    }
    if (exploreSearchInput) {
      exploreSearchInput.placeholder = t("explore_search_placeholder");
    }
    applyPhaseCopy();
    soundLabel.textContent = window.nightAudio?.enabled ? t("sound_on") : t("sound_off");
    if (currentStar) {
      populateUnveilAndCard(currentStar);
    }
  }

  langBtn.addEventListener("click", () => {
    lang = lang === "es" ? "en" : "es";
    applyTranslations();
    if (exploreDialog?.open) {
      renderExploreResults(lastExploreResults);
    }
  });

  // --- Sound Toggle ---
  soundBtn.addEventListener("click", () => {
    const next = !(window.nightAudio?.enabled ?? true);
    window.nightAudio?.setEnabled(next);
    soundBtn.setAttribute("aria-pressed", String(next));
    soundIcon.textContent = next ? "🔔" : "🔕";
    soundLabel.textContent = next ? t("sound_on") : t("sound_off");
    if (next) window.nightAudio?.playSpark(0.5, 0.35, false);
  });

  // --- Countdown to 2027-01-01T00:00:00 (Visitor Local Time) ---
  function formatRemaining(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function updateCountdown() {
    const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
    const diff = target - Date.now();
    const lockBox = document.getElementById("midnight-lock-box");
    const lockText = document.getElementById("midnight-lock-text");
    const openBtn = document.getElementById("unveil-open-btn");

    if (diff <= 0) {
      countdownTextEl.textContent = t("happy_2027");
      skyEngine.setWatermarkClock("2027", t("watermark_2027_label"), ambientActive);
      if (!postMidnightAdapted) {
        postMidnightAdapted = true;
        applyPhaseCopy();
      }
      if (!midnightCelebrated) {
        midnightCelebrated = true;
        if (diff > -15000 && !bellsRunning) {
          skyEngine.showSkyBanner("2027", 5500);
          skyEngine.launchGrandShow("gold", 8);
        }
      }
      if (currentStar && currentStar.unlock_midnight && lockBox && !lockBox.hidden) {
        lockBox.hidden = true;
        openBtn.disabled = false;
      }
      return;
    }

    const clock = formatRemaining(diff);
    countdownTextEl.textContent = lang === "en" ? `2027 in ${clock}` : `2027 en ${clock}`;
    skyEngine.setWatermarkClock(
      clock,
      t("watermark_label"),
      ambientActive || homeHero.classList.contains("quiet")
    );

    if (currentStar && currentStar.unlock_midnight && !unveilBox.hidden) {
      lockBox.hidden = false;
      lockText.textContent =
        lang === "en"
          ? `Midnight capsule: unlocks at 00:00 (${clock})`
          : `Cápsula de medianoche: se desbloquea a las 00:00 (${clock})`;
    }
  }
  setInterval(updateCountdown, 500);

  // --- Unveiling Ceremony & Dedication Card ---
  function populateUnveilAndCard(star) {
    const numStr = String(star.number || 1).padStart(4, "0");
    const past00 = isPastMidnight2027();
    document.getElementById("unveil-badge").textContent =
      lang === "en"
        ? `STAR #${numStr} · ${past00 ? "NEW YEAR 2027" : "NEW YEAR'S EVE 2026"}`
        : `ESTRELLA #${numStr} · ${past00 ? "AÑO NUEVO 2027" : "NOCHEVIEJA 2026"}`;
    document.getElementById("unveil-title").textContent =
      lang === "en"
        ? `${star.sender} lit a star for ${star.recipient}`
        : `${star.sender} ha encendido una estrella para ${star.recipient}`;
    document.getElementById("unveil-sub").textContent =
      lang === "en"
        ? past00
          ? "Welcome to 2027! Open the personal dedication and 2027 augury saved under your name."
          : "On the last night of 2026, a personal dedication and a 2027 augury were saved under your name."
        : past00
          ? "¡Feliz 2027! Abre la dedicatoria personal y el augurio de Año Nuevo que guardaron con tu nombre."
          : "En la última noche de 2026 han guardado una dedicatoria y un augurio de 2027 con tu nombre.";

    document.getElementById("card-star-badge").textContent =
      lang === "en" ? `✦ STAR #${numStr}` : `✦ ESTRELLA #${numStr}`;
    document.getElementById("card-recipient").textContent =
      lang === "en" ? `For ${star.recipient}` : `Para ${star.recipient}`;
    document.getElementById("card-message").textContent = star.message;
    document.getElementById("card-sender").textContent =
      lang === "en" ? `— With love, ${star.sender}` : `— Con cariño, ${star.sender}`;
    document.getElementById("card-augury").textContent = star.augury;

    document.getElementById("card-spark-count").textContent = String(star.sparks ?? 1);
    document.getElementById("card-cheer-count").textContent = String(star.cheers ?? 0);
    document.getElementById("card-hug-count").textContent = String(star.hugs ?? 0);

    const replyLabel = document.getElementById("card-reply-sender-label");
    if (replyLabel) {
      replyLabel.textContent =
        lang === "en"
          ? `Reply to ${star.sender} with a star`
          : `Responder a ${star.sender} con una estrella`;
    }
  }

  function enterUnveilMode(star) {
    currentStar = star;
    lastCreatedStar = star;
    populateUnveilAndCard(star);
    homeHero.hidden = true;
    dedicationCard.hidden = true;
    unveilBox.hidden = false;
    dockReopenBtn.hidden = true;
    starPeek.hidden = true;
    syncCanvasStars(star.slug);
    updateCountdown();
  }

  function revealDedicationCard(star) {
    unveilBox.hidden = true;
    homeHero.hidden = true;
    dedicationCard.hidden = false;
    dockReopenBtn.hidden = true;
    window.nightAudio?.playUnveilChord();
    skyEngine.launchGrandShow(star.palette || "gold", 5);
    trackEvent("star_unveil", star.slug);
  }

  document.getElementById("unveil-open-btn").addEventListener("click", () => {
    if (!currentStar) return;
    if (currentStar.unlock_midnight && !isPastMidnight2027()) {
      skyEngine.burst(window.innerWidth * 0.5, window.innerHeight * 0.36, currentStar.palette, 1.1, "ring");
      window.nightAudio?.playSpark(0.5, 0.35, true);
      showWhisper(
        lang === "en"
          ? "✦ Almost time! This capsule opens right as the clock strikes 00:00."
          : "✦ ¡Falta muy poco! Esta cápsula se abrirá en cuanto el reloj marque las 00:00.",
        4500
      );
      return;
    }
    revealDedicationCard(currentStar);
  });

  document.getElementById("augury-reroll-btn").addEventListener("click", () => {
    const pool = BOOT.auguries?.[lang] || BOOT.auguries?.es || [];
    if (!pool.length) return;
    auguryCursor++;
    const nextAugury = pool[(auguryCursor + (currentStar?.number || 0)) % pool.length];
    document.getElementById("card-augury").textContent = nextAugury;
    if (currentStar) currentStar.augury = nextAugury;
    skyEngine.burst(window.innerWidth * 0.5, window.innerHeight * 0.3, currentStar?.palette || "gold", 0.75, "peony");
    window.nightAudio?.playSpark(0.5, 0.3, false);
  });

  document.getElementById("card-story-btn").addEventListener("click", () => {
    if (currentStar) {
      trackEvent("story_download", currentStar.slug);
      skyEngine.exportStoryCard(currentStar, lang);
    }
  });

  document.getElementById("card-share-again-btn").addEventListener("click", () => {
    if (currentStar) openShareModal(currentStar);
  });

  document.getElementById("card-explore-sky-btn").addEventListener("click", () => {
    dedicationCard.hidden = true;
    dockReopenBtn.hidden = false;
    if (currentStar) {
      syncCanvasStars(currentStar.slug);
      skyEngine.highlightStar(currentStar);
    }
  });

  dockReopenBtn.addEventListener("click", () => {
    if (!currentStar) return;
    starPeek.hidden = true;
    dedicationCard.hidden = false;
    dockReopenBtn.hidden = true;
  });

  // --- 3 One-Tap Reactions (✦ Spark · 🥂 Cheer · ❤️ Hug) with Optimistic UI ---
  function syncStarReactionCounts(slug, counts) {
    const target = skyData.stars.find((s) => s.slug === slug);
    if (target) {
      if (counts.sparks !== undefined) target.sparks = counts.sparks;
      if (counts.cheers !== undefined) target.cheers = counts.cheers;
      if (counts.hugs !== undefined) target.hugs = counts.hugs;
    }
    if (currentStar && currentStar.slug === slug) {
      if (counts.sparks !== undefined) currentStar.sparks = counts.sparks;
      if (counts.cheers !== undefined) currentStar.cheers = counts.cheers;
      if (counts.hugs !== undefined) currentStar.hugs = counts.hugs;
      document.getElementById("card-spark-count").textContent = String(currentStar.sparks ?? 1);
      document.getElementById("card-cheer-count").textContent = String(currentStar.cheers ?? 0);
      document.getElementById("card-hug-count").textContent = String(currentStar.hugs ?? 0);
    }
    if (activePeekStar && activePeekStar.slug === slug) {
      if (counts.sparks !== undefined) activePeekStar.sparks = counts.sparks;
      if (counts.cheers !== undefined) activePeekStar.cheers = counts.cheers;
      if (counts.hugs !== undefined) activePeekStar.hugs = counts.hugs;
      peekSparkCount.textContent = String(activePeekStar.sparks ?? 1);
      peekCheerCount.textContent = String(activePeekStar.cheers ?? 0);
      peekHugCount.textContent = String(activePeekStar.hugs ?? 0);
    }
  }

  function triggerReactionVisuals(star, kind, xPx, yPx) {
    if (kind === "cheer") {
      skyEngine.burst(xPx, yPx, "gold", 1.05, "ring");
      window.nightAudio?.playCheer();
    } else if (kind === "hug") {
      skyEngine.burst(xPx, yPx, "rose", 1.05, "peony");
      window.nightAudio?.playHug();
    } else {
      skyEngine.burst(xPx, yPx, star?.palette || "gold", 1.05, "willow");
      window.nightAudio?.playSpark(xPx / Math.max(1, window.innerWidth), yPx / Math.max(1, window.innerHeight), true);
    }
  }

  async function sendReaction(star, kind = "spark", xPx = null, yPx = null) {
    if (!star || !star.slug) return;
    const rx = xPx ?? star.sky_x * window.innerWidth;
    const ry = yPx ?? star.sky_y * window.innerHeight;
    triggerReactionVisuals(star, kind, rx, ry);

    // Optimistic instant +1
    const fieldMap = { spark: "sparks", cheer: "cheers", hug: "hugs" };
    const field = fieldMap[kind] || "sparks";
    const optimistic = { [field]: (star[field] || 0) + 1 };
    syncStarReactionCounts(star.slug, optimistic);

    try {
      const res = await fetch(`/api/stars/${encodeURIComponent(star.slug)}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind })
      });
      if (!res.ok) return;
      const data = await res.json();
      syncStarReactionCounts(star.slug, data);
    } catch (_) {}
  }

  for (const [btnId, kind] of [
    ["card-spark-btn", "spark"],
    ["card-cheer-btn", "cheer"],
    ["card-hug-btn", "hug"]
  ]) {
    document.getElementById(btnId)?.addEventListener("click", () => {
      if (!currentStar) return;
      sendReaction(currentStar, kind, window.innerWidth * 0.5, window.innerHeight * 0.25);
    });
  }

  // --- Community Star Peek ---
  function openStarPeek(star) {
    if (!dedicationCard.hidden || !unveilBox.hidden) return;
    activePeekStar = star;
    homeHero.classList.add("quiet");
    const numStr = String(star.number || 1).padStart(4, "0");
    peekTitle.textContent = lang === "en" ? `For ${star.recipient}` : `Para ${star.recipient}`;
    peekMsg.textContent = `«${star.preview || (star.message || "").slice(0, 140)}»`;
    peekSender.textContent = `— ${star.sender} · #${numStr}`;
    peekSparkCount.textContent = String(star.sparks ?? 1);
    peekCheerCount.textContent = String(star.cheers ?? 0);
    peekHugCount.textContent = String(star.hugs ?? 0);
    peekOpenLink.href = `/d/${encodeURIComponent(star.slug)}`;
    starPeek.hidden = false;
  }

  document.getElementById("peek-close-btn").addEventListener("click", () => {
    starPeek.hidden = true;
  });

  peekSparkBtn?.addEventListener("click", () => {
    if (activePeekStar) sendReaction(activePeekStar, "spark");
  });
  peekCheerBtn?.addEventListener("click", () => {
    if (activePeekStar) sendReaction(activePeekStar, "cheer");
  });
  peekHugBtn?.addEventListener("click", () => {
    if (activePeekStar) sendReaction(activePeekStar, "hug");
  });

  // --- Reciprocity & Multi-Send Compose Modal ---
  const inputRecipient = document.getElementById("input-recipient");
  const inputSender = document.getElementById("input-sender");
  const inputMessage = document.getElementById("input-message");
  const msgCharCount = document.getElementById("msg-char-count");
  const lineageHintEl = document.getElementById("compose-lineage-hint");

  // Restore saved sender name if available
  try {
    const savedSender = localStorage.getItem(SENDER_STORAGE_KEY);
    if (savedSender && inputSender && !inputSender.value) {
      inputSender.value = savedSender;
    }
  } catch (_) {}

  function openComposeModal({ replyToStar = null, parentStar = null } = {}) {
    applyPhaseCopy();
    document.getElementById("compose-error").textContent = "";

    try {
      const savedSender = localStorage.getItem(SENDER_STORAGE_KEY);
      if (savedSender && !inputSender.value.trim()) {
        inputSender.value = savedSender;
      }
    } catch (_) {}

    composeParentStar = replyToStar || parentStar || currentStar || activePeekStar || null;

    if (replyToStar) {
      inputRecipient.value = replyToStar.sender || "";
      if (lineageHintEl) {
        const numStr = String(replyToStar.number || 1).padStart(4, "0");
        lineageHintEl.textContent =
          lang === "en"
            ? `🌱 Your star will be connected by a golden constellation thread to ${replyToStar.sender}'s star (#${numStr}).`
            : `🌱 Tu estrella quedará unida por un hilo dorado en el cielo a la de ${replyToStar.sender} (#${numStr}).`;
        lineageHintEl.hidden = false;
      }
    } else {
      inputRecipient.value = "";
      if (lineageHintEl) {
        if (composeParentStar) {
          const numStr = String(composeParentStar.number || 1).padStart(4, "0");
          lineageHintEl.textContent =
            lang === "en"
              ? `🌱 Born from star #${numStr} — both stars will share a golden constellation thread.`
              : `🌱 Nacida desde la estrella #${numStr} — ambas quedarán unidas por un hilo dorado.`;
          lineageHintEl.hidden = false;
        } else {
          lineageHintEl.hidden = true;
        }
      }
    }

    if (!composeDialog.open) {
      composeDialog.showModal();
    }

    // Only auto-focus on desktop fine pointers so mobile keyboards don't cover inspiration chips
    if (isFinePointer()) {
      if (!inputRecipient.value.trim()) {
        inputRecipient.focus();
      } else if (!inputSender.value.trim()) {
        inputSender.focus();
      } else {
        inputMessage.focus();
      }
    }
  }

  document.getElementById("dock-compose-btn").addEventListener("click", () => {
    openComposeModal({ replyToStar: null, parentStar: currentStar || activePeekStar || null });
  });

  document.getElementById("card-reply-sender-btn").addEventListener("click", () => {
    openComposeModal({ replyToStar: currentStar });
  });

  document.getElementById("card-dedicate-other-btn").addEventListener("click", () => {
    openComposeModal({ replyToStar: null, parentStar: currentStar });
  });

  inputMessage.addEventListener("input", () => {
    msgCharCount.textContent = String(inputMessage.value.length);
  });

  document.getElementById("preset-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-preset]");
    if (!chip) return;
    const cat = chip.getAttribute("data-preset");
    const list = PRESETS[lang]?.[cat] || PRESETS.es[cat] || [];
    if (!list.length) return;
    const text = list[presetCounters[cat] % list.length];
    presetCounters[cat]++;
    inputMessage.value = text;
    msgCharCount.textContent = String(text.length);
    if (isFinePointer()) inputMessage.focus();
  });

  document.getElementById("compose-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("compose-error");
    const submitBtn = document.getElementById("compose-submit-btn");
    const submitLabel = document.getElementById("compose-submit-label");
    errEl.textContent = "";

    const recipient = inputRecipient.value.trim();
    const sender = inputSender.value.trim();
    const message = inputMessage.value.trim();
    const palette = document.querySelector('input[name="palette"]:checked')?.value || "gold";
    const unlockMode = isPastMidnight2027()
      ? "instant"
      : document.querySelector('input[name="unlock_mode"]:checked')?.value || "instant";
    const isPublic = document.getElementById("input-is-public").checked;

    if (!recipient || !sender || message.length < 3) {
      errEl.textContent =
        lang === "en"
          ? "Please fill in recipient, your name, and a short message."
          : "Completa destinatario, tu nombre y una dedicatoria.";
      return;
    }

    submitBtn.disabled = true;
    submitLabel.textContent = t("btn_creating");

    try {
      const parentSlug =
        composeParentStar?.slug || currentStar?.slug || activePeekStar?.slug || null;
      const res = await fetch("/api/stars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient,
          sender,
          message,
          palette,
          lang,
          unlock_midnight: unlockMode === "midnight",
          is_public: isPublic,
          parent_slug: parentSlug
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Error al crear la estrella");
      }

      const created = data.star;
      lastCreatedStar = created;
      knownSlugs.add(created.slug);

      // Remember sender for rapid multi-star sends & clean recipient/message for next star
      try {
        localStorage.setItem(SENDER_STORAGE_KEY, sender);
      } catch (_) {}
      inputRecipient.value = "";
      inputMessage.value = "";
      msgCharCount.textContent = "0";

      // Update live sky immediately
      skyData.total_stars = (skyData.total_stars || 0) + 1;
      liveStarsCountEl.textContent = String(skyData.total_stars);
      if (created.is_public) {
        skyData.stars.unshift(starToPreviewShape(created));
      }
      syncCanvasStars(created.slug);
      skyEngine.launchShootingStarTo(created);
      window.nightAudio?.playUnveilChord();

      await closeTopLayer(composeDialog);
      openShareModal(created, data.share_url);
    } catch (err) {
      errEl.textContent = err.message || "Error inesperado.";
    } finally {
      submitBtn.disabled = false;
      submitLabel.textContent = t("btn_create_star");
    }
  });

  // --- Share Modal ---
  function openShareModal(star, explicitUrl = null) {
    lastCreatedStar = star;
    const base = (BOOT.baseUrl || window.location.origin).replace(/\/$/, "");
    const url = explicitUrl || `${base}/d/${star.slug}`;
    const numStr = String(star.number || 1).padStart(4, "0");

    document.getElementById("share-url-input").value = url;
    document.getElementById("share-lead").textContent =
      lang === "en"
        ? `Star #${numStr} for ${star.recipient} is lit! Send them this link—WhatsApp and Telegram will display a custom constellation preview card with their name.`
        : `¡La Estrella #${numStr} para ${star.recipient} ya brilla! Envíale este enlace: en WhatsApp y Telegram verá una tarjeta nocturna con su nombre y su constelación.`;

    const shareMsg =
      lang === "en"
        ? `✦ I lit Star #${numStr} for you (${star.recipient}) in the shared sky of New Year's Eve 2026, with a wish and your 2027 augury:\n${url}`
        : `✦ He encendido la Estrella #${numStr} para ti (${star.recipient}) en el cielo de Nochevieja 2026, con una dedicatoria y tu augurio para 2027:\n${url}`;

    document.getElementById("share-wa-link").href = `https://wa.me/?text=${encodeURIComponent(shareMsg)}`;
    document.getElementById("share-tg-link").href = `https://t.me/share/url?url=${encodeURIComponent(
      url
    )}&text=${encodeURIComponent(
      lang === "en"
        ? `✦ I lit a star for ${star.recipient} · New Year's Eve 2026`
        : `✦ He encendido una estrella para ${star.recipient} · Nochevieja 2026`
    )}`;

    const nativeBtn = document.getElementById("share-native-btn");
    if (navigator.share) {
      nativeBtn.hidden = false;
      nativeBtn.onclick = async () => {
        try {
          await navigator.share({
            title: lang === "en" ? `✦ A star for ${star.recipient}` : `✦ Una estrella para ${star.recipient}`,
            text: shareMsg,
            url
          });
          trackEvent("share_copy", star.slug);
        } catch (_) {}
      };
    } else {
      nativeBtn.hidden = true;
    }

    if (!shareDialog.open) {
      shareDialog.showModal();
    }
  }

  document.getElementById("share-wa-link").addEventListener("click", () => {
    trackEvent("share_wa", lastCreatedStar?.slug || null);
  });

  document.getElementById("share-tg-link").addEventListener("click", () => {
    trackEvent("share_tg", lastCreatedStar?.slug || null);
  });

  document.getElementById("share-story-btn").addEventListener("click", () => {
    if (lastCreatedStar) {
      trackEvent("story_download", lastCreatedStar.slug);
      skyEngine.exportStoryCard(lastCreatedStar, lang);
    }
  });

  document.getElementById("share-preview-btn").addEventListener("click", async () => {
    if (!lastCreatedStar) return;
    await closeTopLayer(shareDialog);
    window.history.pushState({ starSlug: lastCreatedStar.slug }, "", `/d/${lastCreatedStar.slug}`);
    enterUnveilMode(lastCreatedStar);
  });

  window.addEventListener("popstate", () => {
    if (window.location.pathname === "/") {
      currentStar = null;
      unveilBox.hidden = true;
      dedicationCard.hidden = true;
      dockReopenBtn.hidden = true;
      homeHero.hidden = false;
      homeHero.classList.remove("quiet");
      syncCanvasStars(null);
    }
  });

  // --- Star Explorer & Search Modal (#explore-dialog) ---
  let exploreDebounce = null;
  let lastExploreResults = skyData.stars || [];

  function renderExploreResults(stars) {
    lastExploreResults = Array.isArray(stars) ? stars : [];
    if (!exploreResultsEl) return;
    if (!lastExploreResults.length) {
      exploreResultsEl.innerHTML = `<div class="explore-empty">${escapeHtml(t("explore_empty"))}</div>`;
      return;
    }

    exploreResultsEl.innerHTML = lastExploreResults
      .map((s) => {
        const num = String(s.number || 1).padStart(4, "0");
        const preview = s.preview || (s.message || "").slice(0, 120);
        const reactions = `✦ ${s.sparks ?? 1}${s.cheers ? ` · 🥂 ${s.cheers}` : ""}${s.hugs ? ` · ❤️ ${s.hugs}` : ""}`;
        return `
          <div class="explore-item" data-slug="${escapeHtml(s.slug)}">
            <div class="explore-item-main">
              <div class="explore-item-top">
                <span class="explore-num">#${num}</span>
                <strong class="explore-names">${escapeHtml(
                  lang === "en" ? `For ${s.recipient}` : `Para ${s.recipient}`
                )}</strong>
                <span class="explore-sender">— ${escapeHtml(s.sender)}</span>
              </div>
              <p class="explore-preview">«${escapeHtml(preview)}»</p>
              <span class="explore-meta">${reactions}</span>
            </div>
            <div class="explore-item-actions">
              <button type="button" class="btn-ghost btn-explore-mini" data-locate-slug="${escapeHtml(s.slug)}">
                ${escapeHtml(t("explore_locate"))}
              </button>
              <a href="/d/${encodeURIComponent(s.slug)}" class="btn-gold btn-explore-mini">
                ${escapeHtml(t("explore_open"))}
              </a>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function runStarSearch(query) {
    const q = (query || "").trim();
    if (!q) {
      renderExploreResults(skyData.stars || []);
      return;
    }
    // Instant local match while backend searches all stars in SQLite
    const low = q.toLowerCase().replace(/^#0*/, "");
    const localMatches = (skyData.stars || []).filter(
      (s) =>
        s.recipient.toLowerCase().includes(low) ||
        s.sender.toLowerCase().includes(low) ||
        s.slug.toLowerCase().includes(low) ||
        String(s.number) === low
    );
    if (localMatches.length) {
      renderExploreResults(localMatches);
    }

    try {
      const res = await fetch(`/api/stars/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (exploreSearchInput && exploreSearchInput.value.trim() === q) {
        renderExploreResults(data.stars || []);
      }
    } catch (_) {}
  }

  document.getElementById("explore-stars-btn")?.addEventListener("click", () => {
    if (exploreSearchInput) exploreSearchInput.value = "";
    renderExploreResults(skyData.stars || []);
    if (isFinePointer()) {
      setTimeout(() => exploreSearchInput?.focus(), 60);
    }
  });

  exploreSearchInput?.addEventListener("input", () => {
    clearTimeout(exploreDebounce);
    const val = exploreSearchInput.value;
    exploreDebounce = setTimeout(() => runStarSearch(val), 180);
  });

  exploreResultsEl?.addEventListener("click", async (e) => {
    const locateBtn = e.target.closest("[data-locate-slug]");
    if (!locateBtn) return;
    const slug = locateBtn.getAttribute("data-locate-slug");
    const target =
      lastExploreResults.find((s) => s.slug === slug) ||
      (skyData.stars || []).find((s) => s.slug === slug);
    if (!target) return;

    await closeTopLayer(exploreDialog);

    // Ensure target star is in skyData.stars even if older than the 160 window
    if (!skyData.stars.some((s) => s.slug === target.slug)) {
      skyData.stars.unshift(target);
    }

    if (!dedicationCard.hidden) {
      dedicationCard.hidden = true;
      if (currentStar) dockReopenBtn.hidden = false;
    }
    if (!unveilBox.hidden) {
      unveilBox.hidden = true;
      if (currentStar) dockReopenBtn.hidden = false;
    }

    syncCanvasStars(target.slug);
    skyEngine.highlightStar(target);
    openStarPeek(target);
  });

  // --- Burn 2026 Baggage Ritual (100% Client-Side) ---
  const burnInput = document.getElementById("burn-input");
  document.getElementById("burn-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-burn]");
    if (!chip) return;
    burnInput.value = chip.textContent.trim();
    if (isFinePointer()) burnInput.focus();
  });

  document.getElementById("burn-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = burnInput.value.trim();
    if (!val) return;
    burnInput.value = "";
    await closeTopLayer(burnDialog);
    homeHero.classList.add("quiet");
    dedicationCard.hidden = true;
    if (currentStar) dockReopenBtn.hidden = false;
    starPeek.hidden = true;

    skyEngine.burnTextToEmbers(val);
    trackEvent("bonfire_burn");
    setTimeout(() => {
      showWhisper(t("burn_released"), 5500);
      announceSR(t("burn_released"));
    }, 1550);
  });

  // --- Las 12 Campanadas Interactive Ritual ---
  const bellsBanner = document.getElementById("bells-banner");
  const bellsStatusText = document.getElementById("bells-status-text");

  function stopCampanadas() {
    bellsTimers.forEach((id) => clearTimeout(id));
    bellsTimers = [];
    bellsRunning = false;
    bellsBanner.hidden = true;
  }

  function scheduleBellStep(ms, fn) {
    bellsTimers.push(setTimeout(fn, ms));
  }

  function startCampanadas() {
    if (bellsRunning) {
      stopCampanadas();
      return;
    }
    stopCampanadas();
    bellsRunning = true;
    trackEvent("bells_play");
    homeHero.classList.add("quiet");
    starPeek.hidden = true;
    bellsBanner.hidden = false;

    // 1. Carillón (0.0s .. 2.2s)
    bellsStatusText.textContent =
      lang === "en"
        ? "🔔 Carillon descending… Get your 12 grapes ready!"
        : "🔔 Baja el carillón… ¡Prepara las 12 uvas! (Aún no comas)";
    for (let i = 0; i < 10; i++) {
      scheduleBellStep(i * 180, () => window.nightAudio?.playCarillonTick(i));
    }

    // 2. Los 4 Cuartos (2.5s .. 6.5s)
    for (let q = 1; q <= 4; q++) {
      const base = 2500 + (q - 1) * 1150;
      scheduleBellStep(base, () => {
        bellsStatusText.textContent =
          lang === "en"
            ? `🔔 Quarter ${q} of 4 (Wait for the deep bells!)`
            : `🔔 Cuartos (${q}/4) — ¡Todavía no son las campanadas!`;
        window.nightAudio?.playCuartoStrike(true);
        skyEngine.burst(window.innerWidth * (0.2 + q * 0.15), window.innerHeight * 0.32, "gold", 0.55, "ring");
      });
      scheduleBellStep(base + 380, () => {
        window.nightAudio?.playCuartoStrike(false);
      });
    }

    // 3. Las 12 Campanadas (2850ms banner avoids watermark flicker between strikes)
    const firstBellMs = 7800;
    for (let b = 1; b <= 12; b++) {
      scheduleBellStep(firstBellMs + (b - 1) * 2800, () => {
        bellsStatusText.textContent =
          lang === "en" ? `🍇 Bell ${b} of 12!` : `🍇 ¡Campanada ${b} de 12!`;
        window.nightAudio?.playCampanada(b);
        skyEngine.showSkyBanner(String(b), 2850);
        const rx = window.innerWidth * (0.18 + ((b * 0.618) % 0.64));
        const ry = window.innerHeight * (0.18 + ((b * 0.37) % 0.3));
        skyEngine.burst(rx, ry, b % 2 === 0 ? "gold" : "rose", 1.15, b % 3 === 0 ? "willow" : "peony");
      });
    }

    // 4. Grand Finale 2027!
    const finaleMs = firstBellMs + 12 * 2800 - 400;
    scheduleBellStep(finaleMs, () => {
      bellsStatusText.textContent = lang === "en" ? "🥂 HAPPY 2027!" : "🥂 ¡FELIZ AÑO NUEVO 2027!";
      skyEngine.showSkyBanner("2027", 6200);
      skyEngine.launchGrandShow("gold", 9);
      announceSR(t("happy_2027"));
    });

    scheduleBellStep(finaleMs + 7500, () => {
      stopCampanadas();
    });
  }

  document.getElementById("dock-bells-btn").addEventListener("click", startCampanadas);
  document.getElementById("bells-stop-btn").addEventListener("click", stopCampanadas);

  // --- Live Sky Background Refresh + Shooting Stars for Newly Arrived Stars ---
  async function refreshSky() {
    try {
      const res = await fetch("/api/sky");
      if (!res.ok) return;
      const snap = await res.json();
      const incoming = Array.isArray(snap.stars) ? snap.stars : [];
      const brandNew = [];
      for (const s of incoming) {
        if (s.slug && !knownSlugs.has(s.slug)) {
          knownSlugs.add(s.slug);
          brandNew.push(s);
        }
      }

      skyData = snap;
      liveStarsCountEl.textContent = String(snap.total_stars);
      syncCanvasStars();

      // Launch live shooting stars for newly created community stars (up to 3 staggered per cycle)
      brandNew.slice(0, 3).forEach((s, idx) => {
        setTimeout(() => {
          skyEngine.launchShootingStarTo(s);
          if (idx === 0 && dedicationCard.hidden && unveilBox.hidden) {
            showWhisper(
              lang === "en"
                ? `✦ A new star was just lit for ${s.recipient}`
                : `✦ Acaban de encender una nueva estrella para ${s.recipient}`,
              4800
            );
          }
        }, idx * 460);
      });
    } catch (_) {}
  }
  setInterval(refreshSky, 22000);

  // --- Ambient Salon Mode & Mobile Landscape Hint ---
  const ambientBtn = document.getElementById("ambient-btn");
  const landscapeHint = document.getElementById("landscape-hint");
  const landscapeDismissBtn = document.getElementById("landscape-dismiss-btn");

  if (landscapeDismissBtn && landscapeHint) {
    landscapeDismissBtn.addEventListener("click", () => {
      landscapeHint.hidden = true;
    });
  }

  if (ambientBtn) {
    ambientBtn.addEventListener("click", async () => {
      ambientActive = !ambientActive;
      ambientBtn.setAttribute("aria-pressed", String(ambientActive));
      skyEngine.setAmbientBreeze(ambientActive);
      if (ambientActive) {
        trackEvent("ambient_mode");
        homeHero.classList.add("quiet");
        starPeek.hidden = true;
        if (!dedicationCard.hidden) {
          dedicationCard.hidden = true;
          if (currentStar) dockReopenBtn.hidden = false;
        }
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          try {
            await document.documentElement.requestFullscreen();
          } catch (_) {}
        }
      } else {
        if (!currentStar) homeHero.classList.remove("quiet");
        if (document.fullscreenElement && document.exitFullscreen) {
          try {
            await document.exitFullscreen();
          } catch (_) {}
        }
      }
      updateCountdown();
    });
  }

  // --- Boot State ---
  applyTranslations();
  updateCountdown();

  if (currentStar) {
    enterUnveilMode(currentStar);
    setTimeout(() => {
      skyEngine.burst(window.innerWidth * 0.5, window.innerHeight * 0.34, currentStar.palette, 0.9, "willow");
    }, 320);
  } else {
    setTimeout(() => {
      skyEngine.burst(window.innerWidth * 0.5, window.innerHeight * 0.32, "gold", 0.9, "willow");
    }, 380);
  }
})();
