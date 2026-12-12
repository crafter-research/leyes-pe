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
  const FILTERS = ["camara", "estado", "bancada", "cat", "sev", "ley", "seg"];
  const ORDER = [...FILTERS, "q", "pl", "id"];
  const PL_RE = /^\d{5}-\d{4}-\d{4}-[A-Z]{1,3}$/;
  const ID_RE = /^[A-Z0-9_]{3,40}$/;

  const els = {
    form: $("#cg-filters"),
    hall: $("#hallazgos"),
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
  const S = { camara: "", estado: "", bancada: "", cat: "", sev: "", ley: "", seg: "", q: "", pl: "", id: "" };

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
    const ley = S.ley && els.sel.ley ? Array.from(els.sel.ley.options).find((o) => o.value === S.ley) : null;
    const scope = (S.pl ? ` · expediente ${S.pl}` : "") + (ley ? ` · ${ley.dataset.label}` : "");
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
    const anchor = els.hall || els.form;
    if (S.id) {
      const card = document.getElementById(S.id);
      if (!card) return;
      mark(card);
      if (!card.hasAttribute("tabindex")) card.setAttribute("tabindex", "-1");
      card.focus({ preventScroll: true });
      scrollTo(card);
      return;
    }
    if (S.ley && !S.pl) {
      for (const x of $$(".is-target")) x.classList.remove("is-target");
      if (anchor) scrollTo(anchor);
      return;
    }
    if (S.pl) {
      const first = cards.find((c) => !c.hidden);
      if (first) {
        for (const x of $$(".is-target")) x.classList.remove("is-target");
        scrollTo(anchor || first);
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
        scrollTo(anchor || row);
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
    const text = f.observacion || f.cite || "";
    const ok = await copyText(text);
    flash(btn, ok ? "Observación copiada" : "Copie la observación abajo", ok);
    toast(ok ? "Observación técnica copiada al portapapeles." : "El navegador bloqueó el portapapeles: la observación quedó seleccionada abajo.");
    if (ok) return;
    const host = btn.closest(".cg-foot, .cg-lead-foot") || btn.parentElement;
    let box = host.nextElementSibling;
    if (!box?.classList.contains("cg-fallback")) {
      box = document.createElement("textarea");
      box.className = "cg-fallback";
      box.readOnly = true;
      box.rows = 10;
      box.setAttribute("aria-label", "Observación técnica para copiar");
      host.after(box);
    }
    box.value = text;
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
      `500 13px ${F.sans}`,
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
    const right = `#${f.n} · ${f.id}`;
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
    const src = "Fuentes: Congreso (SPLey) y SPIJ · leyes-pe.crafter.ing/congreso";
    ctx.fillText(src, W - M, 650);
    const sw = ctx.measureText(src).width;
    ctx.textAlign = "start";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(fit(ctx, `Acuerdo ${f.agreement} · ${f.models.join(" + ")}${corte}`, W - 2 * M - sw - 24), M, 650);
    return cv;
  }

  /* collision map: one layout feeds the hero SVG, the 1200x675 PNG and the 1200x630 social image */

  const SVGNS = "http://www.w3.org/2000/svg";
  const NUM = new Intl.NumberFormat("en-US");
  const nWord = (n, one, many) => `${NUM.format(n)} ${n === 1 ? one : many}`;
  const MAP_PAL = { ...PAL, amber: "#9a6324", cell: "#d6d2c9" };
  const MAP_T = {
    hero: {
      shelf: 9.5, ls: 0.9, shortPen: 0.5, pmin: 3, pmax: 7, bar: 0.6, barH: 30, flagUp: 3, flagDown: 11, gmin: 14, lead: 8,
      chip: 10.5, chipH: 19, chipPad: 6, chipGap: 5, pill: 10.5, pillH: 24, num: 15, line: 12.5,
      pillPad: 7, pillGap: 6, cap: 62, port: 3.2, arc: 1.5, curve: [84, 140, 0.24],
    },
    narrow: {
      shelf: 8.5, ls: 0.7, shortPen: 0.5, pmin: 2, pmax: 6, bar: 0.62, barH: 24, flagUp: 3, flagDown: 9, gmin: 8, lead: 8,
      chip: 10, chipH: 20, chipPad: 5, chipGap: 4, pill: 10, pillH: 24, num: 14, line: 12,
      pillPad: 6, pillGap: 5, cap: 56, port: 3, arc: 1.4, curve: [84, 120, 0.28],
    },
    png: {
      shelf: 12, ls: 1.2, shortPen: 1.1, pmin: 4, pmax: 12, bar: 0.58, barH: 40, flagUp: 4, flagDown: 16, gmin: 24, lead: 10,
      chip: 13, chipH: 26, chipPad: 8, chipGap: 8, pill: 14, pillH: 32, num: 20, line: 16,
      pillPad: 11, pillGap: 10, cap: 220, port: 4.5, arc: 2, curve: [60, 400, 0],
    },
    og: {
      shelf: 13, ls: 1.3, shortPen: 1.1, pmin: 4, pmax: 12, bar: 0.58, barH: 34, flagUp: 4, flagDown: 14, gmin: 26, lead: 10,
      chip: 15, chipH: 29, chipPad: 9, chipGap: 9, pill: 16, pillH: 36, num: 22, line: 18,
      pillPad: 12, pillGap: 11, cap: 240, port: 5, arc: 2.4, curve: [60, 400, 0],
    },
  };

  const shortPl = (id) => {
    const p = String(id).split("-");
    return p[3] === "CD" ? p[0] : `${p[0]}-${p[3]}`;
  };
  const estadoShort = (s) => String(s).replace(/^En /, "").replace(/^./, (c) => c.toUpperCase());

  function mapModel(d) {
    const tone = d.labels.tone || {};
    const billBy = new Map(d.bills.map((b) => [b.id, b]));
    const arcs = d.findings.map((f) => ({
      id: f.id,
      n: f.n,
      cat: f.cat,
      catLabel: f.catLabel,
      sev: f.sev,
      sevLabel: f.sevLabel,
      tone: tone[f.cat] === "amber" ? "amber" : "alert",
      title: f.title,
      pls: f.pls,
      law: f.law,
    }));
    const flagged = new Map();
    const norms = new Map();
    for (const a of arcs) {
      for (const pl of a.pls) {
        let fb = flagged.get(pl);
        if (!fb) {
          fb = { id: pl, bill: billBy.get(pl), arcs: [], tone: "amber" };
          flagged.set(pl, fb);
        }
        fb.arcs.push(a);
        if (a.tone === "alert") fb.tone = "alert";
      }
      let nm = norms.get(a.law.id);
      if (!nm) {
        nm = { id: a.law.id, short: a.law.short || a.law.abbr, name: a.law.name, spij: a.law.spij, arcs: [], bills: new Set() };
        norms.set(a.law.id, nm);
      }
      nm.arcs.push(a);
      for (const pl of a.pls) nm.bills.add(pl);
    }
    const tiers = d.labels.tier || {};
    const keys = Object.keys(tiers).filter((k) => k in d.stats.tiers);
    const shelves = (keys.length === Object.keys(d.stats.tiers).length ? keys : Object.keys(d.stats.tiers)).map((k) => ({
      key: k,
      label: tiers[k]?.label || k,
      short: tiers[k]?.short || tiers[k]?.label || k,
      bills: d.bills.filter((b) => b.tier === k),
    }));
    return {
      d,
      arcs,
      arcBy: new Map(arcs.map((a) => [a.id, a])),
      flagged,
      norms: [...norms.values()],
      normBy: norms,
      billBy,
      shelves,
    };
  }

  let measureCtx = null;
  function measure(font, text, ls = 0) {
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    if ("letterSpacing" in measureCtx) {
      measureCtx.letterSpacing = `${ls}px`;
      return measureCtx.measureText(text).width;
    }
    return measureCtx.measureText(text).width + ls * String(text).length;
  }

  function pack(items, W, gap) {
    const n = items.length;
    if (!n) return [];
    const off = [];
    let acc = 0;
    for (const it of items) {
      off.push(acc);
      acc += it.w + gap;
    }
    const span = acc - gap;
    const upper = Math.max(0, W - span);
    const blocks = [];
    items.forEach((it, i) => {
      blocks.push({ sum: it.x - it.w / 2 - off[i], cnt: 1 });
      while (blocks.length > 1) {
        const b = blocks[blocks.length - 1];
        const a = blocks[blocks.length - 2];
        if (a.sum / a.cnt <= b.sum / b.cnt) break;
        a.sum += b.sum;
        a.cnt += b.cnt;
        blocks.pop();
      }
    });
    const out = [];
    let i = 0;
    for (const b of blocks) {
      const y = Math.min(upper, Math.max(0, b.sum / b.cnt));
      for (let k = 0; k < b.cnt; k += 1, i += 1) out.push(y + off[i] + items[i].w / 2);
    }
    return out;
  }

  function wrap2(text, font, cap) {
    const full = measure(font, text);
    const words = String(text).split(" ");
    if (full <= cap || words.length < 2) return { lines: [text], w: full };
    let best = null;
    for (let k = 1; k < words.length; k += 1) {
      const a = words.slice(0, k).join(" ");
      const b = words.slice(k).join(" ");
      const w = Math.max(measure(font, a), measure(font, b));
      if (!best || w < best.w) best = { lines: [a, b], w };
    }
    return best;
  }

  function shelfFits(M, W, T, F) {
    const f = `500 ${T.shelf}px ${F.mono}`;
    const need = M.shelves.reduce((a, s) => {
      const lab = Math.min(measure(f, s.label.toUpperCase(), T.ls), measure(f, s.short.toUpperCase(), T.ls));
      return a + Math.max(lab, s.bills.length * T.pmin - 1);
    }, 0);
    return need + T.gmin * (M.shelves.length - 1) <= W;
  }

  function mapLayout(M, W, T0, F, opt = {}) {
    let T = T0;
    for (const k of [1, 0.9, 0.82, 0.74]) {
      T = k === 1 ? T0 : { ...T0, shelf: T0.shelf * k, ls: T0.ls * k, chip: T0.chip * Math.max(0.86, k), chipPad: T0.chipPad * k };
      if (shelfFits(M, W, T, F)) break;
    }
    const fShelf = `500 ${T.shelf}px ${F.mono}`;
    const barOf = (p) => Math.max(1, Math.round(p * T.bar));
    const cnt = (s) => NUM.format(s.bills.length);
    const headW = (s, key, stack) => {
      const lab = measure(fShelf, s[key].toUpperCase(), T.ls);
      const num = measure(fShelf, cnt(s), T.ls);
      return stack ? Math.max(lab, num) : lab + measure(fShelf, " ", T.ls) + num;
    };
    const nSeg = M.shelves.length;

    let best = null;
    for (const stack of [false, true]) {
      for (const key of ["label", "short"]) {
        const heads = M.shelves.map((s) => headW(s, key, stack));
        const need = (p) =>
          M.shelves.reduce((a, s, i) => a + Math.max(s.bills.length * p - (p - barOf(p)), heads[i]), 0) + T.gmin * (nSeg - 1);
        let p = T.pmax;
        while (p >= T.pmin && need(p) > W) p -= 1;
        if (p < T.pmin) continue;
        const score = p - (key === "short" ? T.shortPen : 0) - (stack ? 1.2 : 0);
        if (!best || score > best.score) best = { score, p, heads, key, stack };
      }
    }
    if (!best) throw new Error("map: no tick layout fits");

    const { p, heads, key, stack } = best;
    const bw = barOf(p);
    const widths = M.shelves.map((s, i) => Math.max(s.bills.length * p - (p - bw), heads[i]));
    const sum = widths.reduce((a, b) => a + b, 0);
    const sgap = Math.floor(Math.min((W - sum) / Math.max(1, nSeg - 1), Math.max(T.gmin, p * 4)));
    let x = Math.round((W - sum - sgap * (nSeg - 1)) / 2);
    const lineH = Math.round(T.shelf * 1.4);
    const headH = stack ? lineH * 2 : lineH;
    const ruleY = headH + 4;
    const order = opt.order || new Map();

    const bars = [];
    const shelves = M.shelves.map((sh, i) => {
      const n = sh.bills.length;
      const x0 = x;
      x += widths[i] + sgap;
      const flags = sh.bills.filter((b) => M.flagged.has(b.id));
      flags.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      const slot = new Array(n).fill(null);
      for (let j = 0; j < flags.length; j += 1) {
        let at = Math.round(((j + 0.5) * n) / flags.length - 0.5);
        while (slot[at]) at = (at + 1) % n;
        slot[at] = { b: flags[j], kind: "flag" };
      }
      const rest = [
        ...sh.bills.filter((b) => !M.flagged.has(b.id) && b.review === "clean"),
        ...sh.bills.filter((b) => !M.flagged.has(b.id) && b.review !== "clean"),
      ];
      let ri = 0;
      for (let j = 0; j < n; j += 1) {
        if (slot[j]) continue;
        const b = rest[ri];
        ri += 1;
        slot[j] = { b, kind: b.review === "clean" ? "clean" : "scan" };
      }
      for (let j = 0; j < n; j += 1) {
        const fb = M.flagged.get(slot[j].b.id);
        bars.push({ b: slot[j].b, kind: slot[j].kind, tone: fb ? fb.tone : "", shelf: sh.key, x: x0 + j * p, w: bw, p });
      }
      return { key: sh.key, label: sh[key], n, count: cnt(sh), x: x0, w: widths[i], stack, lineH, ruleY };
    });

    const flagBars = bars.filter((c) => c.kind === "flag").sort((a, b) => a.x - b.x);
    let chipZ = T.chip;
    let chipW = [];
    let chipFit = false;
    for (const z of [T.chip, T.chip - 0.5, T.chip - 1, T.chip - 1.5]) {
      chipW = flagBars.map((c) => measure(`500 ${z}px ${F.mono}`, shortPl(c.b.id)) + 2 * T.chipPad);
      if (chipW.reduce((a, b) => a + b, 0) + T.chipGap * (chipW.length - 1) <= W) {
        chipZ = z;
        chipFit = true;
        break;
      }
    }
    const chipRows = chipFit ? 1 : 2;
    const chips = flagBars.map((c, i) => ({
      id: c.b.id,
      fb: M.flagged.get(c.b.id),
      bar: c,
      label: shortPl(c.b.id),
      w: Math.round(chipW[i]),
      x: c.x + c.w / 2,
      row: chipRows === 1 ? 0 : i % 2,
    }));
    for (let r = 0; r < chipRows; r += 1) {
      const row = chips.filter((c) => c.row === r);
      const xs = pack(row, W, T.chipGap);
      for (let i = 0; i < row.length; i += 1) {
        const c = row[i];
        c.cx = Math.abs(xs[i] - c.x) < 2 ? c.x : Math.round(xs[i] * 2) / 2;
      }
    }
    const chipTop = ruleY + Math.round(T.chipH * 0.5);
    for (const c of chips) {
      c.l = Math.round(c.cx - c.w / 2);
      c.t = chipTop + c.row * (T.chipH + 6);
      c.h = T.chipH;
    }
    const chipBottom = chipTop + chipRows * T.chipH + (chipRows - 1) * 6;
    const maxDx = Math.max(0, ...chips.map((c) => Math.abs(c.cx - c.x)));
    const lead = Math.round(Math.min(26, Math.max(T.lead, maxDx * 0.4)));
    const barTop = chipBottom + lead + T.flagUp;
    for (const c of bars) {
      if (c.kind === "flag") {
        c.y = barTop - T.flagUp;
        c.h = T.barH + T.flagUp + T.flagDown;
      } else {
        c.y = barTop;
        c.h = T.barH;
      }
    }
    const tipY = barTop + T.barH + T.flagDown;
    const base = tipY;
    const chipBy = new Map(chips.map((c) => [c.id, c]));

    const bary = (nm) => {
      let sx = 0;
      let k = 0;
      for (const a of nm.arcs) {
        for (const pl of a.pls) {
          const c = chipBy.get(pl);
          if (c) {
            sx += c.x;
            k += 1;
          }
        }
      }
      return k ? sx / k : W / 2;
    };
    const norms = M.norms
      .map((nm) => ({ nm, bx: bary(nm) }))
      .sort((a, b) => a.bx - b.bx || b.nm.arcs.length - a.nm.arcs.length || a.nm.id.localeCompare(b.nm.id));

    const pillSpec = (nm, style, z) => {
      const fName = `500 ${z}px ${F.sans}`;
      const fCnt = `500 ${z}px ${F.mono}`;
      const n = nm.arcs.length;
      if (style === "A") {
        const nw = measure(fName, nm.short);
        const cw = measure(fCnt, ` · ${n}`);
        return { style, z, lines: [nm.short], w: Math.ceil(nw + cw + 2 * T.pillPad), h: T.pillH, nw };
      }
      const fNum = `500 ${T.num * (z / T.pill)}px ${F.serif}`;
      const wr = wrap2(nm.short, fName, T.cap * (z / T.pill));
      const w = Math.max(measure(fNum, String(n)), wr.w);
      return { style, z, lines: wr.lines, w: Math.ceil(w + 2 * T.pillPad), nw: wr.w };
    };
    const portSpan = (nm) => (nm.arcs.length - 1) * T.port;
    const fitRow = (ws, gap) => ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1) <= W * 0.97;

    let plan = null;
    for (const z of [T.pill, T.pill * 0.94, T.pill * 0.88]) {
      for (const style of ["A", "C"]) {
        const specs = norms.map((o) => pillSpec(o.nm, style, z));
        if (fitRow(specs.map((sp) => sp.w), T.pillGap)) {
          plan = { rows: 1, specs, style, z };
          break;
        }
      }
      if (plan) break;
    }
    if (!plan) {
      for (const z of [T.pill, T.pill * 0.94, T.pill * 0.88]) {
        for (const style of ["C", "A"]) {
          const specs = norms.map((o) => pillSpec(o.nm, style, z));
          const n = norms.length;
          let pick = null;
          for (let mask = 1; mask < 1 << n; mask += 1) {
            if (mask & (mask >> 1)) continue;
            const low = (i) => (mask >> i) & 1;
            const top = specs.map((sp, i) => (low(i) ? portSpan(norms[i].nm) + 2 : sp.w));
            const bot = specs.filter((_, i) => low(i)).map((sp) => sp.w);
            if (!fitRow(top, T.pillGap) || !fitRow(bot, T.pillGap)) continue;
            let cost = 0;
            for (let i = 0; i < n; i += 1) if (low(i)) cost += norms[i].nm.arcs.length * 10 + 1;
            if (!pick || cost < pick.cost) pick = { cost, mask };
          }
          if (pick) {
            plan = { rows: 2, specs, style, z, low: (i) => (pick.mask >> i) & 1 };
            break;
          }
        }
        if (plan) break;
      }
    }
    if (!plan) throw new Error("map: no norm layout fits");

    const lineN = Math.max(...plan.specs.map((sp) => sp.lines.length));
    const zr = plan.z / T.pill;
    const pillH =
      plan.style === "A"
        ? Math.round(T.pillH * Math.max(0.9, zr))
        : Math.round(T.pillPad * 0.9 + T.num * zr + 3 + lineN * T.line * zr + T.pillPad * 0.8);
    const pills = norms.map((o, i) => ({
      id: o.nm.id,
      nm: o.nm,
      spec: plan.specs[i],
      w: plan.specs[i].w,
      h: pillH,
      x: o.bx,
      row: plan.rows === 1 ? 0 : plan.low(i),
    }));
    if (plan.rows === 1) {
      const xs = pack(pills, W, T.pillGap);
      pills.forEach((pl, i) => {
        pl.cx = xs[i];
        pl.px = xs[i];
      });
    } else {
      const seq = pills.map((pl) => (pl.row === 0 ? pl : { x: pl.x, w: portSpan(pl.nm) + 2, ref: pl }));
      const xs = pack(seq, W, T.pillGap);
      seq.forEach((it, i) => {
        if (it.ref) it.ref.px = xs[i];
        else {
          it.cx = xs[i];
          it.px = xs[i];
        }
      });
      const low = pills.filter((pl) => pl.row === 1);
      const lx = pack(
        low.map((pl) => ({ x: pl.px, w: pl.w })),
        W,
        T.pillGap,
      );
      low.forEach((pl, i) => {
        const half = pl.w / 2 - portSpan(pl.nm) / 2 - 4;
        const cx = Math.min(pl.px + half, Math.max(pl.px - half, lx[i]));
        pl.cx = Math.min(W - pl.w / 2, Math.max(pl.w / 2, cx));
      });
    }

    const fixedTop = base;
    const pillsH = plan.rows === 1 ? pillH : pillH * 2 + 10;
    let curveH;
    if (opt.H) curveH = Math.max(T.curve[0], opt.H - fixedTop - pillsH - 2);
    else curveH = Math.round(Math.min(T.curve[1], Math.max(T.curve[0], W * T.curve[2])));
    const pillTop = fixedTop + curveH;
    for (const pl of pills) {
      pl.l = Math.round(pl.cx - pl.w / 2);
      pl.t = pillTop + pl.row * (pillH + 10);
    }
    const H = opt.H || pillTop + pillsH + 2;
    const pillBy = new Map(pills.map((pl) => [pl.id, pl]));

    const srcPort = new Map();
    for (const c of chips) {
      for (const a of c.fb.arcs) srcPort.set(`${a.id}|${c.id}`, c.x);
    }
    const dstPort = new Map();
    for (const pl of pills) {
      const list = pl.nm.arcs
        .map((a) => {
          const xs = a.pls.map((b) => srcPort.get(`${a.id}|${b}`));
          return { a, sx: xs.reduce((u, v) => u + v, 0) / xs.length };
        })
        .sort((u, v) => u.sx - v.sx);
      const k = list.length;
      const step = pl.row === 0 ? Math.min(T.port * 2, k > 1 ? (pl.w - 16) / (k - 1) : 0) : T.port;
      const span = (k - 1) * step;
      for (let i = 0; i < k; i += 1) dstPort.set(list[i].a.id, k > 1 ? pl.px - span / 2 + step * i : pl.px);
    }
    const topOf = pillTop;
    const arcs = M.arcs.map((a) => {
      const pl = pillBy.get(a.law.id);
      const x2 = dstPort.get(a.id);
      const segs = a.pls.map((b) => {
        const y1 = chipBy.get(b).bar.y + chipBy.get(b).bar.h;
        const y2 = pl.row === 0 ? pl.t : topOf - 3;
        return { x1: srcPort.get(`${a.id}|${b}`), y1, x2, y2, yEnd: pl.t };
      });
      return { a, pl, segs };
    });

    return {
      W,
      H,
      T,
      F,
      p,
      bw,
      base,
      shelves,
      bars,
      chips,
      chipZ,
      pills,
      plan,
      arcs,
      fShelf,
      chipBy,
      pillBy,
    };
  }

  function mapOrder(M, W, T, F, opt) {
    let L = mapLayout(M, W, T, F, opt);
    for (let it = 0; it < 2; it += 1) {
      const order = new Map();
      for (const c of L.chips) {
        let sx = 0;
        for (const a of c.fb.arcs) sx += L.pillBy.get(a.law.id).px;
        order.set(c.id, sx / c.fb.arcs.length);
      }
      L = mapLayout(M, W, T, F, { ...opt, order });
    }
    return L;
  }

  const segD = (sg) => {
    const r = (v) => Math.round(v * 10) / 10;
    const k = (sg.y2 - sg.y1) * 0.5;
    let d = `M${r(sg.x1)} ${r(sg.y1)}C${r(sg.x1)} ${r(sg.y1 + k)} ${r(sg.x2)} ${r(sg.y2 - k)} ${r(sg.x2)} ${r(sg.y2)}`;
    if (sg.yEnd > sg.y2 + 0.5) d += `L${r(sg.x2)} ${r(sg.yEnd)}`;
    return d;
  };

  function leadG(c) {
    const y1 = c.t + c.h;
    const y2 = c.bar.y;
    return { x1: c.cx, y1, x2: c.bar.x + c.bar.w / 2, y2, k: (y2 - y1) * 0.55 };
  }

  function shelfRuns(L, sh) {
    const T = L.T;
    const y = sh.lineH - Math.round(T.shelf * 0.35);
    const lab = sh.label.toUpperCase();
    if (sh.stack) {
      return [
        { t: lab, cls: "k", x: sh.x, y },
        { t: sh.count, cls: "n", x: sh.x, y: y + sh.lineH },
      ];
    }
    return [
      { t: lab, cls: "k", x: sh.x, y },
      { t: sh.count, cls: "n", x: sh.x + measure(L.fShelf, `${lab} `, T.ls), y },
    ];
  }

  function pillRuns(L, pl) {
    const { T, F } = L;
    const sp = pl.spec;
    const zr = sp.z / T.pill;
    const fName = `500 ${sp.z}px ${F.sans}`;
    const fCnt = `500 ${sp.z}px ${F.mono}`;
    const n = String(pl.nm.arcs.length);
    if (sp.style === "A") {
      const cw = measure(fCnt, ` · ${n}`);
      const x0 = pl.cx - (sp.nw + cw) / 2;
      const y = pl.t + pl.h / 2 + sp.z * 0.38 + 1;
      return [
        { t: pl.nm.short, cls: "name", font: fName, z: sp.z, fam: "sans", x: x0, y },
        { t: ` · ${n}`, cls: "cnt", font: fCnt, z: sp.z, fam: "mono", x: x0 + sp.nw, y },
      ];
    }
    const zn = T.num * zr;
    const yNum = pl.t + T.pillPad * 0.9 + zn * 0.78 + 2;
    const runs = [{ t: n, cls: "num", font: `500 ${zn}px ${F.serif}`, z: zn, fam: "serif", x: pl.cx, y: yNum, mid: true }];
    sp.lines.forEach((ln, i) => {
      runs.push({
        t: ln,
        cls: "name",
        font: fName,
        z: sp.z,
        fam: "sans",
        x: pl.cx,
        y: yNum + 3 + (i + 1) * T.line * zr - T.line * zr * 0.18,
        mid: true,
      });
    });
    return runs;
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    if (text != null) el.textContent = text;
    return el;
  }

  const r1 = (v) => Math.round(v * 10) / 10;

  function billLabel(M, id) {
    const fb = M.flagged.get(id);
    const b = fb.bill;
    return `Expediente ${id}, ${b.camara}, ${b.estadoLabel}: ${nWord(fb.arcs.length, "choque verificado", "choques verificados")}. Filtrar sus hallazgos.`;
  }

  function mapSVG(svg, L, M) {
    const { T } = L;
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`);
    svg.setAttribute("width", String(L.W));
    svg.setAttribute("height", String(L.H));
    svg.style.setProperty("--cgm-arc", `${T.arc}px`);
    const bands = [[], [], [], []];
    const link = (kind, id, href, label, x, band) => {
      const a = svgEl("a", {
        class: `cgm-i cgm-${kind}`,
        href,
        "data-key": `${kind[0] === "a" ? "f" : kind[0]}:${id}`,
        "data-x": r1(x),
        tabindex: "-1",
        "aria-label": label,
      });
      bands[band].push(a);
      return a;
    };

    const gS = svgEl("g", { class: "cgm-shelves", "aria-hidden": "true" });
    for (const sh of L.shelves) {
      for (const run of shelfRuns(L, sh)) {
        gS.append(
          svgEl(
            "text",
            { class: `cgm-shelf-${run.cls}`, x: r1(run.x), y: r1(run.y), "font-size": T.shelf, "letter-spacing": T.ls },
            run.t,
          ),
        );
      }
    }
    for (const sh of L.shelves) {
      gS.append(svgEl("rect", { class: "cgm-rule", x: sh.x, y: sh.ruleY, width: sh.w, height: 1 }));
    }
    const rx = Math.min(1.5, L.bw / 2);
    for (const c of L.bars) {
      if (c.kind === "scan") gS.append(svgEl("rect", { class: "cgm-bar cgm-bar--scan", x: c.x, y: c.y, width: c.w, height: c.h, rx }));
    }
    svg.append(gS);

    const gC = svgEl("g", { class: "cgm-cleans" });
    for (const c of L.bars) {
      if (c.kind !== "clean") continue;
      const b = c.b;
      const a = link(
        "clean",
        b.id,
        `#exp-${b.id}`,
        `Expediente ${b.id}, ${b.camara}, ${b.estadoLabel}: revisado a fondo sin choques confirmados. Ver la revisión.`,
        c.x + c.w / 2,
        0,
      );
      const pad = (c.p - c.w) / 2;
      a.append(svgEl("rect", { class: "cgm-hit", x: c.x - pad, y: c.y - 8, width: c.p, height: c.h + 16 }));
      a.append(svgEl("rect", { class: "cgm-bar cgm-bar--clean", x: c.x, y: c.y, width: c.w, height: c.h, rx }));
      gC.append(a);
    }
    svg.append(gC);

    const gA = svgEl("g", { class: "cgm-arcs" });
    for (const A of L.arcs) {
      const a = A.a;
      const d = A.segs.map(segD).join("");
      const sg = A.segs[0];
      const el = link(
        "arc",
        a.id,
        `/congreso?id=${encodeURIComponent(a.id)}`,
        `#${a.n}, ${a.catLabel}, severidad ${a.sevLabel.toLowerCase()}: ${a.title}. ${a.pls.map(shortPl).join(" y ")} frente a ${a.law.short}, ${a.law.artLabel}. Abrir la ficha.`,
        (sg.x1 + sg.x2) / 2,
        2,
      );
      el.classList.add(`cgm-arc--${a.tone}`);
      el.append(svgEl("path", { class: "cgm-arc-hit", d }));
      el.append(svgEl("path", { class: "cgm-arc-line", d }));
      gA.append(el);
    }
    svg.append(gA);

    const gB = svgEl("g", { class: "cgm-bills" });
    for (const c of L.chips) {
      const el = link("bill", c.id, `/congreso?pl=${encodeURIComponent(c.id)}`, billLabel(M, c.id), c.cx, 1);
      el.classList.add(`cgm-bill--${c.fb.tone}`);
      const lg = leadG(c);
      const bar = c.bar;
      el.append(svgEl("rect", { class: "cgm-hit", x: bar.x - (bar.p - bar.w) / 2, y: bar.y, width: bar.p, height: bar.h + 4 }));
      el.append(svgEl("rect", { class: `cgm-bar cgm-bar--${c.fb.tone}`, x: bar.x, y: bar.y, width: bar.w, height: bar.h, rx }));
      el.append(
        svgEl("path", {
          class: "cgm-lead",
          d:
            Math.abs(lg.x1 - lg.x2) < 0.5
              ? `M${r1(lg.x1)} ${r1(lg.y1)}V${r1(lg.y2)}`
              : `M${r1(lg.x1)} ${r1(lg.y1)}C${r1(lg.x1)} ${r1(lg.y1 + lg.k)} ${r1(lg.x2)} ${r1(lg.y2 - lg.k)} ${r1(lg.x2)} ${r1(lg.y2)}`,
        }),
      );
      el.append(svgEl("rect", { class: "cgm-hit", x: c.l - 3, y: c.t - 5, width: c.w + 6, height: c.h + 10 }));
      el.append(svgEl("rect", { class: "cgm-chip", x: c.l + 0.5, y: c.t + 0.5, width: c.w - 1, height: c.h - 1, rx: 2 }));
      el.append(
        svgEl(
          "text",
          { class: "cgm-chip-t", x: r1(c.cx), y: r1(c.t + c.h / 2 + L.chipZ * 0.36), "text-anchor": "middle", "font-size": L.chipZ },
          c.label,
        ),
      );
      gB.append(el);
    }
    svg.append(gB);

    const gN = svgEl("g", { class: "cgm-norms" });
    for (const pl of L.pills) {
      const nm = pl.nm;
      const el = link(
        "norm",
        nm.id,
        `/congreso?ley=${encodeURIComponent(nm.id)}`,
        `${nm.name}: ${nWord(nm.arcs.length, "choque", "choques")} en ${nWord(nm.bills.size, "proyecto", "proyectos")}. Filtrar por esta norma.`,
        pl.cx,
        3,
      );
      el.append(svgEl("rect", { class: "cgm-pill", x: pl.l + 0.5, y: pl.t + 0.5, width: pl.w - 1, height: pl.h - 1, rx: 2 }));
      el.append(svgEl("rect", { class: "cgm-pill-top", x: pl.l, y: pl.t, width: pl.w, height: 2 }));
      for (const run of pillRuns(L, pl)) {
        el.append(
          svgEl(
            "text",
            {
              class: `cgm-pill-${run.cls}`,
              x: r1(run.x),
              y: r1(run.y),
              "font-size": r1(run.z),
              "text-anchor": run.mid ? "middle" : null,
            },
            run.t,
          ),
        );
      }
      gN.append(el);
    }
    svg.append(gN);

    for (const b of bands) b.sort((u, v) => Number(u.dataset.x) - Number(v.dataset.x));
    return { bands, items: bands.flat() };
  }

  function hexA(hex, a) {
    const n = Number.parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function paintMap(ctx, L, ox, oy) {
    const P = MAP_PAL;
    const { T, F } = L;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "start";
    ctx.font = L.fShelf;
    spacing(ctx, T.ls);
    for (const sh of L.shelves) {
      for (const run of shelfRuns(L, sh)) {
        ctx.fillStyle = run.cls === "k" ? P.mute : P.ink;
        ctx.fillText(run.t, run.x, run.y);
      }
    }
    spacing(ctx, 0);
    ctx.fillStyle = P.hair2;
    for (const sh of L.shelves) ctx.fillRect(sh.x, sh.ruleY, sh.w, 1);
    const rx = Math.min(1.5, L.bw / 2);
    for (const c of L.bars) {
      ctx.fillStyle =
        c.kind === "scan" ? P.cell : c.kind === "clean" ? P.live : c.tone === "amber" ? P.amber : P.alert;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.x, c.y, c.w, c.h, rx);
      else ctx.rect(c.x, c.y, c.w, c.h);
      ctx.fill();
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = hexA(P.ink2, 0.6);
    for (const c of L.chips) {
      const lg = leadG(c);
      ctx.beginPath();
      ctx.moveTo(lg.x1, lg.y1);
      if (Math.abs(lg.x1 - lg.x2) < 0.5) ctx.lineTo(lg.x2, lg.y2);
      else ctx.bezierCurveTo(lg.x1, lg.y1 + lg.k, lg.x2, lg.y2 - lg.k, lg.x2, lg.y2);
      ctx.stroke();
    }
    ctx.lineWidth = T.arc;
    ctx.lineCap = "round";
    for (const A of L.arcs) {
      ctx.strokeStyle = hexA(A.a.tone === "amber" ? P.amber : P.alert, 0.8);
      ctx.beginPath();
      for (const sg of A.segs) {
        const k = (sg.y2 - sg.y1) * 0.5;
        ctx.moveTo(sg.x1, sg.y1);
        ctx.bezierCurveTo(sg.x1, sg.y1 + k, sg.x2, sg.y2 - k, sg.x2, sg.y2);
        if (sg.yEnd > sg.y2 + 0.5) ctx.lineTo(sg.x2, sg.yEnd);
      }
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    for (const c of L.chips) {
      const tone = c.fb.tone === "amber" ? P.amber : P.alert;
      ctx.fillStyle = P.card;
      ctx.fillRect(c.l, c.t, c.w, c.h);
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1;
      ctx.strokeRect(c.l + 0.5, c.t + 0.5, c.w - 1, c.h - 1);
      ctx.fillStyle = tone;
      ctx.font = `500 ${L.chipZ}px ${F.mono}`;
      ctx.textAlign = "center";
      ctx.fillText(c.label, c.cx, c.t + c.h / 2 + L.chipZ * 0.36);
      ctx.textAlign = "start";
    }
    for (const pl of L.pills) {
      ctx.fillStyle = P.card;
      ctx.fillRect(pl.l, pl.t, pl.w, pl.h);
      ctx.strokeStyle = P.hair2;
      ctx.lineWidth = 1;
      ctx.strokeRect(pl.l + 0.5, pl.t + 0.5, pl.w - 1, pl.h - 1);
      ctx.fillStyle = P.ink;
      ctx.fillRect(pl.l, pl.t, pl.w, 2);
      for (const run of pillRuns(L, pl)) {
        ctx.font = run.font;
        ctx.fillStyle = run.cls === "name" ? P.ink : P.alert;
        ctx.textAlign = run.mid ? "center" : "start";
        ctx.fillText(run.t, run.x, run.y);
      }
      ctx.textAlign = "start";
    }
    ctx.restore();
  }

  function paintLegend(ctx, F, x0, y, z, items) {
    const P = MAP_PAL;
    let x = x0;
    ctx.textBaseline = "middle";
    for (const [kind, text] of items) {
      const sq = Math.round(z * 0.78);
      if (kind === "scan" || kind === "clean") {
        ctx.fillStyle = kind === "scan" ? P.cell : P.live;
        ctx.fillRect(x, Math.round(y - sq / 2), sq, sq);
        x += sq + 7;
      } else if (kind === "flag") {
        ctx.fillStyle = P.alert;
        ctx.fillRect(x, Math.round(y - sq / 2), sq, sq);
        ctx.fillStyle = P.amber;
        ctx.fillRect(x + sq + 2, Math.round(y - sq / 2), sq, sq);
        x += 2 * sq + 9;
      } else {
        ctx.strokeStyle = hexA(P.alert, 0.85);
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x + 1, y - sq / 2);
        ctx.bezierCurveTo(x + 1, y + 2, x + 21, y - 2, x + 21, y + sq / 2);
        ctx.stroke();
        ctx.lineCap = "butt";
        x += 29;
      }
      ctx.font = `400 ${z}px ${F.sans}`;
      ctx.fillStyle = P.ink2;
      ctx.fillText(text, x, y + 0.5);
      x += ctx.measureText(text).width + Math.round(z * 1.6);
    }
    ctx.textBaseline = "alphabetic";
  }

  function legendItems(d, M) {
    const st = d.stats;
    return [
      ["scan", `Escaneados sin alerta (${NUM.format(st.scanned - st.flagged - st.clean)})`],
      ["clean", `Revisados sin choques (${NUM.format(st.clean)})`],
      ["flag", `Con choques (${NUM.format(M.flagged.size)})`],
      ["arc", `Choques verificados (${NUM.format(st.findings)})`],
    ];
  }

  async function renderMapImage(kind, scale = 1) {
    const d = await ready;
    const M = mapModel(d);
    const F = fontVars();
    await fontsReady(F);
    const og = kind === "og";
    const W = 1200;
    const H = og ? 630 : 675;
    const Mg = og ? 64 : 56;
    const inner = W - 2 * Mg;
    const st = d.stats;
    const per = d.meta.periodo;
    const corte = d.meta.corteCorto;
    const nN = M.norms.length;
    const { cv, ctx } = canvas(W, H, scale);
    rules(ctx, Mg, W);

    const ky = og ? 70 : 60;
    ctx.font = `500 ${og ? 14 : 12}px ${F.mono}`;
    spacing(ctx, og ? 1.8 : 1.4);
    ctx.fillStyle = PAL.alert;
    ctx.fillText(og ? `MONITOR LEGISLATIVO BICAMERAL · PERÍODO ${per}` : `MONITOR DEL CONGRESO ${per} · MAPA DE CHOQUES`, Mg, ky);
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(og ? "LEYES-PE" : `CORTE ${corte}`, W - Mg, ky);
    ctx.textAlign = "start";
    spacing(ctx, 0);

    const title = og
      ? `${NUM.format(st.findings)} choques verificados en ${NUM.format(M.flagged.size)} proyectos de ley`
      : `${NUM.format(st.findings)} choques verificados entre ${NUM.format(M.flagged.size)} proyectos de ley y ${NUM.format(nN)} normas vigentes`;
    let tz = og ? 54 : 36;
    for (; tz > 24; tz -= 1) {
      ctx.font = `450 ${tz}px ${F.serif}`;
      spacing(ctx, -tz * 0.018);
      if (ctx.measureText(title).width <= inner) break;
    }
    ctx.fillStyle = PAL.ink;
    const ty = og ? 132 : 104;
    ctx.fillText(title, Mg, ty);
    spacing(ctx, 0);

    const dek = og
      ? `${NUM.format(st.scanned)} proyectos activos de Diputados y Senado frente a la Constitución y las leyes vigentes del SPIJ.`
      : `De los ${NUM.format(st.scanned)} expedientes activos del período ${per}: ${NUM.format(M.flagged.size)} con choques verificados, ${NUM.format(st.clean)} revisados a fondo sin choques y ${NUM.format(st.scanned - st.flagged - st.clean)} escaneados sin alerta.`;
    let dz = og ? 21 : 15.5;
    for (; dz > 12; dz -= 0.5) {
      ctx.font = `400 ${dz}px ${F.sans}`;
      if (ctx.measureText(dek).width <= inner) break;
    }
    ctx.fillStyle = PAL.ink2;
    const dy = og ? 168 : 131;
    ctx.fillText(dek, Mg, dy);

    paintLegend(ctx, F, Mg, og ? 202 : 158, og ? 14 : 12.5, legendItems(d, M));

    const top = og ? 226 : 182;
    const bottom = og ? 548 : 600;
    const L = mapOrder(M, inner, og ? MAP_T.og : MAP_T.png, F, { H: bottom - top });
    paintMap(ctx, L, Mg, top);

    if (og) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(Mg, 568, inner, 1);
      ctx.font = `600 22px ${F.serif}`;
      ctx.fillText("leyes-pe", Mg, 604);
      const bw = ctx.measureText("leyes-pe").width;
      ctx.font = `500 13px ${F.mono}`;
      ctx.fillStyle = PAL.ink2;
      ctx.fillText("leyes-pe.crafter.ing/congreso", Mg + bw + 16, 603);
      const left = Mg + bw + 16 + ctx.measureText("leyes-pe.crafter.ing/congreso").width + 24;
      const long = `Fuentes: Portal de Proyectos de Ley del Congreso (SPLey) y SPIJ · Corte ${corte}`;
      const src = ctx.measureText(long).width <= W - Mg - left ? long : `Fuentes: Congreso (SPLey) y SPIJ · Corte ${corte}`;
      ctx.textAlign = "right";
      ctx.fillStyle = PAL.mute;
      ctx.fillText(src, W - Mg, 603);
      ctx.textAlign = "start";
    } else {
      ctx.fillStyle = PAL.hair2;
      ctx.fillRect(Mg, 622, inner, 1);
      ctx.fillStyle = PAL.ink;
      ctx.font = `600 19px ${F.serif}`;
      ctx.fillText("leyes-pe", Mg, 652);
      const bw = ctx.measureText("leyes-pe").width;
      ctx.font = `500 11.5px ${F.mono}`;
      ctx.fillStyle = PAL.mute;
      ctx.fillText("Información técnica, no es asesoría legal", Mg + bw + 14, 651);
      ctx.textAlign = "right";
      ctx.fillStyle = PAL.ink2;
      ctx.fillText("Fuentes: Portal de Proyectos de Ley del Congreso (SPLey) y SPIJ · leyes-pe.crafter.ing/congreso", W - Mg, 651);
      ctx.textAlign = "start";
    }
    return { cv, L };
  }

  /* collision map: hero figure */

  const map = { fig: $("#mapa-choques"), M: null, L: null, items: [], bands: [[], [], [], []], hot: "", cur: "", w: 0 };

  function applyParams(obj) {
    readParams(new URLSearchParams(obj));
    render({ push: true });
    focusTarget();
  }

  function pulseRow(pl) {
    const row = document.getElementById(`exp-${pl}`);
    if (!row) return;
    const next = `${location.pathname}${location.search}#exp-${pl}`;
    if (`${location.pathname}${location.search}${location.hash}` !== next) history.pushState(null, "", next);
    mark(row);
    row.classList.remove("is-pulse");
    const box = row.getBoundingClientRect();
    const seen = box.top >= 72 && box.bottom <= window.innerHeight;
    if (!seen) row.scrollIntoView({ block: "center", behavior: reduce.matches ? "auto" : "smooth" });
    if (reduce.matches) return;
    let done = false;
    const fire = () => {
      if (done) return;
      done = true;
      void row.offsetWidth;
      row.classList.add("is-pulse");
    };
    if (seen) {
      fire();
      return;
    }
    window.addEventListener("scrollend", fire, { once: true });
    setTimeout(fire, 2500);
  }

  function relatedKeys(key) {
    const i = key.indexOf(":");
    const t = key.slice(0, i);
    const id = key.slice(i + 1);
    const M = map.M;
    const on = new Set([key]);
    if (t === "b") {
      for (const a of M.flagged.get(id)?.arcs || []) {
        on.add(`f:${a.id}`);
        on.add(`n:${a.law.id}`);
      }
    } else if (t === "n") {
      for (const a of M.normBy.get(id)?.arcs || []) {
        on.add(`f:${a.id}`);
        for (const pl of a.pls) on.add(`b:${pl}`);
      }
    } else if (t === "f") {
      const a = M.arcBy.get(id);
      if (a) {
        on.add(`n:${a.law.id}`);
        for (const pl of a.pls) on.add(`b:${pl}`);
      }
    }
    return on;
  }

  function tipLines(key) {
    const i = key.indexOf(":");
    const t = key.slice(0, i);
    const id = key.slice(i + 1);
    const M = map.M;
    if (t === "b") {
      const fb = M.flagged.get(id);
      const b = fb.bill;
      const n = fb.arcs.length;
      return [
        ["k k--alert", `${b.camara} · ${estadoShort(b.estadoLabel)}`],
        ["t", `${id} · ${nWord(n, "choque", "choques")}`],
        ["m", `${b.grupoKind}: ${b.grupo}`],
        ["h", `Clic: filtrar ${n === 1 ? "su hallazgo" : `sus ${n} hallazgos`}`],
      ];
    }
    if (t === "n") {
      const nm = M.normBy.get(id);
      return [
        ["k", `Norma vigente · SPIJ ${nm.spij}`],
        ["t", nm.name],
        ["m", `${nWord(nm.arcs.length, "choque", "choques")} en ${nWord(nm.bills.size, "proyecto", "proyectos")}`],
        ["h", "Clic: filtrar por esta norma"],
      ];
    }
    if (t === "f") {
      const a = M.arcBy.get(id);
      return [
        [`k k--${a.tone}`, `${a.catLabel} · Severidad ${a.sevLabel.toLowerCase()}`],
        ["t", a.title],
        ["m", `${a.pls.map(shortPl).join(" y ")} frente a ${a.law.short}, ${a.law.artLabel}`],
        ["h", `Clic: abrir el hallazgo #${a.n}`],
      ];
    }
    const b = M.billBy.get(id);
    return [
      ["k k--ok", "Revisado a fondo sin choques"],
      ["t", id],
      ["m", `${b.camara} · ${estadoShort(b.estadoLabel)}`],
      ["h", "Clic: ver la revisión"],
    ];
  }

  function initMap() {
    const fig = map.fig;
    if (!fig) return;
    const stage = $(".cgm-stage", fig);
    const svg = $(".cgm-svg", fig);
    const tip = $(".cgm-tip", fig);
    if (!stage || !svg || !tip) return;

    function hideTip() {
      tip.classList.remove("is-on");
      tip.hidden = true;
    }

    function placeTip(el, px, py) {
      const host = stage.getBoundingClientRect();
      let ax;
      let top;
      let bot;
      if (px != null) {
        ax = px - host.left;
        top = py - host.top - 10;
        bot = py - host.top + 10;
      } else {
        const anchor = el.querySelector(".cgm-chip, .cgm-pill, .cgm-bar--clean") || el;
        const r = anchor.getBoundingClientRect();
        if (el.classList.contains("cgm-arc")) {
          const sc = svg.getBoundingClientRect().width / map.L.W;
          const A = map.L.arcs.find((x) => `f:${x.a.id}` === el.dataset.key);
          const sg = A.segs[0];
          ax = ((sg.x1 + sg.x2) / 2) * sc;
          const my = ((sg.y1 + sg.y2) / 2) * sc;
          top = my - 6;
          bot = my + 6;
        } else {
          ax = r.left + r.width / 2 - host.left;
          top = r.top - host.top;
          bot = r.bottom - host.top;
        }
      }
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      const roomAbove = host.top + top - th - 10 > 64;
      const roomBelow = host.top + bot + th + 10 < window.innerHeight;
      let above = px != null ? !roomBelow : (top + bot) / 2 < stage.clientHeight * 0.5;
      if (above && !roomAbove) above = false;
      else if (!above && !roomBelow && roomAbove) above = true;
      const y = above ? top - th - 8 : bot + 8;
      const x = Math.max(0, Math.min(stage.clientWidth - tw, px != null ? ax + 14 : ax - tw / 2));
      tip.style.left = `${Math.round(x)}px`;
      tip.style.top = `${Math.round(y)}px`;
    }

    function showTip(el, px, py) {
      tip.replaceChildren(
        ...tipLines(el.dataset.key).map(([cls, text]) => {
          const p = document.createElement("p");
          p.className = cls
            .split(" ")
            .map((c) => `cgm-tip-${c}`)
            .join(" ");
          p.textContent = text;
          return p;
        }),
      );
      tip.hidden = false;
      placeTip(el, px, py);
      requestAnimationFrame(() => tip.classList.add("is-on"));
    }

    function heat(el, px, py) {
      const key = el ? el.dataset.key : "";
      if (key !== map.hot) {
        map.hot = key;
        const on = key ? relatedKeys(key) : null;
        svg.classList.toggle("is-hot", Boolean(key));
        for (const it of map.items) it.classList.toggle("is-on", Boolean(on?.has(it.dataset.key)));
      }
      if (el) showTip(el, px, py);
      else hideTip();
    }

    function focused() {
      const a = document.activeElement;
      return a && svg.contains(a) && a.classList.contains("cgm-i") ? a : null;
    }

    function setCur(el) {
      for (const it of map.items) it.setAttribute("tabindex", it === el ? "0" : "-1");
      map.cur = el.dataset.key;
    }

    function draw() {
      if (!map.M) return;
      const W = Math.floor(stage.clientWidth);
      if (W < 200) return;
      map.w = W;
      const had = focused()?.dataset.key || "";
      const T = W < 480 ? MAP_T.narrow : MAP_T.hero;
      try {
        map.L = mapOrder(map.M, W, T, fontVars());
      } catch {
        fig.classList.add("is-failed");
        return;
      }
      const r = mapSVG(svg, map.L, map.M);
      map.items = r.items;
      map.bands = r.bands;
      map.hot = "";
      svg.classList.remove("is-hot");
      hideTip();
      const cur = map.items.find((x) => x.dataset.key === map.cur) || r.bands[1][0] || map.items[0];
      if (cur) setCur(cur);
      if (had) map.items.find((x) => x.dataset.key === had)?.focus({ preventScroll: true });
      fig.classList.add("is-ready");
    }

    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
    };

    svg.addEventListener("pointerover", (ev) => {
      if (ev.pointerType && ev.pointerType !== "mouse") return;
      const el = ev.target.closest(".cgm-i");
      if (el) heat(el, el.classList.contains("cgm-arc") ? ev.clientX : null, ev.clientY);
    });
    svg.addEventListener("pointermove", (ev) => {
      if (ev.pointerType !== "mouse" || !map.hot.startsWith("f:")) return;
      const el = ev.target.closest(".cgm-arc");
      if (el && el.dataset.key === map.hot) placeTip(el, ev.clientX, ev.clientY);
    });
    svg.addEventListener("pointerout", (ev) => {
      if (ev.pointerType && ev.pointerType !== "mouse") return;
      const el = ev.target.closest(".cgm-i");
      if (!el || el.contains(ev.relatedTarget)) return;
      if (ev.relatedTarget?.closest?.(".cgm-i")) return;
      heat(focused());
    });
    svg.addEventListener("focusin", (ev) => {
      const el = ev.target.closest(".cgm-i");
      if (!el) return;
      setCur(el);
      heat(el);
    });
    svg.addEventListener("focusout", (ev) => {
      if (!svg.contains(ev.relatedTarget)) heat(null);
    });
    svg.addEventListener("click", (ev) => {
      const el = ev.target.closest(".cgm-i");
      if (!el || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      heat(null);
      const key = el.dataset.key;
      const i = key.indexOf(":");
      const t = key.slice(0, i);
      const id = key.slice(i + 1);
      if (t === "b") applyParams({ pl: id });
      else if (t === "n") applyParams({ ley: id });
      else if (t === "f") applyParams({ id });
      else pulseRow(id);
    });
    svg.addEventListener("keydown", (ev) => {
      const el = ev.target.closest(".cgm-i");
      if (!el) return;
      if (ev.key === " ") {
        ev.preventDefault();
        el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
        return;
      }
      if (ev.key === "Escape") {
        heat(null);
        return;
      }
      const bands = map.bands;
      const bi = bands.findIndex((b) => b.includes(el));
      const band = bands[bi];
      const i = band.indexOf(el);
      let next = null;
      if (ev.key === "ArrowRight") next = band[Math.min(band.length - 1, i + 1)];
      else if (ev.key === "ArrowLeft") next = band[Math.max(0, i - 1)];
      else if (ev.key === "Home") next = band[0];
      else if (ev.key === "End") next = band[band.length - 1];
      else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        const dir = ev.key === "ArrowDown" ? 1 : -1;
        let j = bi + dir;
        while (bands[j] && !bands[j].length) j += dir;
        if (bands[j]) {
          const x = Number(el.dataset.x);
          next = bands[j].reduce((u, v) => (Math.abs(Number(v.dataset.x) - x) < Math.abs(Number(u.dataset.x) - x) ? v : u));
        }
      } else return;
      ev.preventDefault();
      if (next && next !== el) next.focus();
    });

    new ResizeObserver(() => {
      if (Math.floor(stage.clientWidth) !== map.w) schedule();
    }).observe(stage);
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (document.fonts?.ready) document.fonts.ready.then(schedule);

    Promise.all([ready, fontsReady(fontVars())])
      .then(([d]) => {
        map.M = mapModel(d);
        draw();
      })
      .catch(() => fig.classList.add("is-failed"));
  }

  async function onMapPNG(btn) {
    btn.disabled = true;
    try {
      const { cv } = await renderMapImage("png", 1);
      const blob = await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "leyes-pe-congreso-mapa-de-choques.png";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Mapa PNG de 1200 × 675 descargado.");
    } catch {
      toast("No se pudo generar el PNG del mapa.");
    } finally {
      btn.disabled = false;
    }
  }

  initMap();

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
    if (png) {
      onPNG(png);
      return;
    }
    const mpng = ev.target.closest(".cgm-png");
    if (mpng) onMapPNG(mpng);
  });

  window.leyesCongreso = {
    ready: () => ready.then(() => true),
    png: async (id, scale = 1) => {
      await ready;
      const f = byId.get(id);
      if (!f) throw new Error(`unknown finding ${id}`);
      return (await renderCard(f, scale)).toDataURL("image/png");
    },
    og: async (scale = 1) => (await renderMapImage("og", scale)).cv.toDataURL("image/png"),
    mapPng: async (scale = 1) => (await renderMapImage("png", scale)).cv.toDataURL("image/png"),
    map: () => (map.L ? { W: map.L.W, H: map.L.H, style: map.L.plan.style, rows: map.L.plan.rows, chips: map.L.chips.length, arcs: map.L.arcs.length, pills: map.L.pills.length } : null),
    state: () => ({ ...S, shown: cards.filter((c) => !c.hidden).map((c) => c.id) }),
  };

  readParams(new URLSearchParams(location.search));
  render({ animate: false });
  if (S.id || S.pl || S.ley) {
    requestAnimationFrame(() => focusTarget());
  } else if (location.hash) {
    markHash();
  }
})();
