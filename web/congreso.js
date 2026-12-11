(() => {
  const app = document.getElementById("top");
  if (!app?.classList.contains("cg")) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fold = (s) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FILTERS = ["camara", "estado", "bancada", "cat", "sev"];
  const ORDER = [...FILTERS, "q", "pl", "id"];
  const PL_RE = /^\d{5}-\d{4}-\d{4}-[A-Z]{1,3}$/;
  const ID_RE = /^[A-Z0-9_]{3,40}$/;

  const els = {
    form: $("#cg-filters"),
    q: $("#cg-q"),
    count: $("#cg-count"),
    reset: $("#cg-reset"),
    empty: $("#cg-empty"),
    list: $("#cg-list"),
    toast: $("#toast"),
    sel: {},
  };
  for (const k of FILTERS) els.sel[k] = $(`#cg-${k}`);
  const cards = $$(".cg-card", els.list);
  const total = cards.length;
  const WORD = /[^a-z0-9.\-/°]+/;
  const hay = new Map(cards.map((c) => [c.id, ` ${fold(c.textContent).split(WORD).join(" ")}`]));
  const S = { camara: "", estado: "", bancada: "", cat: "", sev: "", q: "", pl: "", id: "" };

  let data = null;
  const byId = new Map();
  const ready = fetch(app.getAttribute("data-src") || "/congreso.json", { credentials: "same-origin" })
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then((d) => {
      data = d;
      for (const f of d.findings) byId.set(f.id, f);
      return d;
    });
  ready.catch(() => {});

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => els.toast.classList.remove("is-on"), 2400);
  }

  /* filtering */

  const vals = (card, k) => (card.dataset[k] ? card.dataset[k].split("|") : []);

  function matches(card, skip) {
    for (const k of FILTERS) {
      if (k !== skip && S[k] && !vals(card, k).includes(S[k])) return false;
    }
    if (S.pl && !vals(card, "pl").includes(S.pl)) return false;
    if (S.q) {
      const h = hay.get(card.id) || "";
      for (const t of fold(S.q).split(WORD)) {
        if (t && !h.includes(` ${t}`)) return false;
      }
    }
    return true;
  }

  function facets() {
    for (const k of FILTERS) {
      const sel = els.sel[k];
      if (!sel) continue;
      for (const opt of sel.options) {
        if (!opt.value) continue;
        const n = cards.filter((c) => matches(c, k) && vals(c, k).includes(opt.value)).length;
        opt.textContent = `${opt.dataset.label} (${n})`;
        opt.disabled = n === 0 && sel.value !== opt.value;
      }
      sel.value = S[k];
      sel.classList.toggle("is-set", Boolean(S[k]));
    }
    if (els.q && els.q.value !== S.q) els.q.value = S.q;
  }

  function syncURL(push) {
    const p = new URLSearchParams();
    for (const k of ORDER) if (S[k]) p.set(k, S[k]);
    const qs = p.toString();
    const next = `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`;
    const cur = `${location.pathname}${location.search}${location.hash}`;
    if (next === cur) return;
    if (push) history.pushState(null, "", next);
    else history.replaceState(null, "", next);
  }

  function enter(el) {
    if (reduce.matches) return;
    el.classList.add("is-enter");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("is-enter")));
  }

  function link(href, text) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    return a;
  }

  function setEmpty(parts) {
    els.empty.replaceChildren(...parts.map((p) => (typeof p === "string" ? document.createTextNode(p) : p)));
    els.empty.hidden = false;
  }

  function emptyState(shown) {
    if (shown) {
      els.empty.hidden = true;
      return;
    }
    if (S.pl) {
      const pl = S.pl;
      if (document.getElementById(`exp-${pl}`)) {
        setEmpty([`El expediente ${pl} se revisó a fondo y no tiene choques confirmados. `, link(`#exp-${pl}`, "Ver la revisión"), "."]);
      } else if ($(`#exp-note`)?.textContent.includes(pl)) {
        setEmpty([`El expediente ${pl} no tiene choques verificados; registra una nota de cita. `, link("#exp-note", "Ver la nota"), "."]);
      } else if (document.getElementById(`idx-${pl}`)) {
        setEmpty([
          `El expediente ${pl} forma parte de los expedientes activos escaneados y no registra choques verificados en este corte. `,
          link(`#idx-${pl}`, "Ver en el índice"),
          ".",
        ]);
      } else {
        setEmpty([`El expediente ${pl} no figura entre los expedientes escaneados en este corte.`]);
      }
      return;
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-text";
    btn.textContent = "Limpiar filtros";
    btn.addEventListener("click", clearAll);
    setEmpty(["Ningún hallazgo coincide con los filtros. ", btn]);
  }

  function render({ animate = true, push = false } = {}) {
    let shown = 0;
    for (const card of cards) {
      const ok = matches(card);
      card.hidden = !ok;
      if (ok) {
        shown += 1;
        if (animate) enter(card);
      }
    }
    const scope = S.pl ? ` · expediente ${S.pl}` : "";
    els.count.textContent = `${shown} de ${total} hallazgos${scope}`;
    els.reset.hidden = !(FILTERS.some((k) => S[k]) || S.q || S.pl);
    emptyState(shown);
    facets();
    syncURL(push);
  }

  function readParams(params) {
    for (const k of ORDER) S[k] = "";
    for (const k of FILTERS) {
      const v = params.get(k) || "";
      const sel = els.sel[k];
      if (v && sel && Array.from(sel.options).some((o) => o.value === v)) S[k] = v;
    }
    S.q = (params.get("q") || "").slice(0, 120);
    const pl = (params.get("pl") || "").toUpperCase();
    if (PL_RE.test(pl)) S.pl = pl;
    const id = params.get("id") || "";
    if (ID_RE.test(id) && document.getElementById(id)?.classList.contains("cg-card")) S.id = id;
    if (S.id) {
      const card = document.getElementById(S.id);
      if (!matches(card)) {
        for (const k of [...FILTERS, "q", "pl"]) S[k] = "";
      }
    }
  }

  function mark(el) {
    for (const x of $$(".is-target")) {
      if (x !== el) x.classList.remove("is-target");
    }
    el.classList.add("is-target");
  }

  function scrollTo(el) {
    el.scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" });
  }

  function focusTarget() {
    if (S.id) {
      const card = document.getElementById(S.id);
      if (!card) return;
      mark(card);
      if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
      card.focus({ preventScroll: true });
      scrollTo(card);
      return;
    }
    if (S.pl) {
      const first = cards.find((c) => !c.hidden);
      if (first) {
        for (const x of $$(".is-target")) x.classList.remove("is-target");
        scrollTo(els.form || first);
        return;
      }
      const note = $("#exp-note");
      const row =
        document.getElementById(`exp-${S.pl}`) ||
        (note?.textContent.includes(S.pl) ? note : null) ||
        document.getElementById(`idx-${S.pl}`);
      if (row) {
        const det = row.closest("details");
        if (det) det.open = true;
        mark(row);
        scrollTo(els.form || row);
      }
    }
  }

  function clearAll() {
    for (const k of ORDER) S[k] = "";
    render();
    els.q?.focus();
  }

  for (const k of FILTERS) {
    els.sel[k]?.addEventListener("change", () => {
      S[k] = els.sel[k].value;
      S.id = "";
      render();
    });
  }
  let qt = 0;
  els.q?.addEventListener("input", () => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      S.q = els.q.value.trim().slice(0, 120);
      S.id = "";
      render();
    }, 140);
  });
  els.form?.addEventListener("submit", (ev) => ev.preventDefault());
  els.reset?.addEventListener("click", clearAll);

  document.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[href]");
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.search) return;
    ev.preventDefault();
    readParams(url.searchParams);
    render({ push: true });
    focusTarget();
  });

  window.addEventListener("popstate", () => {
    readParams(new URLSearchParams(location.search));
    render({ animate: false });
    focusTarget();
  });

  function markHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id ? document.getElementById(id) : null;
    if (!el || !(el.tagName === "TR" || el.classList.contains("cg-note"))) return;
    const det = el.closest("details");
    if (det && !det.open) {
      det.open = true;
      scrollTo(el);
    }
    mark(el);
  }
  window.addEventListener("hashchange", markHash);

  /* copy */

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.className = "sr-only";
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

  function flash(btn, text, ok) {
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = text;
    btn.classList.toggle("is-done", ok);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.textContent = btn.dataset.label;
      btn.classList.remove("is-done");
    }, 2000);
  }

  async function onCopy(btn) {
    let f;
    try {
      await ready;
      f = byId.get(btn.dataset.f);
    } catch {
      f = null;
    }
    if (!f) {
      toast("No se pudo cargar la ficha.");
      return;
    }
    const ok = await copyText(f.cite);
    flash(btn, ok ? "Ficha copiada" : "Copie la ficha abajo", ok);
    toast(ok ? "Ficha copiada al portapapeles." : "El navegador bloqueó el portapapeles: la ficha quedó seleccionada abajo.");
    if (ok) return;
    const host = btn.closest(".cg-foot, .cg-lead-foot") || btn.parentElement;
    let box = host.nextElementSibling;
    if (!box?.classList.contains("cg-fallback")) {
      box = document.createElement("textarea");
      box.className = "cg-fallback";
      box.readOnly = true;
      box.rows = 10;
      box.setAttribute("aria-label", "Ficha para copiar");
      host.after(box);
    }
    box.value = f.cite;
    box.focus();
    box.select();
  }

  /* canvas: 1200x675 press card and 1200x630 social image, fixed paper palette */

  const PAL = {
    paper: "#faf9f6",
    card: "#ffffff",
    ink: "#141413",
    ink2: "#3a3833",
    mute: "#6b675e",
    hair: "#e4e0d8",
    hair2: "#cfc8ba",
    alert: "#9e2a2b",
    live: "#1b5e4a",
  };

  function fontVars() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    return {
      serif: v("--serif", "Georgia, serif"),
      sans: v("--sans", "system-ui, sans-serif"),
      mono: v("--mono", "ui-monospace, monospace"),
    };
  }

  async function fontsReady(F) {
    if (!document.fonts?.load) return;
    const want = [
      `500 34px ${F.serif}`,
      `450 64px ${F.serif}`,
      `italic 400 19px ${F.serif}`,
      `400 15px ${F.sans}`,
      `600 15px ${F.sans}`,
      `500 12px ${F.mono}`,
    ];
    await Promise.race([
      Promise.all(want.map((w) => document.fonts.load(w).catch(() => null))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  }

  function spacing(ctx, px) {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
  }

  function fit(ctx, text, maxW) {
    let t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }

  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    let i = 0;
    for (; i < words.length; i += 1) {
      const test = cur ? `${cur} ${words[i]}` : words[i];
      if (!cur || ctx.measureText(test).width <= maxW) {
        cur = test;
        continue;
      }
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines) break;
    }
    const truncated = i < words.length;
    if (!truncated && cur) lines.push(cur);
    if (truncated) {
      let last = lines[maxLines - 1];
      while (last.includes(" ") && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, last.lastIndexOf(" "));
      lines[maxLines - 1] = `${last.replace(/[\s,;:.]+$/, "")}…`;
    }
    return { lines: lines.map((l) => fit(ctx, l, maxW)), truncated };
  }

  function balanced(ctx, text, maxW, maxLines) {
    const r = wrap(ctx, text, maxW, maxLines);
    if (r.truncated || r.lines.length !== 2) return r;
    const words = String(text).split(/\s+/).filter(Boolean);
    let best = r.lines;
    let bestW = Math.max(...r.lines.map((l) => ctx.measureText(l).width));
    for (let k = 1; k < words.length; k += 1) {
      const a = words.slice(0, k).join(" ");
      const b = words.slice(k).join(" ");
      const wMax = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (wMax <= maxW && wMax < bestW) {
        best = [a, b];
        bestW = wMax;
      }
    }
    return { lines: best, truncated: false };
  }

  function canvas(W, H, scale) {
    const cv = document.createElement("canvas");
    cv.width = Math.round(W * scale);
    cv.height = Math.round(H * scale);
    const ctx = cv.getContext("2d");
    ctx.scale(scale, scale);
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    return { cv, ctx };
  }

  function rules(ctx, M, W) {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(M, 28, W - 2 * M, 2);
    ctx.fillRect(M, 33, W - 2 * M, 1);
  }

  function column(ctx, F, o, dry = false) {
    const { x, top, w, bottom, label, tone, sub, ref, quote, foot, size } = o;
    const pad = 18;
    const inner = w - 2 * pad;
    if (dry) {
      ctx.font = `600 13.5px ${F.sans}`;
      const refLines = wrap(ctx, ref, inner, 2).lines.length;
      const lh = Math.round(size * 1.42);
      const y0 = top + 30 + (sub ? 21 : 0) + 24 + refLines * 18 + 10 + size * 0.4;
      const maxLines = Math.max(1, Math.floor((bottom - 16 - 22 - y0) / lh) + 1);
      ctx.font = `italic 400 ${size}px ${F.serif}`;
      return !wrap(ctx, `“${quote}”`, inner, maxLines).truncated;
    }
    ctx.fillStyle = PAL.card;
    ctx.fillRect(x, top, w, bottom - top);
    ctx.strokeStyle = PAL.hair;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, top + 0.5, w - 1, bottom - top - 1);
    ctx.fillStyle = tone;
    ctx.fillRect(x, top, w, 3);
    let y = top + 30;
    ctx.font = `500 11px ${F.mono}`;
    spacing(ctx, 1.3);
    ctx.fillStyle = tone;
    ctx.fillText(fit(ctx, label.toUpperCase(), inner), x + pad, y);
    spacing(ctx, 0);
    if (sub) {
      y += 21;
      ctx.font = `500 12px ${F.mono}`;
      ctx.fillStyle = PAL.ink2;
      ctx.fillText(fit(ctx, sub, inner), x + pad, y);
    }
    ctx.font = `600 13.5px ${F.sans}`;
    ctx.fillStyle = PAL.ink;
    const r = wrap(ctx, ref, inner, 2);
    y += 24;
    for (const l of r.lines) {
      ctx.fillText(l, x + pad, y);
      y += 18;
    }
    const lh = Math.round(size * 1.42);
    ctx.font = `italic 400 ${size}px ${F.serif}`;
    ctx.fillStyle = PAL.ink;
    y += 10 + size * 0.4;
    const footY = bottom - 16;
    const maxLines = Math.max(1, Math.floor((footY - 22 - y) / lh) + 1);
    const q = wrap(ctx, `“${quote}”`, inner, maxLines);
    if (q.truncated) q.lines[q.lines.length - 1] += "”";
    for (const l of q.lines) {
      ctx.fillText(l, x + pad, y);
      y += lh;
    }
    ctx.font = `500 10.5px ${F.mono}`;
    spacing(ctx, 0.6);
    ctx.fillStyle = PAL.mute;
    ctx.fillText(fit(ctx, foot, inner), x + pad, footY);
    spacing(ctx, 0);
  }

  async function renderCard(f, scale = 1) {
    const F = fontVars();
    await fontsReady(F);
    const W = 1200;
    const H = 675;
    const M = 56;
    const { cv, ctx } = canvas(W, H, scale);
    rules(ctx, M, W);

    ctx.font = `500 12px ${F.mono}`;
    spacing(ctx, 1.4);
    const right = `HALLAZGO ${f.n} · ${f.id}`;
    const rw = ctx.measureText(right).width;
    ctx.fillStyle = PAL.alert;
    const kick = `MONITOR DEL CONGRESO 2026-2031 · ${f.catLabel} · SEVERIDAD ${f.sevLabel}`.toUpperCase();
    ctx.fillText(fit(ctx, kick, W - 2 * M - rw - 24), M, 60);
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(right, W - M, 60);
    ctx.textAlign = "start";
    spacing(ctx, 0);

    const bills = f.sides.map((s) => s.bill);
    const b0 = bills[0];
    const meta =
      bills.length === 2
        ? `Expedientes ${bills[0].id} (${bills[0].grupo}) y ${bills[1].id} (${bills[1].grupo}) · ${b0.camaraFull}`
        : `Expediente ${b0.id} · ${b0.camaraFull} · ${b0.estadoLabel} · ${b0.grupoKind}: ${b0.grupo}`;
    ctx.font = `500 13px ${F.mono}`;
    ctx.fillStyle = PAL.ink2;
    ctx.fillText(fit(ctx, meta, W - 2 * M), M, 87);

    ctx.font = `500 34px ${F.serif}`;
    ctx.fillStyle = PAL.ink;
    const hl = balanced(ctx, f.title, W - 2 * M, 2);
    let y = 130;
    hl.lines.forEach((l, i) => {
      ctx.fillText(l, M, y + i * 40);
    });
    y += (hl.lines.length - 1) * 40;

    const top = y + 28;
    const bottom = 520;
    const n = f.sides.length + 1;
    const gap = 22;
    const w = (W - 2 * M - gap * (n - 1)) / n;
    const law = f.law;
    const cols = f.sides.map((s, i) => ({
      x: M + i * (w + gap),
      top,
      w,
      bottom,
      label: "Proyecto de ley · SPLey",
      tone: PAL.alert,
      sub: n === 3 ? `${s.bill.id} · ${s.bill.grupo}` : "",
      ref: s.ref,
      quote: s.quote,
      foot: `${s.bill.id} · ${s.bill.stage}`.toUpperCase(),
    }));
    cols.push({
      x: M + (n - 1) * (w + gap),
      top,
      w,
      bottom,
      label: "Norma vigente · SPIJ",
      tone: PAL.ink,
      sub: n === 3 ? law.abbr : "",
      ref: `${law.name} · ${law.artLabel}`,
      quote: f.lawQuote,
      foot: `SPIJ ${law.spij} · ${law.abbr}`.toUpperCase(),
    });
    const sizes = n === 3 ? [21, 20, 19, 18, 17, 16, 15] : [23, 22, 21, 20, 19, 18, 17];
    const size = sizes.find((z) => cols.every((c) => column(ctx, F, { ...c, size: z }, true))) || sizes[sizes.length - 1];
    for (const c of cols) column(ctx, F, { ...c, size });

    ctx.font = `500 11px ${F.mono}`;
    spacing(ctx, 1.3);
    ctx.fillStyle = PAL.alert;
    ctx.fillText("CONSECUENCIA PRÁCTICA", M, 552);
    spacing(ctx, 0);
    ctx.font = `400 15px ${F.sans}`;
    ctx.fillStyle = PAL.ink2;
    const imp = wrap(ctx, f.impact, W - 2 * M, 2);
    imp.lines.forEach((l, i) => {
      ctx.fillText(l, M, 577 + i * 22);
    });

    ctx.fillStyle = PAL.hair2;
    ctx.fillRect(M, 624, W - 2 * M, 1);
    ctx.font = `500 11.5px ${F.mono}`;
    const corte = data?.meta?.corteCorto ? ` · Corte ${data.meta.corteCorto}` : "";
    ctx.fillStyle = PAL.ink2;
    ctx.textAlign = "right";
    const src = "Fuentes: SPLey + SPIJ · leyes-pe.crafter.ing/congreso";
    ctx.fillText(src, W - M, 650);
    const sw = ctx.measureText(src).width;
    ctx.textAlign = "start";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(fit(ctx, `Acuerdo ${f.agreement} · ${f.models.join(" + ")}${corte}`, W - 2 * M - sw - 24), M, 650);
    return cv;
  }

  async function renderOG(scale = 1) {
    const d = await ready;
    const F = fontVars();
    await fontsReady(F);
    const W = 1200;
    const H = 630;
    const M = 64;
    const { cv, ctx } = canvas(W, H, scale);
    rules(ctx, M, W);
    ctx.font = `500 14px ${F.mono}`;
    spacing(ctx, 1.8);
    ctx.fillStyle = PAL.alert;
    ctx.fillText("MONITOR LEGISLATIVO BICAMERAL · PERÍODO 2026-2031", M, 70);
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.mute;
    ctx.fillText("LEYES-PE", W - M, 70);
    ctx.textAlign = "start";
    spacing(ctx, 0);

    ctx.font = `450 66px ${F.serif}`;
    spacing(ctx, -1.2);
    ctx.fillStyle = PAL.ink;
    const h1 = balanced(ctx, "Proyectos de ley frente a la normativa vigente.", W - 2 * M, 2);
    h1.lines.forEach((l, i) => {
      ctx.fillText(l, M, 152 + i * 70);
    });
    spacing(ctx, 0);
    const st = d.stats;
    const cs = d.census;
    ctx.font = `400 21px ${F.sans}`;
    ctx.fillStyle = PAL.ink2;
    const dek = `Auditoría de ${st.scanned} proyectos activos de la Cámara de Diputados y del Senado contra la Constitución y las leyes vigentes del SPIJ, con cita literal y enlace oficial.`;
    const dl = wrap(ctx, dek, W - 2 * M, 2);
    dl.lines.forEach((l, i) => {
      ctx.fillText(l, M, 284 + i * 30);
    });

    const fmt = new Intl.NumberFormat("en-US");
    const cells = [
      [fmt.format(cs.total), "EXPEDIENTES 2026-2031", `${fmt.format(cs.diputados)} Diputados · ${cs.senado} Senado · ${cs.congreso} Congreso`, PAL.ink],
      [fmt.format(st.scanned), "ACTIVOS ESCANEADOS", "agenda, debate, dictamen, aprobados y Senado", PAL.ink],
      [fmt.format(st.findings), "CHOQUES VERIFICADOS", "palabra por palabra contra SPLey y SPIJ", PAL.alert],
      [fmt.format(st.flagged), "CON OBSERVACIONES", `expedientes; ${st.cross} ${st.cross === 1 ? "choque cruzado entre dos bancadas" : "choques cruzados entre bancadas"}`, PAL.ink],
      [fmt.format(st.clean), "SIN CHOQUES", "proyectos revisados a fondo sin choques confirmados", PAL.live],
    ];
    const top = 368;
    const cw = (W - 2 * M) / cells.length;
    ctx.fillStyle = PAL.hair2;
    ctx.fillRect(M, top, W - 2 * M, 1);
    ctx.fillRect(M, top + 156, W - 2 * M, 1);
    cells.forEach(([v, k, s, tone], i) => {
      const x = M + i * cw + (i ? 20 : 0);
      if (i) {
        ctx.fillStyle = PAL.hair;
        ctx.fillRect(M + i * cw, top + 1, 1, 155);
      }
      ctx.font = `500 11.5px ${F.mono}`;
      spacing(ctx, 1.2);
      ctx.fillStyle = PAL.mute;
      ctx.fillText(fit(ctx, k, cw - 28), x, top + 30);
      spacing(ctx, 0);
      ctx.font = `450 54px ${F.serif}`;
      ctx.fillStyle = tone;
      ctx.fillText(v, x, top + 92);
      ctx.font = `400 13px ${F.sans}`;
      ctx.fillStyle = PAL.ink2;
      wrap(ctx, s, cw - 28, 2).lines.forEach((l, j) => {
        ctx.fillText(l, x, top + 120 + j * 17);
      });
    });

    ctx.fillStyle = PAL.ink;
    ctx.fillRect(M, 556, W - 2 * M, 1);
    ctx.font = `600 22px ${F.serif}`;
    ctx.fillText("leyes-pe", M, 594);
    const bw = ctx.measureText("leyes-pe").width;
    ctx.font = `500 13px ${F.mono}`;
    ctx.fillStyle = PAL.ink2;
    ctx.fillText("leyes-pe.crafter.ing/congreso", M + bw + 16, 593);
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(`Fuentes: SPLey v3.5.0 + SPIJ · Corte ${d.meta.corteCorto}`, W - M, 593);
    ctx.textAlign = "start";
    return cv;
  }

  async function onPNG(btn) {
    btn.disabled = true;
    try {
      await ready;
      const f = byId.get(btn.dataset.f);
      if (!f) throw new Error("ficha");
      const cv = await renderCard(f, 1);
      const blob = await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `leyes-pe-congreso-${f.sides[0].bill.id}-${f.id.toLowerCase()}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("PNG de 1200 × 675 descargado.");
    } catch {
      toast("No se pudo generar el PNG.");
    } finally {
      btn.disabled = false;
    }
  }

  document.addEventListener("click", (ev) => {
    const copy = ev.target.closest(".cg-copy");
    if (copy) {
      onCopy(copy);
      return;
    }
    const png = ev.target.closest(".cg-png");
    if (png) onPNG(png);
  });

  window.leyesCongreso = {
    ready: () => ready.then(() => true),
    png: async (id, scale = 1) => {
      await ready;
      const f = byId.get(id);
      if (!f) throw new Error(`unknown finding ${id}`);
      return (await renderCard(f, scale)).toDataURL("image/png");
    },
    og: async (scale = 1) => (await renderOG(scale)).toDataURL("image/png"),
    state: () => ({ ...S, shown: cards.filter((c) => !c.hidden).map((c) => c.id) }),
  };

  readParams(new URLSearchParams(location.search));
  render({ animate: false });
  if (S.id || S.pl) {
    requestAnimationFrame(() => focusTarget());
  } else if (location.hash) {
    markHash();
  }
})();
