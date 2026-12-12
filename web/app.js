(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const fold = (s) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const fmt2 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt1 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const TONE = {
    contradiccion: "alert",
    remision: "alert",
    inexistente: "alert",
    derogada: "alert",
    entidad: "amber",
    numeracion: "neutral",
  };
  const PAGE = 6;

  let citeLookup = () => "";

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("is-on"), 2200);
  }

  function initTheme() {
    const btn = $("#theme-btn");
    const root = document.documentElement;
    const meta = $('meta[name="theme-color"]');
    const apply = (t) => {
      root.setAttribute("data-theme", t);
      btn.setAttribute("aria-pressed", String(t === "dark"));
      btn.setAttribute("aria-label", t === "dark" ? "Activar tema claro" : "Activar tema oscuro");
      if (meta) meta.setAttribute("content", t === "dark" ? "#121211" : "#FAF9F6");
    };
    apply(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try {
        localStorage.setItem("leyes-theme", next);
      } catch {}
    });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  }

  function initCopy() {
    document.addEventListener("click", async (ev) => {
      const cmd = ev.target.closest(".cli-copy");
      if (!cmd) return;
      const ok = await copyText(cmd.getAttribute("data-copy") || "");
      cmd.textContent = ok ? "Copiado" : "Selecciona y copia";
      cmd.classList.toggle("is-done", ok);
      toast(ok ? "Comando copiado al portapapeles." : "El navegador bloqueó el portapapeles.");
      clearTimeout(cmd._t);
      cmd._t = setTimeout(() => {
        cmd.textContent = "Copiar";
        cmd.classList.remove("is-done");
      }, 2000);
    });
    document.addEventListener("click", async (ev) => {
      const btn = ev.target.closest(".btn-cite");
      if (!btn) return;
      const text = btn.getAttribute("data-cite") || citeLookup(btn.getAttribute("data-id"));
      if (!text) return;
      const ok = await copyText(text);
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.textContent = ok ? "Cita copiada" : "Copie la cita abajo";
      btn.classList.toggle("is-done", ok);
      toast(ok ? "Cita jurídica copiada al portapapeles." : "El navegador bloqueó el portapapeles: la cita quedó seleccionada abajo.");
      if (!ok) {
        const host = btn.closest(".case-foot, .rec-actions") || btn.parentElement;
        let box = host.parentElement.querySelector(":scope > .cite-fallback");
        if (!box) {
          box = document.createElement("textarea");
          box.className = "cite-fallback";
          box.readOnly = true;
          box.rows = 7;
          box.setAttribute("aria-label", "Cita jurídica para copiar");
          host.after(box);
        }
        box.value = text;
        box.focus();
        box.select();
      }
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.textContent = btn.dataset.label;
        btn.classList.remove("is-done");
      }, 2000);
    });
  }

  function initCalc() {
    const root = $("#calc");
    if (!root) return;
    const range = $("#calc-range");
    const num = $("#calc-num");
    const mark = $("#calc-mark");
    const vFloor = $("#v-floor");
    const vCap = $("#v-cap");
    const bFloor = $("#bar-floor");
    const bCap = $("#bar-cap");
    const capSrc = $("#cap-src");
    const verdict = $("#verdict");
    const radios = $$(".seg [role=radio]", root);
    const MIN = 1;
    const MAX = 25;
    const SCALE = 2500;
    let regime = "general";
    let amount = 9;
    const uit = (m) => `${fmt2.format(m / 1000)} UIT`;

    function update(raw, from) {
      let c = Number(String(raw).replace(",", "."));
      if (!Number.isFinite(c)) return;
      c = Math.min(MAX, Math.max(MIN, Math.round(c * 10) / 10));
      amount = c;
      const cm = Math.round(c * 1000);
      const pct = regime === "mype" ? 8 : 10;
      const capM = Math.floor((pct * cm) / 100);
      const floorM = Math.max(Math.ceil((3 * cm) / 100), 1000);
      const minor = cm <= 8000;
      const state = minor ? "minor" : floorM > capM ? "void" : "valid";
      root.setAttribute("data-state", state);
      root.setAttribute("data-regime", regime);
      if (from !== "range") range.value = String(c);
      if (from !== "num") num.value = c.toFixed(1);
      mark.style.setProperty("--pos", `${((c - MIN) / (MAX - MIN)) * 100}%`);
      bCap.style.setProperty("--w", `${Math.min(100, (capM / SCALE) * 100)}%`);
      bFloor.style.setProperty("--w", minor ? "0%" : `${Math.min(100, (floorM / SCALE) * 100)}%`);
      vCap.textContent = uit(capM);
      vFloor.textContent = minor ? "No exigible" : uit(floorM);
      capSrc.textContent = regime === "mype" ? "8 % · art. 89.3" : "10 % · art. 89.2";
      const amt = `${fmt1.format(c)} UIT`;
      let html;
      if (state === "minor") {
        html = `<strong>Contrato menor.</strong> Con ${amt} el monto no supera 8 UIT (art. 34.1): el art. 89.4 permite imponer una multa por debajo de los montos indicados.`;
      } else if (state === "void") {
        html = `<strong>Sin multa posible.</strong> Para ${amt} el tope del ${pct} % es ${uit(capM)} y el piso es ${uit(floorM)}: ningún monto cumple a la vez ambos límites del art. 89.`;
      } else if (floorM === capM) {
        html = `<strong>Un solo monto posible.</strong> Para ${amt} el piso y el tope coinciden: la multa solo puede ser de ${uit(floorM)}.`;
      } else {
        html = `<strong>Rango válido.</strong> Para ${amt} la multa debe estar entre ${uit(floorM)} y ${uit(capM)}.`;
      }
      verdict.innerHTML = html;
    }

    function setRegime(r, focus) {
      regime = r;
      radios.forEach((b) => {
        const on = b.getAttribute("data-regime") === r;
        b.setAttribute("aria-checked", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      update(amount, "seg");
    }

    range.addEventListener("input", () => update(range.value, "range"));
    num.addEventListener("input", () => {
      if (/^\d+([.,]\d*)?$/.test(num.value.trim())) update(num.value, "num");
    });
    num.addEventListener("change", () => {
      const v = num.value.trim().replace(",", ".");
      update(v === "" || !Number.isFinite(Number(v)) ? amount : v, "num-change");
    });
    num.addEventListener("keydown", (ev) => {
      if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
      ev.preventDefault();
      const step = ev.shiftKey ? 1 : 0.1;
      update(amount + (ev.key === "ArrowUp" ? step : -step), "key");
    });
    radios.forEach((b, i) => {
      b.addEventListener("click", () => setRegime(b.getAttribute("data-regime")));
      b.addEventListener("keydown", (ev) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) return;
        ev.preventDefault();
        const next = radios[(i + (ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 1) + radios.length) % radios.length];
        setRegime(next.getAttribute("data-regime"), true);
      });
    });
    setRegime("general");
  }

  function openDetailsFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (el && el.tagName === "DETAILS") {
      el.open = true;
      el.scrollIntoView({ block: "start" });
    }
  }

  async function initExplorer() {
    const sec = $("#explorador");
    if (!sec) return;
    const list = $("#results");
    const count = $("#r-count");
    const more = $("#more");
    const reset = $("#f-reset");
    const q = $("#q");
    const selRama = $("#f-rama");
    const selTipo = $("#f-tipo");
    const held = $("#f-held");
    const form = $("#filters");

    let data;
    try {
      const res = await fetch(sec.getAttribute("data-src") || "data.json", { credentials: "same-origin" });
      if (!res.ok) throw new Error(String(res.status));
      data = await res.json();
    } catch {
      count.textContent = "No se pudieron cargar los hallazgos. Los datos completos están en data.json.";
      return;
    }

    const laws = new Map(data.laws.map((l) => [l.id, l]));
    const ramas = new Map(data.ramas.map((r) => [r.key, r]));
    const types = new Map(data.types.map((t) => [t.key, t]));
    const byId = new Map(data.entries.map((e) => [e.id, e]));
    citeLookup = (id) => byId.get(id)?.cite || "";

    for (const e of data.entries) {
      const law = laws.get(e.law);
      const dst = e.dst ? laws.get(e.dst) : null;
      e._hay = fold(
        [
          e.id,
          e.title,
          e.summary,
          e.impact,
          e.quote,
          e.note,
          e.agency,
          e.artLabel,
          `art ${e.art}`,
          e.searchExtra,
          law?.label,
          law?.cite,
          law?.abbr,
          ...(law?.aliases || []),
          dst?.label,
          dst?.cite,
          dst?.abbr,
          ...(dst?.aliases || []),
          e.dstArt ? `art ${e.dstArt}` : "",
          ramas.get(e.rama)?.label,
          types.get(e.type)?.label,
          data.statusLabels[e.status],
          e.hold?.title,
          e.hold?.reason,
          e.case ? `caso ${e.case}` : "",
        ]
          .filter(Boolean)
          .join(" | "),
      );
    }

    const state = { q: "", rama: "", norma: "", tipo: "", held: false, expanded: false };
    let tokens = [];
    let phrase = "";

    function setQuery(raw) {
      tokens = fold(raw).split(/\s+/).filter(Boolean);
      const joined = tokens.join(" ");
      phrase = tokens.length > 1 && data.entries.some((e) => e._hay.includes(joined)) ? joined : "";
    }

    const params = new URLSearchParams(location.search);
    state.q = params.get("q") || "";
    state.rama = ramas.has(params.get("rama")) ? params.get("rama") : "";
    state.norma = laws.has(params.get("norma")) ? params.get("norma") : "";
    state.tipo =
      (params.get("tipo") || "")
        .split(",")
        .find((t) => types.has(t)) || "";
    state.held = params.get("retenidas") === "1";

    function matches(e, skip) {
      if (!state.held && e.status === "retenido") return false;
      if (skip !== "rama" && state.rama && e.rama !== state.rama) return false;
      if (state.norma && e.law !== state.norma && e.dst !== state.norma) return false;
      if (skip !== "type" && state.tipo && e.type !== state.tipo) return false;
      if (phrase) return e._hay.includes(phrase);
      if (tokens.length && !tokens.every((t) => e._hay.includes(t))) return false;
      return true;
    }

    function syncControls() {
      q.value = state.q;
      held.checked = state.held;
    }

    function facets() {
      const rc = new Map();
      const tc = new Map();
      const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
      for (const e of data.entries) {
        if (matches(e, "rama")) bump(rc, e.rama);
        if (matches(e, "type")) bump(tc, e.type);
      }
      selRama.innerHTML =
        `<option value="">Todas las ramas</option>` +
        data.ramas
          .filter((r) => rc.get(r.key) || r.key === state.rama)
          .map((r) => `<option value="${esc(r.key)}">${esc(r.label)} (${rc.get(r.key) || 0})</option>`)
          .join("");
      selRama.value = state.rama;
      selTipo.innerHTML =
        `<option value="">Todos los tipos</option>` +
        data.types
          .filter((t) => tc.get(t.key) || t.key === state.tipo)
          .map((t) => `<option value="${esc(t.key)}">${esc(t.label)} (${tc.get(t.key) || 0})</option>`)
          .join("");
      selTipo.value = state.tipo;
    }

    function active() {
      return Boolean(state.q || state.rama || state.norma || state.tipo || state.held);
    }

    function syncURL() {
      const p = new URLSearchParams();
      if (state.q) p.set("q", state.q);
      if (state.rama) p.set("rama", state.rama);
      if (state.norma) p.set("norma", state.norma);
      if (state.tipo) p.set("tipo", state.tipo);
      if (state.held) p.set("retenidas", "1");
      const qs = p.toString();
      const next = `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`;
      if (next !== `${location.pathname}${location.search}${location.hash}`) history.replaceState(null, "", next);
    }

    const leanA = (t) =>
      `<a class="lean-link" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="${esc(t.name)}" aria-label="Teorema ${esc(t.name)} en GitHub, línea ${t.line}">Lean 4 #L${t.line} <span aria-hidden="true">↗</span></a>`;

    function card(e) {
      const law = laws.get(e.law);
      const tone = TONE[e.type];
      const caseLink = e.case ? `<a href="#caso-${esc(e.case)}">Caso ${esc(e.case)}</a>` : "";
      const links = e.links
        .map(
          (l) =>
            `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} · SPIJ ${esc(l.spij)}</a>`,
        )
        .join("");
      const tl = e.theoremLinks || [];
      const lead = tl.find((t) => t.name.endsWith("_holds")) || tl[0];
      const thms = tl.length
        ? tl
            .map(
              (t) =>
                `<a class="thm-link" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer"><code>${esc(t.name)}</code><span class="thm-loc">${esc(t.file)}#L${t.line}</span></a>`,
            )
            .join("")
        : e.theorems.map((t) => `<code>${esc(t)}</code>`).join("");
      const hier = e.hierarchy
        ? `<p class="hier-note"><span class="hier-pill">${esc(e.hierarchy.lead)}</span>${e.hierarchy.text ? ` ${esc(e.hierarchy.text)}` : ""} ${e.hierarchy.theorems.map(leanA).join(" ")}</p>`
        : "";
      const meta = [law.label, cap(e.artLabel), ramas.get(e.rama)?.label].filter(Boolean).map(esc).join(" · ");
      return `<li class="xr-row rec--${tone}" id="h-${esc(e.id)}"><details class="xr-d">
<summary class="xr-s"><span class="xr-dot" aria-hidden="true"></span><span class="xr-main"><span class="xr-t">${esc(e.title)}</span><span class="xr-m">${meta}</span></span><span class="xr-st st-${esc(e.status)}">${esc(data.statusLabels[e.status])}</span><span class="xr-x" aria-hidden="true"></span></summary>
<div class="xr-body">
<p class="xr-tags"><span class="chip chip--${tone}">${esc(types.get(e.type).label)}</span>${caseLink}</p>
${e.artHeading ? `<p class="rec-heading">${esc(cap(e.artLabel))} · ${esc(e.artHeading)}</p>` : ""}
<p class="rec-sum">${esc(e.summary)}</p>
${hier}
${e.quote ? `<blockquote class="rec-quote">“${esc(e.quote)}”</blockquote>` : ""}
${e.impact ? `<p class="rec-impact"><b>Consecuencia práctica.</b> ${esc(e.impact)}</p>` : ""}
${e.note ? `<p class="rec-note"><b>Nota del SPIJ.</b> ${esc(e.note)}</p>` : ""}
${e.hold ? `<p class="rec-hold"><b>${esc(e.hold.title)}.</b> ${esc(e.hold.reason)}</p>` : ""}
<div class="rec-actions"><button type="button" class="btn-cite" data-id="${esc(e.id)}">Copiar cita jurídica</button>${links}${lead ? leanA(lead) : ""}<details class="rec-proof"><summary>Verificación</summary><p>${esc(e.provenance)}</p>${thms}</details><a class="rec-perma" href="#h-${esc(e.id)}" title="Enlace permanente a este hallazgo">#${esc(e.id)}</a></div>
</div>
</details></li>`;
    }

    function render() {
      setQuery(state.q);
      const hits = data.entries.filter((e) => matches(e));
      const open = active() || state.expanded;
      const shown = open ? hits : hits.slice(0, PAGE);
      list.innerHTML = shown.length
        ? shown.map(card).join("")
        : `<li class="empty">Ningún hallazgo coincide con estos filtros. <button type="button" class="btn-text" data-reset>Limpiar filtros</button></li>`;
      const heldNote = state.held ? ", incluidas señales retenidas" : "";
      const normaNote = state.norma ? ` · norma: ${laws.get(state.norma).label}` : "";
      count.textContent = hits.length
        ? `${shown.length < hits.length ? `Mostrando ${shown.length} de ${hits.length}` : `${hits.length}`} hallazgos${heldNote}${normaNote}`
        : "Sin resultados";
      const rest = hits.length - shown.length;
      more.hidden = active() || (rest <= 0 && !state.expanded);
      more.textContent = state.expanded ? `Mostrar solo ${PAGE}` : `Mostrar los ${hits.length} hallazgos`;
      more.setAttribute("aria-expanded", String(state.expanded));
      reset.hidden = !active();
      facets();
      syncURL();
      return hits;
    }

    function clearAll() {
      state.q = "";
      state.rama = "";
      state.norma = "";
      state.tipo = "";
      state.held = false;
      syncControls();
      render();
    }

    let debounce;
    q.addEventListener("input", () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        state.q = q.value.trim();
        render();
      }, 120);
    });
    form.addEventListener("submit", (ev) => ev.preventDefault());
    selRama.addEventListener("change", () => {
      state.rama = selRama.value;
      render();
    });
    selTipo.addEventListener("change", () => {
      state.tipo = selTipo.value;
      render();
    });
    held.addEventListener("change", () => {
      state.held = held.checked;
      render();
    });
    reset.addEventListener("click", clearAll);
    list.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-reset]")) clearAll();
    });
    more.addEventListener("click", () => {
      state.expanded = !state.expanded;
      render();
      if (!state.expanded) sec.scrollIntoView({ block: "start" });
    });

    document.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[data-q]");
      if (!a) return;
      ev.preventDefault();
      state.q = a.getAttribute("data-q");
      state.rama = "";
      state.norma = "";
      state.tipo = "";
      syncControls();
      render();
      history.replaceState(null, "", `${location.pathname}${location.search}#explorador`);
      sec.scrollIntoView({ block: "start" });
    });

    function focusEntry(id) {
      const e = byId.get(id);
      if (!e) return;
      if (e.status === "retenido") state.held = true;
      setQuery(state.q);
      if (!matches(e)) {
        state.q = "";
        state.rama = "";
        state.norma = "";
        state.tipo = "";
      }
      syncControls();
      setQuery(state.q);
      const idx = data.entries.filter((x) => matches(x)).indexOf(e);
      if (idx >= PAGE) state.expanded = true;
      render();
      const el = document.getElementById(`h-${id}`);
      if (!el) return;
      $$(".xr-row.is-target", list).forEach((x) => {
        x.classList.remove("is-target");
      });
      el.classList.add("is-target");
      const d = $("details", el);
      if (d) d.open = true;
      el.scrollIntoView({ block: "start" });
    }

    function focusHash() {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id.startsWith("h-")) focusEntry(id.slice(2));
    }

    syncControls();
    render();
    window.addEventListener("hashchange", focusHash);
    if (location.hash.startsWith("#h-")) focusHash();
    else if (params.get("h")) focusEntry(params.get("h"));
  }

  initTheme();
  initCopy();
  initCalc();
  window.addEventListener("hashchange", openDetailsFromHash);
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
    if (target && target.tagName === "DETAILS") target.open = true;
  });
  openDetailsFromHash();
  initExplorer();
})();
