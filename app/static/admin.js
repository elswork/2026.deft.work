(() => {
  const isAuthed = document.body.dataset.authenticated === "true";

  // --- Sign-in Form Handling ---
  const loginForm = document.getElementById("login-form");
  const togglePwBtn = document.getElementById("toggle-pw-btn");
  const pwInput = document.getElementById("current-password");

  if (togglePwBtn && pwInput) {
    togglePwBtn.addEventListener("click", () => {
      const showing = pwInput.type === "text";
      pwInput.type = showing ? "password" : "text";
      togglePwBtn.setAttribute("aria-pressed", String(!showing));
      togglePwBtn.textContent = showing ? "Mostrar" : "Ocultar";
      pwInput.focus();
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("login-error");
      const btn = document.getElementById("login-submit-btn");
      errEl.textContent = "";
      btn.disabled = true;
      btn.textContent = "Verificando…";
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: pwInput.value })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.detail || "Clave incorrecta.");
        }
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message || "Error al iniciar sesión.";
      } finally {
        btn.disabled = false;
        btn.textContent = "Entrar al panel";
      }
    });
  }

  if (!isAuthed) return;

  // --- Authenticated Dashboard State ---
  let latestOverview = null;
  let activeFilter = "all";
  let searchQuery = "";
  let autoRefresh = true;
  let refreshTimer = null;
  let pendingDeleteStar = null;
  let pendingEditStar = null;
  let toastTimer = null;

  const PALETTE_NAMES = {
    gold: "Oro Champán",
    rose: "Rosa Aurora",
    cyan: "Azul Egeo",
    violet: "Violeta Nébula",
    emerald: "Esmeralda"
  };

  const lastSyncText = document.getElementById("last-sync-text");
  const autoRefreshBtn = document.getElementById("auto-refresh-btn");
  const refreshNowBtn = document.getElementById("refresh-now-btn");
  const exportJsonBtn = document.getElementById("export-json-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const searchInput = document.getElementById("star-search-input");
  const filterPills = document.getElementById("star-filter-pills");
  const starsTbody = document.getElementById("stars-tbody");
  const tableCountBadge = document.getElementById("table-count-badge");
  const toastEl = document.getElementById("admin-toast");
  const deleteDialog = document.getElementById("confirm-delete-dialog");
  const editDialog = document.getElementById("edit-star-dialog");
  const editForm = document.getElementById("edit-star-form");
  const editRecipient = document.getElementById("edit-recipient");
  const editSender = document.getElementById("edit-sender");
  const editMessage = document.getElementById("edit-message");
  const editPalette = document.getElementById("edit-palette");
  const editIsPublic = document.getElementById("edit-is-public");
  const editUnlockMidnight = document.getElementById("edit-unlock-midnight");
  const editMsgCount = document.getElementById("edit-msg-count");
  const editErrorEl = document.getElementById("edit-star-error");

  function showToast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 4200);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function padNum(n) {
    return String(n || 0).padStart(4, "0");
  }

  // --- KPIs ---
  function renderKpis(k) {
    document.getElementById("kpi-organic-stars").textContent = String(k.organic_stars);
    document.getElementById("kpi-stars-breakdown").textContent =
      `${k.total_stars} totales (${k.seed_stars} semilla) · ${k.public_stars} públicas · ${k.private_stars} privadas · ${k.midnight_stars} a 00:00`;

    document.getElementById("kpi-total-views").textContent = String(k.total_views);
    document.getElementById("kpi-views-breakdown").textContent =
      `${k.unveils} ceremonias · ${k.home_views} portada · 🔍 ${k.sky_searches || 0} búsquedas`;

    document.getElementById("kpi-og-previews").textContent = String(k.og_previews);

    document.getElementById("kpi-k-factor").textContent = `K = ${Number(k.k_factor).toFixed(2)}`;
    document.getElementById("kpi-viral-breakdown").textContent =
      `${k.spawned_stars} estrellas hijas · Gen máx: ${k.max_generation}`;

    document.getElementById("kpi-shares").textContent = String(k.total_shares + k.story_downloads);
    document.getElementById("kpi-shares-breakdown").textContent =
      `WA: ${k.share_wa} · TG: ${k.share_tg} · Copias: ${k.share_copy} · Stories 9:16: ${k.story_downloads}`;

    const totalReacts = k.total_reactions ?? k.total_sparks;
    document.getElementById("kpi-rituals").textContent = String(k.bonfires + k.bells_played + totalReacts);
    document.getElementById("kpi-rituals-breakdown").textContent =
      `✦ ${k.total_sparks} · 🥂 ${k.total_cheers || 0} · ❤️ ${k.total_hugs || 0} · 🔥 ${k.bonfires} hogueras · 🔔 ${k.bells_played} uvas`;
  }

  // --- Hourly Activity Chart ---
  function renderHourlyChart(timeline) {
    const container = document.getElementById("hourly-chart");
    if (!timeline || !timeline.length) {
      container.innerHTML = `<div class="empty-state">Sin actividad registrada todavía.</div>`;
      return;
    }

    const totals = timeline.map(
      (h) => h.star_create + h.star_view + h.og_preview + h.home_view
    );
    const maxVal = Math.max(4, ...totals);

    container.innerHTML = timeline
      .map((h) => {
        const sum = h.star_create + h.star_view + h.og_preview + h.home_view;
        const pct = (v) => Math.max(v > 0 ? 5 : 0, Math.round((v / maxVal) * 100));
        const tip = `${h.day} ${h.label}\n✦ Nuevas estrellas: ${h.star_create}\n👁 Aperturas /d/: ${h.star_view} (desveladas: ${h.star_unveil})\n💬 Radar chats OG: ${h.og_preview}\n🌌 Portada: ${h.home_view}`;
        return `
          <div class="hour-col" title="${escapeHtml(tip)}">
            <span class="hour-total">${sum > 0 ? sum : ""}</span>
            <div class="hour-bars">
              <div class="seg-gold" style="height:${pct(h.star_create)}%"></div>
              <div class="seg-cyan" style="height:${pct(h.star_view)}%"></div>
              <div class="seg-emerald" style="height:${pct(h.og_preview)}%"></div>
              <div class="seg-violet" style="height:${pct(h.home_view)}%"></div>
            </div>
            <span class="hour-label">${escapeHtml(h.label.slice(0, 2))}h</span>
          </div>
        `;
      })
      .join("");
  }

  // --- Funnel & Dimensions ---
  function renderFunnelAndDimensions(k, dims) {
    const reach = Math.max(1, k.home_views + k.total_views + k.og_previews);
    const steps = [
      { label: "Impacto total (Portada + Enlaces + Previews en chats)", val: k.home_views + k.total_views + k.og_previews },
      { label: "Dedicatorias abiertas por destinatarios", val: k.total_views },
      { label: "Clics en compartir / Postales Stories 9:16", val: k.total_shares + k.story_downloads },
      { label: "Estrellas encendidas por usuarios", val: k.organic_stars },
      { label: "Estrellas virales hijas (encadenadas desde otra estrella)", val: k.spawned_stars }
    ];

    document.getElementById("funnel-list").innerHTML = steps
      .map((s) => {
        const w = Math.min(100, Math.max(s.val > 0 ? 4 : 0, Math.round((s.val / reach) * 100)));
        return `
          <div class="funnel-step">
            <div class="funnel-row">
              <span>${escapeHtml(s.label)}</span>
              <strong>${s.val}</strong>
            </div>
            <div class="funnel-track">
              <div class="funnel-fill" style="width:${w}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    const renderPills = (elId, items, formatter = (x) => x) => {
      const el = document.getElementById(elId);
      if (!items || !items.length) {
        el.innerHTML = `<span class="stat-pill">Sin datos aún</span>`;
        return;
      }
      el.innerHTML = items
        .slice(0, 6)
        .map((it) => `<span class="stat-pill">${escapeHtml(formatter(it.key))} <strong>${it.count}</strong></span>`)
        .join("");
    };

    renderPills("dim-device", dims.device);
    renderPills("dim-lang", dims.lang, (k) => k.toUpperCase());
    renderPills("dim-palette", dims.palette, (k) => PALETTE_NAMES[k] || k);
    renderPills("dim-referrer", dims.referrer);
  }

  // --- WhatsApp / Telegram Bot Radar ---
  function renderBotRadar(radar) {
    const pillsEl = document.getElementById("bot-platforms-pills");
    const feedEl = document.getElementById("bot-recent-feed");

    if (!radar.platforms || !radar.platforms.length) {
      pillsEl.innerHTML = `<span class="stat-pill">💬 WhatsApp <strong>0</strong></span><span class="stat-pill">✈️ Telegram <strong>0</strong></span>`;
    } else {
      pillsEl.innerHTML = radar.platforms
        .map((p) => `<span class="stat-pill">${escapeHtml(p.platform)} <strong>${p.count}</strong></span>`)
        .join("");
    }

    document.getElementById("kpi-og-breakdown").textContent =
      radar.platforms && radar.platforms.length
        ? radar.platforms.map((p) => `${p.platform}: ${p.count}`).slice(0, 3).join(" · ")
        : "Detecta al instante enlaces pegados en WhatsApp y Telegram";

    if (!radar.recent || !radar.recent.length) {
      feedEl.innerHTML = `<div class="empty-state">En cuanto alguien pegue un enlace <code>2026.deft.work/d/…</code> en WhatsApp o Telegram, aparecerá aquí al segundo.</div>`;
      return;
    }

    feedEl.innerHTML = radar.recent
      .map((item) => {
        const href = item.slug === "home" ? "/" : `/d/${encodeURIComponent(item.slug)}`;
        return `
          <div class="feed-item">
            <div class="feed-left">
              <span class="platform-tag" data-platform="${escapeHtml(item.platform)}">${escapeHtml(item.platform)}</span>
              <a href="${href}" target="_blank" rel="noopener" class="star-link">${escapeHtml(item.target_label)}</a>
            </div>
            <span class="slug-sub">${escapeHtml(item.time_label)}</span>
          </div>
        `;
      })
      .join("");
  }

  // --- Viral Genealogy Tree ---
  function renderTreeNode(node) {
    const childrenHtml =
      node.children && node.children.length
        ? `<div class="tree-children">${node.children.map(renderTreeNode).join("")}</div>`
        : "";
    return `
      <div class="tree-node">
        <a href="/d/${encodeURIComponent(node.slug)}" target="_blank" rel="noopener" class="star-link">#${padNum(node.number)}</a>
        <span><strong>${escapeHtml(node.sender)}</strong> → ${escapeHtml(node.recipient)}</span>
        <span class="badge ${node.is_seed ? "badge-seed" : "badge-user"}">Gen ${node.generation}</span>
        <span class="slug-sub" style="display:inline"> · 👁 ${node.views} · ✦ ${node.sparks}</span>
        ${childrenHtml}
      </div>
    `;
  }

  function renderViralTrees(trees) {
    const container = document.getElementById("viral-tree-container");
    if (!trees || !trees.length) {
      container.innerHTML = `<div class="empty-state">Todavía no hay estrellas hijas encadenadas. Cuando alguien reciba un <code>/d/…</code> y pulse «Dedicar una estrella», verás aquí el árbol completo de generaciones.</div>`;
      return;
    }
    container.innerHTML = trees
      .map(
        (root) => `
          <div class="tree-branch">
            ${renderTreeNode(root)}
          </div>
        `
      )
      .join("");
  }

  // --- Moderation & Directory Table ---
  function renderStarsTable() {
    if (!latestOverview) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = latestOverview.stars.filter((s) => {
      if (activeFilter === "organic" && s.is_seed) return false;
      if (activeFilter === "seed" && !s.is_seed) return false;
      if (activeFilter === "public" && !s.is_public) return false;
      if (activeFilter === "private" && s.is_public) return false;
      if (!q) return true;
      return (
        s.sender.toLowerCase().includes(q) ||
        s.recipient.toLowerCase().includes(q) ||
        s.message.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        String(s.number).includes(q)
      );
    });

    tableCountBadge.textContent = `${filtered.length} / ${latestOverview.stars.length}`;

    if (!filtered.length) {
      starsTbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No hay estrellas que coincidan con este filtro.</div></td></tr>`;
      return;
    }

    starsTbody.innerHTML = filtered
      .map((s) => {
        const num = padNum(s.number);
        const toggleLabel = s.is_public ? "Ocultar" : "Publicar";
        const lineage = s.parent_label
          ? `<span class="lineage-tag" title="Nacida desde ${escapeHtml(s.parent_label)}">↳ Gen ${s.generation} (${escapeHtml(s.parent_slug)})</span>`
          : "";
        const descendants =
          s.descendants_count > 0
            ? ` · 🌱 ${s.descendants_count}`
            : "";

        return `
          <tr data-slug="${escapeHtml(s.slug)}">
            <th scope="row">
              <a href="/d/${encodeURIComponent(s.slug)}" target="_blank" rel="noopener" class="star-link">#${num}</a>
              <span class="badge ${s.is_seed ? "badge-seed" : "badge-user"}">${s.is_seed ? "Semilla" : "Usuario"}</span>
              <span class="slug-sub">/d/${escapeHtml(s.slug)} · ${s.lang.toUpperCase()}</span>
              ${lineage}
            </th>
            <td>
              <span class="palette-swatch" data-pal="${escapeHtml(s.palette)}"></span>
              <strong>${escapeHtml(s.sender)}</strong> → ${escapeHtml(s.recipient)}
            </td>
            <td class="msg-cell">${escapeHtml(s.message)}</td>
            <td>
              👁 ${s.views} · ✦ ${s.sparks} · 🥂 ${s.cheers || 0} · ❤️ ${s.hugs || 0}${descendants}
            </td>
            <td>
              <span class="badge ${s.is_public ? "badge-public" : "badge-private"}">
                ${s.is_public ? "🌌 Pública" : "🔒 Privada"}
              </span>
              ${s.unlock_midnight ? `<span class="badge badge-midnight">🕛 00:00</span>` : ""}
            </td>
            <td>${escapeHtml(s.created_label)}</td>
            <td>
              <div class="row-actions">
                <button
                  type="button"
                  class="btn-chip btn-mini"
                  data-action="edit-star"
                  data-slug="${escapeHtml(s.slug)}"
                >
                  Editar
                </button>
                <button
                  type="button"
                  class="btn-chip btn-mini"
                  data-action="toggle-public"
                  data-slug="${escapeHtml(s.slug)}"
                >
                  ${toggleLabel}
                </button>
                <a
                  href="/og/${encodeURIComponent(s.slug)}.png"
                  target="_blank"
                  rel="noopener"
                  class="btn-chip btn-mini"
                  title="Ver tarjeta OpenGraph para WhatsApp/Telegram"
                >
                  OG
                </a>
                <button
                  type="button"
                  class="btn-danger btn-mini"
                  data-action="delete-star"
                  data-slug="${escapeHtml(s.slug)}"
                >
                  Borrar
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  async function loadOverview() {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      if (!res.ok) throw new Error("Error al cargar estadísticas");
      latestOverview = await res.json();
      lastSyncText.textContent = `Actualizado ${latestOverview.generated_label}`;
      renderKpis(latestOverview.kpis);
      renderHourlyChart(latestOverview.timeline);
      renderFunnelAndDimensions(latestOverview.kpis, latestOverview.dimensions);
      renderBotRadar(latestOverview.bot_radar);
      renderViralTrees(latestOverview.viral_trees);
      renderStarsTable();
    } catch (err) {
      lastSyncText.textContent = "Error de conexión";
    }
  }

  function resetAutoTimer() {
    clearInterval(refreshTimer);
    if (autoRefresh) {
      refreshTimer = setInterval(loadOverview, 15000);
    }
  }

  autoRefreshBtn?.addEventListener("click", () => {
    autoRefresh = !autoRefresh;
    autoRefreshBtn.setAttribute("aria-pressed", String(autoRefresh));
    autoRefreshBtn.textContent = autoRefresh ? "Auto 15s: ON" : "Auto 15s: OFF";
    resetAutoTimer();
  });

  refreshNowBtn?.addEventListener("click", () => {
    editMessage?.addEventListener("input", () => {
    editMsgCount.textContent = String(editMessage.value.length);
  });

  document.getElementById("edit-cancel-btn")?.addEventListener("click", () => {
    editDialog?.close();
  });

  editForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingEditStar) return;
    const saveBtn = document.getElementById("edit-save-btn");
    editErrorEl.textContent = "";
    saveBtn.disabled = true;
    saveBtn.textContent = "Guardando…";
    try {
      const res = await fetch(`/api/admin/stars/${encodeURIComponent(pendingEditStar.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: editRecipient.value.trim(),
          sender: editSender.value.trim(),
          message: editMessage.value.trim(),
          palette: editPalette.value,
          is_public: editIsPublic.checked,
          unlock_midnight: editUnlockMidnight.checked
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "No se pudieron guardar los cambios.");
      }
      editDialog.close();
      showToast(`✦ Estrella #${padNum(pendingEditStar.number)} actualizada (caché OG renovada).`);
      pendingEditStar = null;
      await loadOverview();
    } catch (err) {
      editErrorEl.textContent = err.message || "Error al guardar.";
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Guardar cambios";
    }
  });

  loadOverview();
  });

  exportJsonBtn?.addEventListener("click", () => {
    if (!latestOverview) return;
    const blob = new Blob([JSON.stringify(latestOverview, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nochevieja2026-stats-${latestOverview.generated_at}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  logoutBtn?.addEventListener("click", async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  });

  filterPills?.addEventListener("click", (e) => {
    const pill = e.target.closest("[data-filter]");
    if (!pill) return;
    activeFilter = pill.getAttribute("data-filter");
    for (const btn of filterPills.querySelectorAll(".filter-pill")) {
      btn.classList.toggle("active", btn === pill);
    }
    renderStarsTable();
  });

  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderStarsTable();
  });

  // Table Row Actions (Toggle Public & Delete)
  starsTbody?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn || !latestOverview) return;
    const action = btn.getAttribute("data-action");
    const slug = btn.getAttribute("data-slug");
    const star = latestOverview.stars.find((s) => s.slug === slug);
    if (!star) return;

    if (action === "toggle-public") {
      btn.disabled = true;
      try {
        const nextPublic = !star.is_public;
        const res = await fetch(`/api/admin/stars/${encodeURIComponent(slug)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_public: nextPublic })
        });
        if (!res.ok) throw new Error("No se pudo actualizar la visibilidad.");
        showToast(
          nextPublic
            ? `✦ Estrella #${padNum(star.number)} publicada en el cielo compartido.`
            : `🔒 Estrella #${padNum(star.number)} ocultada del cielo público (el enlace privado sigue activo).`
        );
        await loadOverview();
      } catch (err) {
        showToast(err.message || "Error al actualizar.");
      } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === "edit-star" && editDialog) {
      pendingEditStar = star;
      document.getElementById("edit-star-slug-label").textContent =
        `Estrella #${padNum(star.number)} · /d/${star.slug} (el enlace se mantiene intacto)`;
      editRecipient.value = star.recipient;
      editSender.value = star.sender;
      editMessage.value = star.message;
      editMsgCount.textContent = String(star.message.length);
      editPalette.value = star.palette || "gold";
      editIsPublic.checked = Boolean(star.is_public);
      editUnlockMidnight.checked = Boolean(star.unlock_midnight);
      editErrorEl.textContent = "";
      editDialog.showModal();
      return;
    }

    if (action === "delete-star" && deleteDialog) {
      pendingDeleteStar = star;
      document.getElementById("confirm-delete-summary").textContent =
        `Estrella #${padNum(star.number)} (/d/${star.slug}) · De ${star.sender} para ${star.recipient}`;
      document.getElementById("confirm-delete-quote").textContent = star.message;
      deleteDialog.returnValue = "";
      deleteDialog.showModal();
    }
  });

  deleteDialog?.addEventListener("close", async () => {
    const choice = deleteDialog.returnValue;
    deleteDialog.returnValue = "";
    const target = pendingDeleteStar;
    pendingDeleteStar = null;
    if (choice !== "delete" || !target) return;

    try {
      const res = await fetch(`/api/admin/stars/${encodeURIComponent(target.slug)}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("No se pudo eliminar la estrella.");
      showToast(`🗑 Estrella #${padNum(target.number)} (${target.sender} → ${target.recipient}) eliminada.`);
      await loadOverview();
    } catch (err) {
      showToast(err.message || "Error al eliminar.");
    }
  });

  editMessage?.addEventListener("input", () => {
    editMsgCount.textContent = String(editMessage.value.length);
  });

  document.getElementById("edit-cancel-btn")?.addEventListener("click", () => {
    editDialog?.close();
  });

  editForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingEditStar) return;
    const saveBtn = document.getElementById("edit-save-btn");
    editErrorEl.textContent = "";
    saveBtn.disabled = true;
    saveBtn.textContent = "Guardando…";
    try {
      const res = await fetch(`/api/admin/stars/${encodeURIComponent(pendingEditStar.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: editRecipient.value.trim(),
          sender: editSender.value.trim(),
          message: editMessage.value.trim(),
          palette: editPalette.value,
          is_public: editIsPublic.checked,
          unlock_midnight: editUnlockMidnight.checked
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "No se pudieron guardar los cambios.");
      }
      editDialog.close();
      showToast(`✦ Estrella #${padNum(pendingEditStar.number)} actualizada (caché OG renovada).`);
      pendingEditStar = null;
      await loadOverview();
    } catch (err) {
      editErrorEl.textContent = err.message || "Error al guardar.";
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Guardar cambios";
    }
  });

  loadOverview();
  resetAutoTimer();
})();
