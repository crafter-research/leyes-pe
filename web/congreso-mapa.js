(() => {
  const app = document.getElementById("cgx-app");
  if (!app) return;

  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const fold = (s) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const slug = (s) =>
    fold(s)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const NUM = new Intl.NumberFormat("en-US");
  const nWord = (n, one, many) => `${NUM.format(n)} ${n === 1 ? one : many}`;
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const mobileMQ = matchMedia("(max-width: 860px)");
  const SVGNS = "http://www.w3.org/2000/svg";
  const PL_RE = /^\d{5}-\d{4}-\d{4}-[A-Z]{1,3}$/;
  const ID_RE = /^[A-Z0-9_]{3,40}$/;
  const ORDER = ["escala", "camara", "estado", "bancada", "ley", "pl", "id", "q"];

  const shortPl = (id) => {
    const p = String(id).split("-");
    return p[3] === "CD" ? p[0] : `${p[0]}-${p[3]}`;
  };
  const estadoShort = (s) =>
    String(s)
      .replace(/^En /, "")
      .replace(/^./, (c) => c.toUpperCase());

  async function getJSON(url) {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.json();
  }

  function rafOnce(fn) {
    let id = 0;
    return () => {
      if (id) return;
      id = requestAnimationFrame(() => {
        id = 0;
        fn();
      });
    };
  }

  function restartAnim(el, cls) {
    if (!el || reduceMQ.matches) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* theme toggle (same contract as app.js: localStorage "leyes-theme") */

  function initTheme() {
    const btn = $("#theme-btn");
    if (!btn) return;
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

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("is-on"), 2400);
  }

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

  async function download(cv, name) {
    const blob = await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* canvas: fixed light-paper palette for every PNG, theme tokens for the live census */

  const PAL = {
    paper: "#faf9f6",
    card: "#ffffff",
    ink: "#141413",
    ink2: "#3a3833",
    mute: "#6b675e",
    hair: "#e4e0d8",
    hair2: "#cfc8ba",
    alert: "#9e2a2b",
    amber: "#9a6324",
    live: "#1b5e4a",
    quiet: "#9a958b",
    other: "#dcd8cf",
    pub: "#4b6584",
  };

  function fontVars() {
    const cs = getComputedStyle(root);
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

  function wrapText(ctx, text, maxW, maxLines) {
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
    const r = wrapText(ctx, text, maxW, maxLines);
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

  function paperCanvas(W, H, scale) {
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

  function hexA(hex, a) {
    const n = Number.parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function pngFooter(ctx, F, Mg, W) {
    const inner = W - 2 * Mg;
    ctx.fillStyle = PAL.hair2;
    ctx.fillRect(Mg, 622, inner, 1);
    ctx.fillStyle = PAL.ink;
    ctx.font = `600 19px ${F.serif}`;
    ctx.fillText("leyes-pe", Mg, 652);
    const bw = ctx.measureText("leyes-pe").width;
    ctx.font = `500 11px ${F.mono}`;
    const src = "Fuentes: Portal de Proyectos de Ley del Congreso (SPLey) y SPIJ · leyes-pe.crafter.ing/congreso/mapa";
    const sw = ctx.measureText(src).width;
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.ink2;
    ctx.fillText(src, W - Mg, 651);
    ctx.textAlign = "start";
    const note = "Información técnica, no es asesoría legal";
    const room = inner - bw - 14 - sw - 20;
    if (ctx.measureText(note).width <= room) {
      ctx.fillStyle = PAL.mute;
      ctx.fillText(note, Mg + bw + 14, 651);
    }
  }

  /* 1200x675 press card of one verified collision (same design as /congreso) */

  function column(ctx, F, o, dry = false) {
    const { x, top, w, bottom, label, tone, sub, ref, quote, foot, size } = o;
    const pad = 18;
    const inner = w - 2 * pad;
    if (dry) {
      ctx.font = `600 13.5px ${F.sans}`;
      const refLines = wrapText(ctx, ref, inner, 2).lines.length;
      const lh = Math.round(size * 1.42);
      const y0 = top + 30 + (sub ? 21 : 0) + 24 + refLines * 18 + 10 + size * 0.4;
      const maxLines = Math.max(1, Math.floor((bottom - 16 - 22 - y0) / lh) + 1);
      ctx.font = `italic 400 ${size}px ${F.serif}`;
      return !wrapText(ctx, `“${quote}”`, inner, maxLines).truncated;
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
    const r = wrapText(ctx, ref, inner, 2);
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
    const q = wrapText(ctx, `“${quote}”`, inner, maxLines);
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

  async function renderCard(f, corte, scale = 1) {
    const F = fontVars();
    await fontsReady(F);
    const W = 1200;
    const H = 675;
    const M = 56;
    const { cv, ctx } = paperCanvas(W, H, scale);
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
    const imp = wrapText(ctx, f.impact, W - 2 * M, 2);
    imp.lines.forEach((l, i) => {
      ctx.fillText(l, M, 577 + i * 22);
    });

    ctx.fillStyle = PAL.hair2;
    ctx.fillRect(M, 624, W - 2 * M, 1);
    ctx.font = `500 11.5px ${F.mono}`;
    ctx.fillStyle = PAL.ink2;
    ctx.textAlign = "right";
    const src = "Fuentes: Congreso (SPLey) y SPIJ · leyes-pe.crafter.ing/congreso/mapa";
    ctx.fillText(src, W - M, 650);
    const sw = ctx.measureText(src).width;
    ctx.textAlign = "start";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(fit(ctx, `Acuerdo ${f.agreement} · ${f.models.join(" + ")}${corte ? ` · Corte ${corte}` : ""}`, W - 2 * M - sw - 24), M, 650);
    return cv;
  }

  /* scale 1: 102 activos, collision arcs and SPIJ norms (layout shared with the /congreso hero) */

  const MAP_T = {
    full: {
      shelf: 11, ls: 1.1, shortPen: 0.5, pmin: 4, pmax: 15, bar: 0.52, barH: 64, barHMax: 210, flagUp: 8, flagDown: 26,
      gmin: 30, lead: 12, chip: 12.5, chipH: 26, chipPad: 9, chipGap: 8, pill: 13.5, pillH: 38, num: 22, line: 16,
      pillPad: 13, pillGap: 14, cap: 170, port: 5, arc: 2, curve: [140, 640, 0.3], justify: true,
    },
    hero: {
      shelf: 9.5, ls: 0.9, shortPen: 0.5, pmin: 3, pmax: 8, bar: 0.6, barH: 30, barHMax: 96, flagUp: 4, flagDown: 14,
      gmin: 14, lead: 8, chip: 10.5, chipH: 20, chipPad: 6, chipGap: 5, pill: 11, pillH: 28, num: 16, line: 13,
      pillPad: 8, pillGap: 7, cap: 80, port: 3.4, arc: 1.6, curve: [96, 360, 0.3],
    },
    narrow: {
      shelf: 8.5, ls: 0.7, shortPen: 0.5, pmin: 2, pmax: 6, bar: 0.62, barH: 30, barHMax: 30, flagUp: 3, flagDown: 10,
      gmin: 8, lead: 8, chip: 10, chipH: 20, chipPad: 5, chipGap: 4, pill: 10, pillH: 24, num: 14, line: 12,
      pillPad: 6, pillGap: 5, cap: 56, port: 3, arc: 1.4, curve: [110, 170, 0.42],
    },
    png: {
      shelf: 12, ls: 1.2, shortPen: 1.1, pmin: 4, pmax: 12, bar: 0.58, barH: 40, barHMax: 40, flagUp: 4, flagDown: 16,
      gmin: 24, lead: 10, chip: 13, chipH: 26, chipPad: 8, chipGap: 8, pill: 14, pillH: 32, num: 20, line: 16,
      pillPad: 11, pillGap: 10, cap: 220, port: 4.5, arc: 2, curve: [60, 400, 0],
    },
  };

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
      f,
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
        nm = { id: a.law.id, short: a.law.short || a.law.abbr, name: a.law.name, spij: a.law.spij, url: a.law.url, arcs: [], bills: new Set() };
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
    const normList = [...norms.values()].sort(
      (a, b) => b.arcs.length - a.arcs.length || arcs.indexOf(a.arcs[0]) - arcs.indexOf(b.arcs[0]),
    );
    return { d, arcs, arcBy: new Map(arcs.map((a) => [a.id, a])), flagged, norms: [...norms.values()], normList, normBy: norms, billBy, shelves };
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
    const free = (W - sum) / Math.max(1, nSeg - 1);
    const sgap = T.justify ? free : Math.floor(Math.min(free, Math.max(T.gmin, p * 4)));
    let x = T.justify ? 0 : Math.round((W - sum - sgap * (nSeg - 1)) / 2);
    const lineH = Math.round(T.shelf * 1.4);
    const headH = stack ? lineH * 2 : lineH;
    const ruleY = headH + 4;
    const order = opt.order || new Map();

    const bars = [];
    const shelves = M.shelves.map((sh, i) => {
      const n = sh.bills.length;
      const x0 = Math.round(x);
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
    const base = barTop + T.barH + T.flagDown;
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
        if (fitRow(
          specs.map((sp) => sp.w),
          T.pillGap,
        )) {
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

    const pillsH = plan.rows === 1 ? pillH : pillH * 2 + 10;
    const curveH = opt.H
      ? Math.max(T.curve[0], opt.H - base - pillsH - 2)
      : Math.round(Math.min(T.curve[1], Math.max(T.curve[0], W * T.curve[2])));
    const pillTop = base + curveH;
    for (const pl of pills) {
      pl.l = Math.round(pl.cx - pl.w / 2);
      pl.t = pillTop + pl.row * (pillH + 10);
    }
    const H = Math.max(opt.H || 0, pillTop + pillsH + 2);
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
    const arcs = M.arcs.map((a) => {
      const pl = pillBy.get(a.law.id);
      const x2 = dstPort.get(a.id);
      const segs = a.pls.map((b) => {
        const y1 = chipBy.get(b).bar.y + chipBy.get(b).bar.h;
        const y2 = pl.row === 0 ? pl.t : pillTop - 3;
        return { x1: srcPort.get(`${a.id}|${b}`), y1, x2, y2, yEnd: pl.t };
      });
      return { a, pl, segs };
    });

    return { W, H, T, F, p, bw, base, shelves, bars, chips, chipZ, pills, plan, arcs, fShelf, chipBy, pillBy };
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

  const r1 = (v) => Math.round(v * 10) / 10;

  const segD = (sg) => {
    const k = (sg.y2 - sg.y1) * 0.5;
    let d = `M${r1(sg.x1)} ${r1(sg.y1)}C${r1(sg.x1)} ${r1(sg.y1 + k)} ${r1(sg.x2)} ${r1(sg.y2 - k)} ${r1(sg.x2)} ${r1(sg.y2)}`;
    if (sg.yEnd > sg.y2 + 0.5) d += `L${r1(sg.x2)} ${r1(sg.yEnd)}`;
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
        { t: pl.nm.short, cls: "name", font: fName, z: sp.z, x: x0, y },
        { t: ` · ${n}`, cls: "cnt", font: fCnt, z: sp.z, x: x0 + sp.nw, y },
      ];
    }
    const zn = T.num * zr;
    const yNum = pl.t + T.pillPad * 0.9 + zn * 0.78 + 2;
    const runs = [{ t: n, cls: "num", font: `500 ${zn}px ${F.serif}`, z: zn, x: pl.cx, y: yNum, mid: true }];
    sp.lines.forEach((ln, i) => {
      runs.push({
        t: ln,
        cls: "name",
        font: fName,
        z: sp.z,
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

  function mapSVG(svg, L) {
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
        "data-key": `${kind === "arc" ? "f" : kind[0]}:${id}`,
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
        gS.append(svgEl("text", { class: `cgm-shelf-${run.cls}`, x: r1(run.x), y: r1(run.y), "font-size": T.shelf, "letter-spacing": T.ls }, run.t));
      }
      gS.append(svgEl("rect", { class: "cgm-rule", x: sh.x, y: sh.ruleY, width: sh.w, height: 1 }));
    }
    svg.append(gS);

    const rx = Math.min(1.5, L.bw / 2);
    const markH = Math.max(2, Math.round(T.flagDown * 0.18));
    const gC = svgEl("g", { class: "cgm-bars" });
    for (const c of L.bars) {
      if (c.kind === "flag") continue;
      const b = c.b;
      const clean = c.kind === "clean";
      const what = clean ? "revisado a fondo sin choques confirmados" : b.review === "note" ? "escaneado, con una nota de cita" : "escaneado sin alerta";
      const a = link(
        clean ? "clean" : "scan",
        b.id,
        `/congreso/mapa?pl=${encodeURIComponent(b.id)}`,
        `Expediente ${b.id}, ${b.camara}, ${b.estadoLabel}: ${what}. Abrir la ficha.`,
        c.x + c.w / 2,
        0,
      );
      const pad = (c.p - c.w) / 2;
      a.append(svgEl("rect", { class: "cgm-hit", x: c.x - pad, y: c.y - 8, width: c.p, height: c.h + 16 }));
      a.append(svgEl("rect", { class: `cgm-bar cgm-bar--${clean ? "clean" : "scan"}`, x: c.x, y: c.y, width: c.w, height: c.h, rx }));
      a.append(svgEl("rect", { class: "cgm-mark", x: c.x - pad + 1, y: c.y + c.h + 5, width: Math.max(2, c.p - 2), height: markH }));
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
        `/congreso/mapa?id=${encodeURIComponent(a.id)}`,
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
      const fb = c.fb;
      const b = fb.bill;
      const el = link(
        "bill",
        c.id,
        `/congreso/mapa?pl=${encodeURIComponent(c.id)}`,
        `Expediente ${c.id}, ${b.camara}, ${b.estadoLabel}: ${nWord(fb.arcs.length, "choque verificado", "choques verificados")}. Abrir sus fichas.`,
        c.cx,
        1,
      );
      el.classList.add(`cgm-bill--${fb.tone}`);
      const lg = leadG(c);
      const bar = c.bar;
      el.append(svgEl("rect", { class: "cgm-hit", x: bar.x - (bar.p - bar.w) / 2, y: bar.y, width: bar.p, height: bar.h + 4 }));
      el.append(svgEl("rect", { class: `cgm-bar cgm-bar--${fb.tone}`, x: bar.x, y: bar.y, width: bar.w, height: bar.h, rx }));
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
        svgEl("text", { class: "cgm-chip-t", x: r1(c.cx), y: r1(c.t + c.h / 2 + L.chipZ * 0.36), "text-anchor": "middle", "font-size": L.chipZ }, c.label),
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
        `/congreso/mapa?ley=${encodeURIComponent(nm.id)}`,
        `${nm.name}: ${nWord(nm.arcs.length, "choque", "choques")} en ${nWord(nm.bills.size, "proyecto", "proyectos")}. Abrir sus fichas.`,
        pl.cx,
        3,
      );
      el.append(svgEl("rect", { class: "cgm-pill", x: pl.l + 0.5, y: pl.t + 0.5, width: pl.w - 1, height: pl.h - 1, rx: 2 }));
      el.append(svgEl("rect", { class: "cgm-pill-top", x: pl.l, y: pl.t, width: pl.w, height: 2 }));
      for (const run of pillRuns(L, pl)) {
        el.append(
          svgEl("text", { class: `cgm-pill-${run.cls}`, x: r1(run.x), y: r1(run.y), "font-size": r1(run.z), "text-anchor": run.mid ? "middle" : null }, run.t),
        );
      }
      gN.append(el);
    }
    svg.append(gN);

    for (const b of bands) b.sort((u, v) => Number(u.dataset.x) - Number(v.dataset.x));
    return { bands, items: bands.flat() };
  }

  function paintMap(ctx, L, ox, oy, alphaOf) {
    const P = PAL;
    const { T, F } = L;
    const al = alphaOf || (() => 1);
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
      ctx.globalAlpha = al(c.kind === "flag" ? `b:${c.b.id}` : `${c.kind[0]}:${c.b.id}`);
      ctx.fillStyle = c.kind === "scan" ? P.quiet : c.kind === "clean" ? P.live : c.tone === "amber" ? P.amber : P.alert;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(c.x, c.y, c.w, c.h, rx);
      else ctx.rect(c.x, c.y, c.w, c.h);
      ctx.fill();
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = hexA(P.ink2, 0.6);
    for (const c of L.chips) {
      ctx.globalAlpha = al(`b:${c.id}`);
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
      ctx.globalAlpha = al(`f:${A.a.id}`);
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
      ctx.globalAlpha = al(`b:${c.id}`);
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
      ctx.globalAlpha = al(`n:${pl.id}`);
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
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function paintLegend(ctx, F, x0, y, z, items) {
    const P = PAL;
    let x = x0;
    ctx.textBaseline = "middle";
    for (const [kind, text] of items) {
      const sq = Math.round(z * 0.78);
      if (kind === "flag") {
        ctx.fillStyle = P.alert;
        ctx.fillRect(x, Math.round(y - sq / 2), Math.max(3, Math.round(sq * 0.45)), sq);
        ctx.fillStyle = P.amber;
        ctx.fillRect(x + Math.round(sq * 0.45) + 2, Math.round(y - sq / 2), Math.max(3, Math.round(sq * 0.45)), sq);
        x += Math.round(sq * 0.9) + 9;
      } else if (kind === "arc") {
        ctx.strokeStyle = hexA(P.alert, 0.85);
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x + 1, y - sq / 2);
        ctx.bezierCurveTo(x + 1, y + 2, x + 21, y - 2, x + 21, y + sq / 2);
        ctx.stroke();
        ctx.lineCap = "butt";
        x += 29;
      } else if (kind === "norm") {
        ctx.fillStyle = P.card;
        ctx.fillRect(x, Math.round(y - sq / 2), 18, sq);
        ctx.strokeStyle = P.hair2;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, Math.round(y - sq / 2) + 0.5, 17, sq - 1);
        ctx.fillStyle = P.ink;
        ctx.fillRect(x, Math.round(y - sq / 2), 18, 2);
        x += 26;
      } else {
        ctx.fillStyle = P[kind];
        ctx.fillRect(x, Math.round(y - sq / 2), Math.max(3, Math.round(sq * 0.45)), sq);
        x += Math.round(sq * 0.45) + 7;
      }
      ctx.font = `400 ${z}px ${F.sans}`;
      ctx.fillStyle = P.ink2;
      ctx.fillText(text, x, y + 0.5);
      x += ctx.measureText(text).width + Math.round(z * 1.5);
    }
    ctx.textBaseline = "alphabetic";
  }

  function pngTitle(ctx, F, Mg, inner, kicker, right, title, dek) {
    ctx.font = `500 12px ${F.mono}`;
    spacing(ctx, 1.4);
    ctx.fillStyle = PAL.alert;
    ctx.fillText(fit(ctx, kicker, inner - 200), Mg, 60);
    ctx.textAlign = "right";
    ctx.fillStyle = PAL.mute;
    ctx.fillText(right, Mg + inner, 60);
    ctx.textAlign = "start";
    spacing(ctx, 0);
    let tz = 36;
    for (; tz > 22; tz -= 1) {
      ctx.font = `450 ${tz}px ${F.serif}`;
      spacing(ctx, -tz * 0.018);
      if (ctx.measureText(title).width <= inner) break;
    }
    ctx.fillStyle = PAL.ink;
    ctx.fillText(fit(ctx, title, inner), Mg, 104);
    spacing(ctx, 0);
    let dz = 15.5;
    for (; dz > 11.5; dz -= 0.5) {
      ctx.font = `400 ${dz}px ${F.sans}`;
      if (ctx.measureText(dek).width <= inner) break;
    }
    ctx.fillStyle = PAL.ink2;
    ctx.fillText(fit(ctx, dek, inner), Mg, 131);
  }

  async function renderActivosPNG(M, view, scale = 1) {
    const d = M.d;
    const F = fontVars();
    await fontsReady(F);
    const W = 1200;
    const H = 675;
    const Mg = 56;
    const inner = W - 2 * Mg;
    const st = d.stats;
    const { cv, ctx } = paperCanvas(W, H, scale);
    rules(ctx, Mg, W);
    const quiet = st.scanned - st.flagged - st.clean;
    pngTitle(
      ctx,
      F,
      Mg,
      inner,
      `MONITOR DEL CONGRESO ${d.meta.periodo} · ${NUM.format(st.scanned)} ACTIVOS → ${NUM.format(M.norms.length)} NORMAS`,
      `CORTE ${d.meta.corteCorto}`,
      `${NUM.format(st.findings)} choques verificados entre ${NUM.format(M.flagged.size)} proyectos de ley y ${NUM.format(M.norms.length)} normas vigentes`,
      view.note ||
        `De los ${NUM.format(st.scanned)} expedientes activos del período ${d.meta.periodo}: ${NUM.format(M.flagged.size)} con choques verificados, ${NUM.format(st.clean)} revisados a fondo sin choques y ${NUM.format(quiet)} escaneados sin alerta.`,
    );
    paintLegend(ctx, F, Mg, 158, 12.5, [
      ["quiet", `Escaneados sin alerta (${NUM.format(quiet)})`],
      ["live", `Revisados sin choques (${NUM.format(st.clean)})`],
      ["flag", `Con choques (${NUM.format(M.flagged.size)})`],
      ["arc", `Choques verificados (${NUM.format(st.findings)})`],
      ["norm", `Normas vigentes del SPIJ (${NUM.format(M.norms.length)})`],
    ]);
    const top = 182;
    const L = mapOrder(M, inner, MAP_T.png, F, { H: 600 - top });
    paintMap(ctx, L, Mg, top, view.alphaOf);
    pngFooter(ctx, F, Mg, W);
    return cv;
  }

  /* scale 2: the full 1,155-bill census, one tick per expediente, by chamber and stage */

  const CEN_T = {
    screen: {
      pmin: 3, pmax: 12, bar: 0.56, tickMin: 11, tickMax: 40, tickRatio: 2.6, rowGap: 5, stripGap: 6, chamberGap: 16,
      headH: 30, label: 10.5, ls: 0.9, laneH: 21, chipZ: 10.5, chipH: 17, chipPad: 5, chipGap: 4, flagUp: 4, gutter: [150, 230],
    },
    narrow: {
      p: 6, bar: 0.55, tick: 16, rowGap: 4, stripGap: 6, chamberGap: 14, headH: 28, label: 9.5, ls: 0.7, labelH: 17,
      laneH: 21, chipZ: 10, chipH: 16, chipPad: 4, chipGap: 3, flagUp: 3,
    },
    png: {
      pmin: 3, pmax: 9, bar: 0.56, tickMin: 6, tickMax: 18, tickRatio: 2, rowGap: 3, stripGap: 3, chamberGap: 7,
      headH: 20, label: 9.5, ls: 0.8, laneH: 15, chipZ: 9, chipH: 13, chipPad: 4, chipGap: 3, flagUp: 3, gutter: [186, 186],
    },
  };

  const pad2 = (n) => String(n).padStart(2, "0");

  function censusModel(raw, M) {
    const cam = raw.camaras;
    const est = raw.estados;
    const et = raw.etapas;
    const [ey, em, ed] = raw.meta.epoch.split("-").map(Number);
    const epoch = Date.UTC(ey, em - 1, ed);
    const bills = raw.rows.map((r, i) => {
      const c = cam[r[1]];
      const e = est[r[2]];
      const id = `${String(r[0]).padStart(5, "0")}-2026-2031-${c.code}`;
      const dt = new Date(epoch + r[3] * 86400000);
      const fb = M.flagged.get(id);
      return {
        i,
        id,
        num: r[0],
        ch: r[1],
        camara: c.label,
        camaraFull: c.full,
        camKey: c.key,
        estado: e.label,
        stage: e.etapa,
        stageKey: et[e.etapa].key,
        fecha: `${pad2(dt.getUTCDate())}/${pad2(dt.getUTCMonth() + 1)}/${dt.getUTCFullYear()}`,
        grupo: raw.grupos[r[4]],
        autor: raw.autores[r[5]],
        rev: r[6],
        title: raw.prefijos[r[7]] + r[8],
        url: raw.meta.urlTemplate.replace("{path}", c.path).replace("{num}", String(r[0])),
        tone: fb ? fb.tone : "",
        hay: "",
      };
    });
    for (const b of bills) {
      b.hay = ` ${fold(`${b.id} ${shortPl(b.id)} ${b.num} ${b.title} ${b.autor} ${b.grupo} ${b.estado} ${b.camaraFull}`)
        .split(/[^a-z0-9]+/)
        .join(" ")} `;
    }
    const chambers = cam.map((c, ci) => ({
      ...c,
      ci,
      stages: et
        .map((s, si) => ({ ...s, si, items: bills.filter((b) => b.ch === ci && b.stage === si) }))
        .filter((s) => s.items.length),
    }));
    return { raw, bills, byId: new Map(bills.map((b) => [b.id, b])), chambers, etapas: et, stats: raw.stats };
  }

  const censusKind = (b) => (b.rev === 4 ? "flag" : b.rev === 3 ? "clean" : b.rev ? "quiet" : b.stageKey === "publicado" ? "pub" : "other");

  function censusLayout(C, W, H, T, F, mode) {
    const wide = mode !== "narrow";
    const fLab = `500 ${T.label}px ${F.mono}`;
    const nStrips = C.chambers.reduce((a, ch) => a + ch.stages.length, 0);
    let LW = 0;
    let key = "label";
    if (wide) {
      const labW = (k) =>
        Math.max(
          ...C.chambers.flatMap((ch) =>
            ch.stages.map((s) => measure(fLab, s[k].toUpperCase(), T.ls) + measure(fLab, `  ${NUM.format(s.items.length)}`, T.ls)),
          ),
        ) + 18;
      const cap = clamp(W * 0.2, T.gutter[0], T.gutter[1]);
      const full = labW("label");
      if (full <= cap) LW = Math.max(T.gutter[0], Math.ceil(full));
      else {
        key = "short";
        LW = Math.ceil(clamp(labW("short"), T.gutter[0], cap));
      }
    }
    const TW = Math.max(40, W - LW);
    const plan = (p) => {
      const bw = Math.max(1, Math.round(p * T.bar));
      const per = Math.max(1, Math.floor((TW - bw) / p) + 1);
      let rows = 0;
      let lanes = 0;
      for (const ch of C.chambers) {
        for (const s of ch.stages) {
          rows += Math.ceil(s.items.length / per);
          const fr = new Set();
          s.items.forEach((b, j) => {
            if (b.rev === 4) fr.add(Math.floor(j / per));
          });
          lanes += fr.size;
        }
      }
      const fixed =
        C.chambers.length * T.headH + (C.chambers.length - 1) * T.chamberGap + nStrips * T.stripGap + lanes * T.laneH + (wide ? 0 : nStrips * T.labelH);
      return { p, bw, per, rows, fixed };
    };
    let pick = null;
    let tick;
    if (!wide) {
      pick = plan(T.p);
      tick = T.tick;
    } else {
      for (let p = T.pmax; p >= T.pmin; p -= 1) {
        const q = plan(p);
        const tMin = Math.max(T.tickMin, Math.round(q.bw * T.tickRatio));
        if (q.fixed + q.rows * (tMin + T.rowGap) <= H) {
          pick = q;
          break;
        }
      }
      if (!pick) pick = plan(T.pmin);
      const tMin = Math.max(T.tickMin, Math.round(pick.bw * T.tickRatio));
      tick = Number.isFinite(H) ? clamp(Math.floor((H - pick.fixed) / pick.rows - T.rowGap), tMin, T.tickMax) : tMin;
    }
    const { p, bw, per } = pick;
    const out = { W, H: 0, LW, TW, p, bw, per, tick, wide, key, fLab, T, F, chambers: [], strips: [], rows: [], chips: [] };
    let y = 0;
    C.chambers.forEach((ch, ci) => {
      if (ci) y += T.chamberGap;
      out.chambers.push({ ch, y, h: T.headH });
      y += T.headH;
      for (const s of ch.stages) {
        const strip = { s, ch, y0: y, rows: [], labelY: y };
        if (!wide) y += T.labelH;
        const nR = Math.ceil(s.items.length / per);
        for (let r = 0; r < nR; r += 1) {
          const items = s.items.slice(r * per, (r + 1) * per);
          const lane = items.some((b) => b.rev === 4);
          if (lane) y += T.laneH;
          const row = { strip, y, items, x0: LW, h: tick, lane };
          strip.rows.push(row);
          out.rows.push(row);
          y += tick + T.rowGap;
        }
        strip.y1 = y - T.rowGap;
        y += T.stripGap;
        out.strips.push(strip);
      }
    });
    out.H = Math.ceil(y - T.stripGap);
    const fChip = `500 ${T.chipZ}px ${F.mono}`;
    for (const row of out.rows) {
      if (!row.lane) continue;
      const list = [];
      row.items.forEach((b, j) => {
        if (b.rev !== 4) return;
        const label = shortPl(b.id);
        list.push({ b, label, j, x: row.x0 + j * p + bw / 2, w: Math.ceil(measure(fChip, label) + 2 * T.chipPad) });
      });
      const xs = pack(
        list.map((c) => ({ x: c.x - row.x0, w: c.w })),
        TW,
        T.chipGap,
      );
      list.forEach((c, k) => {
        c.cx = row.x0 + xs[k];
        c.l = Math.round(c.cx - c.w / 2);
        c.t = row.y - T.laneH + 1;
        c.h = T.chipH;
        c.row = row;
        out.chips.push(c);
      });
    }
    return out;
  }

  function rgb(c) {
    const s = String(c || "").trim();
    if (s.startsWith("#")) {
      let h = s.slice(1);
      if (h.length === 3) h = h.replace(/./g, (x) => x + x);
      const n = Number.parseInt(h.slice(0, 6), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const m = s.match(/[\d.]+/g);
    return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }

  const rgbCss = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
  const mix = (a, b, t) => [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t)];

  function censusPalette() {
    const cs = getComputedStyle(document.body);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const dark = root.getAttribute("data-theme") === "dark";
    const paper = rgb(v("--paper", "#faf9f6"));
    const ink = rgb(v("--ink", "#141413"));
    return {
      dark,
      paper: rgbCss(paper),
      card: v("--paper-2", "#ffffff"),
      ink: rgbCss(ink),
      ink2: v("--ink-2", "#3a3833"),
      mute: v("--mute", "#6b675e"),
      hair: v("--hair", "#e4e0d8"),
      hair2: v("--hair-2", "#cfc8ba"),
      alert: v("--alert", "#9e2a2b"),
      amber: v("--amber", "#9a6324"),
      live: v("--live", "#1b5e4a"),
      pub: v("--cgx-pub", "#4b6584"),
      quiet: rgbCss(mix(ink, paper, dark ? 0.46 : 0.4)),
      other: rgbCss(mix(ink, paper, dark ? 0.21 : 0.15)),
      dim: dark ? 0.2 : 0.16,
    };
  }

  const PNG_CEN_PAL = { ...PAL, dim: 0.16 };

  function paintCensus(ctx, CL, P, o = {}) {
    const s = o.scale || 1;
    const ox = o.ox || 0;
    const oy = o.oy || 0;
    const { T, F, p, bw } = CL;
    const X = (x) => Math.round((ox + x) * s);
    const Y = (y) => Math.round((oy + y) * s);
    const al = o.alphaOf || (() => 1);
    const color = (b) => {
      const k = censusKind(b);
      return k === "flag" ? (b.tone === "amber" ? P.amber : P.alert) : P[k === "clean" ? "live" : k];
    };
    ctx.save();
    ctx.textBaseline = "alphabetic";
    spacing(ctx, T.ls * s);
    for (const hd of CL.chambers) {
      ctx.fillStyle = P.ink;
      ctx.fillRect(X(0), Y(hd.y), X(CL.W) - X(0), Math.max(1, Math.round(s)));
      const by = hd.y + Math.round(hd.h * 0.62);
      const lab = hd.ch.full.toUpperCase();
      ctx.font = `500 ${(T.label + 0.5) * s}px ${F.mono}`;
      ctx.fillStyle = P.ink;
      ctx.fillText(lab, X(0), Y(by));
      const lw = ctx.measureText(`${lab}  `).width / s;
      ctx.fillStyle = P.mute;
      ctx.fillText(`${NUM.format(hd.ch.n)} ${hd.ch.n === 1 ? "expediente" : "expedientes"}`, X(lw), Y(by));
    }
    ctx.font = `500 ${T.label * s}px ${F.mono}`;
    for (const st of CL.strips) {
      const lab = st.s[CL.key].toUpperCase();
      const n = NUM.format(st.s.items.length);
      if (CL.wide) {
        const r0 = st.rows[0];
        const by = r0.y + Math.min(r0.h, T.label * 1.25) * 0.82;
        ctx.fillStyle = P.mute;
        ctx.textAlign = "start";
        ctx.fillText(fit(ctx, lab, (CL.LW - 18 - ctx.measureText(` ${n}`).width / s) * s), X(0), Y(by));
        ctx.fillStyle = P.ink;
        ctx.textAlign = "right";
        ctx.fillText(n, X(CL.LW - 12), Y(by));
        ctx.textAlign = "start";
      } else {
        const by = st.labelY + T.labelH * 0.68;
        ctx.fillStyle = P.mute;
        ctx.fillText(lab, X(0), Y(by));
        const lw = ctx.measureText(`${lab} `).width / s;
        ctx.fillStyle = P.ink;
        ctx.fillText(n, X(lw), Y(by));
      }
    }
    spacing(ctx, 0);
    if (CL.wide) {
      ctx.fillStyle = P.hair;
      CL.strips.forEach((st, k) => {
        const next = CL.strips[k + 1];
        if (!next || next.ch !== st.ch) return;
        const yy = st.y1 + T.stripGap / 2;
        ctx.fillRect(X(0), Y(yy), X(CL.W) - X(0), Math.max(1, Math.round(s * 0.75)));
      });
    }
    const tw = Math.max(1, Math.round(bw * s));
    const flags = [];
    for (const row of CL.rows) {
      const y0 = Y(row.y);
      const hh = Math.max(1, Y(row.y + row.h) - y0);
      row.items.forEach((b, j) => {
        if (b.rev === 4) {
          flags.push({ b, row, j });
          return;
        }
        ctx.globalAlpha = al(b);
        ctx.fillStyle = color(b);
        ctx.fillRect(X(row.x0 + j * p), y0, tw, hh);
      });
    }
    for (const c of CL.chips) {
      ctx.globalAlpha = al(c.b);
      const tone = c.b.tone === "amber" ? P.amber : P.alert;
      ctx.strokeStyle = tone;
      ctx.lineWidth = Math.max(1, s);
      ctx.beginPath();
      const x1 = X(c.cx) + 0.5;
      const x2 = X(c.row.x0 + c.j * p + bw / 2) + 0.5;
      const y1 = Y(c.t + c.h);
      const y2 = Y(c.row.y - T.flagUp);
      ctx.moveTo(x1, y1);
      if (Math.abs(x1 - x2) < 1) ctx.lineTo(x2, y2);
      else ctx.bezierCurveTo(x1, (y1 + y2) / 2, x2, (y1 + y2) / 2, x2, y2);
      ctx.stroke();
      ctx.fillStyle = o.selId === c.b.id ? tone : P.card;
      ctx.fillRect(X(c.l), Y(c.t), X(c.l + c.w) - X(c.l), Y(c.t + c.h) - Y(c.t));
      ctx.strokeRect(X(c.l) + 0.5, Y(c.t) + 0.5, X(c.l + c.w) - X(c.l) - 1, Y(c.t + c.h) - Y(c.t) - 1);
      ctx.fillStyle = o.selId === c.b.id ? P.card : tone;
      ctx.font = `500 ${T.chipZ * s}px ${F.mono}`;
      ctx.textAlign = "center";
      ctx.fillText(c.label, X(c.cx), Y(c.t + c.h / 2 + T.chipZ * 0.36));
      ctx.textAlign = "start";
    }
    for (const { b, row, j } of flags) {
      ctx.globalAlpha = al(b);
      ctx.fillStyle = color(b);
      const y0 = Y(row.y - T.flagUp);
      ctx.fillRect(X(row.x0 + j * p), y0, tw, Y(row.y + row.h + 1) - y0);
    }
    ctx.globalAlpha = 1;
    if (o.mark) {
      ctx.fillStyle = P.ink;
      const mh = Math.max(1, Math.round(2 * s));
      for (const row of CL.rows) {
        const my = Y(row.y + row.h + 2);
        row.items.forEach((b, j) => {
          if (o.mark(b)) ctx.fillRect(X(row.x0 + j * p), my, tw, mh);
        });
      }
    }
    const ring = (b, col, w) => {
      const at = CL.at.get(b.i);
      if (!at) return;
      const { row, j } = at;
      const up = b.rev === 4 ? T.flagUp : 0;
      const lw = Math.max(1, Math.round(w * s));
      const x0 = X(row.x0 + j * p) - lw - Math.round(s);
      const y0 = Y(row.y - up) - lw - Math.round(s);
      const x1 = X(row.x0 + j * p) + tw + lw + Math.round(s);
      const y1 = Y(row.y + row.h + (b.rev === 4 ? 1 : 0)) + lw + Math.round(s);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.strokeRect(x0 + lw / 2, y0 + lw / 2, x1 - x0 - lw, y1 - y0 - lw);
    };
    if (o.rel) for (const b of o.rel) ring(b, P.ink, 1);
    if (o.hover && o.hover !== o.sel) {
      const at = CL.at.get(o.hover.i);
      if (at) {
        ctx.fillStyle = P.ink;
        const up = o.hover.rev === 4 ? T.flagUp : 0;
        const y0 = Y(at.row.y - up - 2);
        ctx.fillRect(X(at.row.x0 + at.j * p), y0, tw, Y(at.row.y + at.row.h + 2) - y0);
      }
    }
    if (o.sel) {
      const at = CL.at.get(o.sel.i);
      if (at) {
        if (o.sel.rev !== 4) {
          ctx.fillStyle = P.ink;
          ctx.fillRect(X(at.row.x0 + at.j * p), Y(at.row.y), tw, Y(at.row.y + at.row.h) - Y(at.row.y));
        }
        ring(o.sel, o.sel.rev === 4 ? (o.sel.tone === "amber" ? P.amber : P.alert) : P.ink, 1.5);
      }
    }
    ctx.restore();
  }

  function indexLayout(CL) {
    CL.at = new Map();
    for (const row of CL.rows) {
      for (let j = 0; j < row.items.length; j += 1) CL.at.set(row.items[j].i, { row, j });
    }
    return CL;
  }

  function hitCensus(CL, x, y) {
    for (const c of CL.chips) {
      if (x >= c.l - 2 && x <= c.l + c.w + 2 && y >= c.t - 2 && y <= c.t + c.h + 2) return { b: c.b, chip: true };
    }
    const { p, bw, T } = CL;
    for (const row of CL.rows) {
      const up = row.lane ? T.flagUp : 0;
      if (y < row.y - up - 2 || y > row.y + row.h + 2) continue;
      const j = Math.round((x - row.x0 - bw / 2) / p);
      if (j < 0 || j >= row.items.length) return null;
      if (Math.abs(x - (row.x0 + j * p + bw / 2)) > p / 2 + 0.5) return null;
      return { b: row.items[j] };
    }
    return null;
  }

  async function renderCensusPNG(C, view, scale = 1) {
    const F = fontVars();
    await fontsReady(F);
    const W = 1200;
    const H = 675;
    const Mg = 56;
    const inner = W - 2 * Mg;
    const st = C.stats;
    const per = C.raw.meta.periodo;
    const { cv, ctx } = paperCanvas(W, H, scale);
    rules(ctx, Mg, W);
    const bc = st.byCamara;
    pngTitle(
      ctx,
      F,
      Mg,
      inner,
      `MONITOR DEL CONGRESO ${per} · CENSO BICAMERAL · 1 TRAZO = 1 EXPEDIENTE`,
      `CORTE ${C.raw.meta.corteCorto}`,
      `${NUM.format(st.total)} expedientes bicamerales ${per}: solo ${NUM.format(st.published)} publicados en El Peruano`,
      view.note ||
        `${NUM.format(bc.diputados)} de Diputados, ${NUM.format(bc.senado)} del Senado y ${NUM.format(bc.congreso)} del Congreso. De los ${NUM.format(st.scanned)} activos escaneados, ${NUM.format(st.flagged)} tienen choques verificados frente al SPIJ.`,
    );
    paintLegend(ctx, F, Mg, 158, 12.5, [
      ["other", `Otros del censo (${NUM.format(st.other - (st.publishedOther ?? st.published))})`],
      ["pub", `Publicados en El Peruano (${NUM.format(st.publishedOther ?? st.published)})`],
      ["quiet", `Activos sin alerta (${NUM.format(st.quiet)})`],
      ["live", `Revisados sin choques (${NUM.format(st.clean)})`],
      ["flag", `Con choques verificados (${NUM.format(st.flagged)})`],
    ]);
    const top = 182;
    const CL = indexLayout(censusLayout(C, inner, 606 - top, CEN_T.png, F, "wide"));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    paintCensus(ctx, CL, PNG_CEN_PAL, { scale, ox: Mg, oy: top, alphaOf: view.alphaOf, mark: view.mark, rel: view.rel, sel: view.sel, selId: view.sel?.id });
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    pngFooter(ctx, F, Mg, W);
    return cv;
  }

  /* motion: restrained editorial easing for census repaints, skipped under prefers-reduced-motion */

  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      let t = x;
      for (let i = 0; i < 24; i += 1) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  }

  const EASE = cubicBezier(0.22, 1, 0.36, 1);

  /* app state */

  const CAMS = [
    ["diputados", "Diputados"],
    ["senado", "Senado"],
    ["congreso", "Congreso"],
  ];
  const STAGE_KEYS = ["agenda", "dictamen", "aprobado", "comision", "presentado", "publicado", "archivado"];
  const els = {
    head: $("#cgx-head"),
    wrap: $("#cgx-wrap"),
    lA: $("#cgx-activos"),
    lC: $("#cgx-censo"),
    cload: $("#cgx-cload"),
    svg: $("#cgx-svg"),
    canvas: $("#cgx-canvas"),
    tip: $("#cgx-tip"),
    panel: $("#m-panel"),
    panelBody: $("#m-panel-body"),
    sheet: $("#m-sheet"),
    sheetLabel: $("#m-sheet-l"),
    ov: $("#cgx-overview"),
    detail: $("#cgx-detail"),
    results: $("#cgx-results"),
    png: $("#cgx-png"),
    form: $("#cgx-filters"),
    camara: $("#cgx-camara"),
    estado: $("#cgx-estado"),
    ley: $("#cgx-ley"),
    q: $("#cgx-q"),
    fLey: $(".cgx-f-ley"),
    fQ: $(".cgx-f-q"),
    scale: $$(".cgx-scale a"),
  };
  const st = {
    d: null,
    M: null,
    C: null,
    censusP: null,
    L: null,
    CL: null,
    P: null,
    dpr: 1,
    items: [],
    itemBy: new Map(),
    bands: [[], [], [], []],
    hot: "",
    cur: "",
    key: "",
    hoverB: null,
    cursor: -1,
    panelKey: null,
    xf: 0,
    raf: 0,
  };
  const S = { escala: "activos", camara: "", estado: "", bancada: "", ley: "", pl: "", id: "", q: "" };

  const fmtDate = (iso) => (iso ? String(iso).split("-").reverse().join("/") : "");
  const ext = (url, text, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const nb = (t) => esc(t).replace(/[\w.°]+(?:-[\w.°]+)+/g, (m) => `<span class="nb">${m}</span>`);
  const qTokens = () =>
    fold(S.q)
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const filtersOn = () => Boolean(S.camara || S.estado || S.bancada);
  const searchOn = () => S.escala === "censo" && qTokens().length > 0;

  function stageOk(stage, estado) {
    if (!S.estado) return true;
    if (STAGE_KEYS.includes(S.estado)) return stage === S.estado;
    return slug(estado) === S.estado;
  }

  function billOk(id) {
    const b = st.M.billBy.get(id);
    if (!b) return false;
    return (!S.camara || slug(b.camara) === S.camara) && stageOk(b.tier, b.estadoLabel) && (!S.bancada || slug(b.grupo) === S.bancada);
  }

  function censusOk(b, tokens) {
    if (S.camara && b.camKey !== S.camara) return false;
    if (!stageOk(b.stageKey, b.estado)) return false;
    if (S.bancada && slug(b.grupo) !== S.bancada) return false;
    for (const t of tokens) if (!b.hay.includes(` ${t}`)) return false;
    return true;
  }

  function readURL() {
    const q = new URLSearchParams(location.search);
    const M = st.M;
    S.escala = q.get("escala") === "censo" ? "censo" : "activos";
    S.camara = CAMS.some(([k]) => k === q.get("camara")) ? q.get("camara") : "";
    S.estado = /^[a-z0-9-]{3,60}$/.test(q.get("estado") || "") ? q.get("estado") : "";
    S.bancada = /^[a-z0-9-]{2,80}$/.test(q.get("bancada") || "") ? q.get("bancada") : "";
    S.ley = M.normBy.has(q.get("ley")) ? q.get("ley") : "";
    const pl = (q.get("pl") || "").toUpperCase();
    S.pl = PL_RE.test(pl) ? pl : "";
    const id = q.get("id") || "";
    S.id = ID_RE.test(id) && M.arcBy.has(id) ? id : "";
    S.q = (q.get("q") || "").slice(0, 120);
    if (S.id) {
      S.pl = "";
      S.ley = "";
    } else if (S.pl) S.ley = "";
    if (S.pl && !M.billBy.has(S.pl) && !q.get("escala")) S.escala = "censo";
  }

  function writeURL(push) {
    const q = new URLSearchParams();
    for (const k of ORDER) {
      if (!S[k] || (k === "escala" && S[k] === "activos")) continue;
      q.set(k, S[k]);
    }
    const qs = q.toString();
    const next = `${location.pathname}${qs ? `?${qs}` : ""}`;
    if (next !== `${location.pathname}${location.search}`) history[push ? "pushState" : "replaceState"](null, "", next);
  }

  /* controls and stage head */

  function stageList() {
    const d = st.d;
    if (S.escala === "censo" && st.C) return st.C.etapas.map((e) => [e.key, e.label, e.n]);
    return Object.keys(d.labels.tier).map((k) => [k, d.labels.tier[k].label, d.stats.tiers[k] || 0]);
  }

  function buildControls() {
    const d = st.d;
    const census = S.escala === "censo";
    const camN = (k) => (census ? (st.C ? st.C.stats.byCamara[k] : d.census[k]) : d.bills.filter((b) => slug(b.camara) === k).length);
    els.camara.innerHTML = `<option value="">Todas las cámaras</option>${CAMS.map(([k, l]) => `<option value="${k}">${l} (${NUM.format(camN(k))})</option>`).join("")}`;
    const stages = stageList();
    let extra = "";
    if (S.estado && !stages.some((s) => s[0] === S.estado)) {
      const src = st.C ? st.C.bills.map((b) => b.estado) : d.bills.map((b) => b.estadoLabel);
      const lbl = src.find((e) => slug(e) === S.estado);
      if (lbl) extra = `<option value="${esc(S.estado)}">${esc(lbl)}</option>`;
      else if (st.C || !STAGE_KEYS.includes(S.estado)) S.estado = "";
    }
    els.estado.innerHTML =
      `<option value="">Todas las etapas</option>` +
      stages.map(([k, l, n]) => `<option value="${k}">${esc(l)} (${NUM.format(n)})</option>`).join("") +
      extra;
    els.ley.innerHTML =
      `<option value="">Todas las normas</option>` +
      st.M.normList.map((nm) => `<option value="${esc(nm.id)}">${esc(nm.short)} (${nm.arcs.length})</option>`).join("");
  }

  function syncControls() {
    const census = S.escala === "censo";
    els.camara.value = S.camara;
    els.estado.value = S.estado;
    els.ley.value = S.ley;
    if (els.q.value !== S.q && document.activeElement !== els.q) els.q.value = S.q;
    els.fLey.hidden = census;
    els.fQ.hidden = !census;
    els.camara.classList.toggle("is-set", Boolean(S.camara));
    els.estado.classList.toggle("is-set", Boolean(S.estado));
    els.ley.classList.toggle("is-set", Boolean(S.ley));
    els.q.classList.toggle("is-set", Boolean(S.q));
    for (const a of els.scale) a.setAttribute("aria-current", String(a.dataset.escala === S.escala));
  }

  function matchCount() {
    if (S.escala === "censo") {
      if (!st.C) return null;
      const t = qTokens();
      return st.C.bills.filter((b) => censusOk(b, t)).length;
    }
    return st.d.bills.filter((b) => billOk(b.id)).length;
  }

  function renderHead() {
    const d = st.d;
    const s = d.stats;
    const census = S.escala === "censo";
    let k;
    let meta;
    if (!census) {
      k = `${NUM.format(s.scanned)} activos · arcos de choque`;
      meta = `${NUM.format(s.scanned)} expedientes activos escaneados · ${NUM.format(s.flagged)} con ${NUM.format(s.findings)} choques verificados · ${NUM.format(s.clean)} revisados sin choques · ${NUM.format(st.M.norms.length)} normas vigentes del SPIJ`;
    } else {
      const cs = st.C?.stats;
      k = `Censo bicameral ${d.meta.periodo} · 1 trazo = 1 expediente`;
      meta = cs
        ? `${NUM.format(cs.total)} expedientes · ${NUM.format(cs.byCamara.diputados)} Diputados · ${NUM.format(cs.byCamara.senado)} Senado · ${NUM.format(cs.byCamara.congreso)} Congreso · solo ${NUM.format(cs.published)} publicados en El Peruano`
        : `Cargando el censo de ${NUM.format(d.census.total)} expedientes…`;
    }
    const chips = [];
    if (S.camara) chips.push(["camara", `Cámara: ${CAMS.find(([x]) => x === S.camara)[1]}`]);
    if (S.estado) {
      const o = Array.from(els.estado.options).find((x) => x.value === S.estado);
      chips.push(["estado", `Etapa: ${o ? o.textContent.replace(/ \([\d,]+\)$/, "") : S.estado}`]);
    }
    if (S.bancada) {
      const src = st.C ? st.C.bills : d.bills;
      const g = src.find((b) => slug(b.grupo) === S.bancada);
      chips.push(["bancada", `Bancada o proponente: ${g ? g.grupo : S.bancada}`]);
    }
    if (census && S.q) chips.push(["q", `Búsqueda: “${S.q}”`]);
    let hint;
    if (chips.length) {
      const n = matchCount();
      const tot = census ? st.C?.stats.total || d.census.total : s.scanned;
      hint = n == null ? "" : `<p class="m-hint" aria-live="polite">${NUM.format(n)} de ${NUM.format(tot)} expedientes</p>`;
    } else {
      hint = `<p class="m-hint cgx-idle">${
        census ? "Pase el cursor sobre cualquier trazo; haga clic para abrir el expediente." : "Pase el cursor sobre cualquier barra, curva o norma; haga clic para abrir su ficha."
      }</p>`;
    }
    const chipHTML = chips
      .map(([key, label]) => `<button type="button" class="cgx-chipf" data-clear-f="${key}" aria-label="Quitar filtro ${esc(label)}">${esc(label)}</button>`)
      .join(" ");
    els.head.innerHTML =
      `<div class="m-head-l"><p class="m-k">${esc(k)}</p><p class="m-meta">${esc(meta)}</p></div>` +
      `<div class="cgx-head-r">${hint}${chipHTML}${chips.length > 1 ? ' <button type="button" class="btn-text" data-clear-all>Limpiar filtros</button>' : ""}</div>`;
  }

  /* drawer: verbatim proof cards */

  function chip(k, v, cls = "", pl = "") {
    const val = pl
      ? `<a class="cg-v" href="/congreso/mapa?pl=${esc(pl)}" data-pl="${esc(pl)}">${esc(v)}</a>`
      : `<span class="cg-v">${esc(v)}</span>`;
    return `<li${cls ? ` class="${cls}"` : ""}><span class="cg-k">${esc(k)}</span> ${val}</li>`;
  }

  function billChips(b, camara = true) {
    const out = [chip("Expediente", b.id, "cg-chip-id", b.id)];
    if (camara) out.push(chip("Cámara", b.camara));
    out.push(chip("Estado", b.estadoLabel), chip(b.grupoKind, b.grupo));
    if (b.autor) out.push(chip("Autor principal", b.autor));
    out.push(chip("Documento auditado", b.stage));
    return out;
  }

  function hierNote(h) {
    const links = h.theorems
      .map(
        (t) =>
          `<a class="lean-link" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="${esc(t.name)}" aria-label="Teorema ${esc(t.name)} en GitHub, línea ${t.line}">Lean 4 #L${t.line} <span aria-hidden="true">↗</span></a>`,
      )
      .join(" ");
    return `<p class="cg-lean-note"><strong class="hier-lead">${esc(h.lead)}</strong>${h.text ? ` ${esc(h.text)}` : ""} ${links}</p>`;
  }

  function cardHTML(f, o = {}) {
    const sides = f.sides;
    const cross = sides.length === 2;
    const chips = [];
    if (o.billChips !== false || cross) {
      if (cross) {
        chips.push(
          `<li class="cg-chip-id"><span class="cg-k">Expedientes</span> ${sides
            .map((s) => `<a class="cg-v" href="/congreso/mapa?pl=${esc(s.bill.id)}" data-pl="${esc(s.bill.id)}">${esc(s.bill.id)}</a>`)
            .join(" ")}</li>`,
          chip("Cámara", [...new Set(sides.map((s) => s.bill.camara))].join(" y ")),
        );
      } else chips.push(...billChips(sides[0].bill));
    }
    chips.push(chip("Severidad", f.sevLabel, `cg-sev cg-sev--${f.sev}`), chip("Acuerdo", f.agreement, `cg-agree${f.independent ? " is-independent" : ""}`));
    const tone = st.d.labels.tone?.[f.cat] === "amber" ? "amber" : "alert";
    const sideBill = (s) =>
      `<section class="cg-side cg-side--bill" aria-label="Proyecto de ley ${esc(s.bill.id)}"><p class="cg-side-k">Proyecto de ley · SPLey</p>` +
      (cross ? `<ul class="cg-chips cg-chips--side" aria-label="Ficha de ${esc(s.bill.id)}">${billChips(s.bill, false).join("")}</ul>` : "") +
      `<p class="cg-ref">${nb(s.ref)}</p><blockquote class="cg-q"><p>“${esc(s.quote)}”</p></blockquote>` +
      (s.extra ? `<p class="cg-extra-k">Cita complementaria del mismo documento</p><blockquote class="cg-q cg-q--extra"><p>“${esc(s.extra)}”</p></blockquote>` : "") +
      `<p class="cg-links">${ext(s.bill.portal, "Ver en SPLey")}${s.bill.pdf ? ` ${ext(s.bill.pdf, "PDF oficial")}` : ""}</p></section>`;
    const law = f.law;
    const sideLaw =
      `<section class="cg-side cg-side--law" aria-label="Norma vigente"><p class="cg-side-k">Norma vigente · SPIJ</p>` +
      `<p class="cg-ref">${nb(law.name)} · ${nb(law.artLabel)}</p><blockquote class="cg-q"><p>“${esc(f.lawQuote)}”</p></blockquote>` +
      `<p class="cg-links">${ext(law.url, `Ver en el SPIJ <span>${esc(law.spij)}</span>`)}</p></section>`;
    const fid = esc(f.id);
    return (
      `<article class="cgx-card" id="cgx-f-${fid}" data-f="${fid}" aria-labelledby="cgx-f-${fid}-t">` +
      `<header class="cg-head"><p class="cg-n">#${esc(f.n)}${f.issue ? ` · <span class="cg-n-state cg-n-state--${esc(st.d.labels.issueTone?.[f.issue.state] || "neutral")}">${esc(f.issue.label)}</span>` : ""} <span class="cg-id">${fid}</span></p><span class="chip chip--${tone}">${esc(f.catLabel)}</span></header>` +
      `<ul class="cg-chips" aria-label="Ficha del hallazgo">${chips.join("")}</ul>` +
      `<h3 class="cg-title" id="cgx-f-${fid}-t">${nb(f.title)}</h3>` +
      `<div class="cg-proof${cross ? " cg-proof--3" : ""}">${sides.map(sideBill).join("")}${sideLaw}</div>` +
      `<div class="cg-body"><p><span class="lead-in">Análisis jurídico.</span> ${esc(f.explanation)}</p><p><span class="lead-in">Consecuencia práctica.</span> ${esc(f.impact)}</p></div>` +
      (f.theorems?.length || f.hierarchy
        ? `<div class="cg-lean"><p class="cg-lean-k">Prueba formal en Lean 4</p>${
            f.theorems?.length
              ? `<ul class="cg-lean-list">${f.theorems
                  .map(
                    (t) =>
                      `<li><code class="lean-name">${esc(t.name)}</code> <a class="lean-link" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" title="${esc(t.name)}" aria-label="Teorema ${esc(t.name)} en GitHub, línea ${t.line}">Lean 4 #L${t.line} <span aria-hidden="true">↗</span></a></li>`,
                  )
                  .join("")}</ul>`
              : ""
          }${f.hierarchy ? hierNote(f.hierarchy) : ""}</div>`
        : "") +
      `<details class="proof cg-check"><summary>Contraprueba de la revisión</summary><p>${esc(f.check)}</p></details>` +
      `<footer class="cg-foot"><p class="cg-meta">Revisión: ${esc(f.models.join(" + "))} · Citas cotejadas con SPLey y SPIJ</p>` +
      `<div class="cg-actions"><button type="button" class="btn-cite cgx-copy" data-f="${fid}">Copiar observación técnica</button>` +
      `<button type="button" class="btn-cite cgx-cardpng" data-f="${fid}">PNG de ficha</button>` +
      `<a class="btn-text" href="/congreso?id=${fid}">Enlace permanente</a></div></footer></article>`
    );
  }

  /* drawer: panels */

  const back = `<button class="m-back" type="button" data-clear>← Volver</button>`;

  function dhead(k, kCls, name, meta) {
    return `<div class="cgx-dh"><p class="m-k${kCls ? ` ${kCls}` : ""}">${esc(k)}</p>${back}<h2 class="m-law-name">${name}</h2><p class="m-meta">${meta}</p></div>`;
  }

  const dlRow = (k, v, cls = "") => (v ? `<div><dt>${esc(k)}</dt><dd${cls ? ` class="${cls}"` : ""}>${esc(v)}</dd></div>` : "");

  function auditOf(pl) {
    const M = st.M;
    const d = st.d;
    const fb = M.flagged.get(pl);
    if (fb) {
      return {
        cls: "choque",
        k: "m-k--alert",
        short: nWord(fb.arcs.length, "choque", "choques"),
        head: `Revisado a fondo: ${nWord(fb.arcs.length, "choque verificado", "choques verificados")}`,
        text: "Cada choque se publica con la cita literal del proyecto (PDF oficial del SPLey) y de la norma vigente (SPIJ), cotejadas palabra por palabra.",
      };
    }
    const clean = d.clean.find((c) => c.id === pl);
    if (clean) return { cls: "limpio", k: "m-k--ok", short: "sin choques", head: "Revisado a fondo sin choques confirmados", text: clean.note };
    if (d.note?.bill?.id === pl) {
      return { cls: "nota", k: "m-k--amber", short: "nota de cita", head: "Escaneado: nota de cita, no es un choque", text: d.note.sentence };
    }
    if (M.billBy.has(pl)) {
      return {
        cls: "escaneado",
        k: "",
        short: "escaneado sin alerta",
        head: "Escaneo automático sin alertas en este corte",
        text: "El documento oficial del SPLey se cotejó con el catálogo de 85 normas del SPIJ (remisiones a normas o artículos derogados o inexistentes y entidades extintas) sin alertas.",
      };
    }
    if (st.C?.byId.get(pl)?.stageKey === "publicado") {
      return {
        cls: "otro is-pub",
        k: "",
        short: "publicado en El Peruano",
        head: "Publicado en el Diario Oficial El Peruano",
        text: "Ya no es un proyecto en trámite; el monitor de proyectos activos no lo escanea en este corte.",
      };
    }
    return {
      cls: "otro",
      k: "",
      short: "fuera del escaneo",
      head: "Fuera del escaneo de activos de este corte",
      text: "leyes-pe escanea los expedientes activos: en agenda o debate del Pleno, con dictamen, aprobados y en comisión del Senado o el Congreso.",
    };
  }

  function billPanel(pl) {
    const M = st.M;
    const ab = M.billBy.get(pl);
    const cb = st.C?.byId.get(pl);
    if (!ab && !cb) {
      return st.C
        ? dhead("Expediente", "", esc(pl), "No figura en el censo 2026-2031 de este corte.")
        : `${dhead("Expediente", "", esc(pl), "Cargando el censo de expedientes…")}<p class="m-loading">Cargando el censo de 1,155 expedientes…</p>`;
    }
    const au = auditOf(pl);
    const camaraFull = ab ? ab.camaraFull : cb.camaraFull;
    const estado = ab ? ab.estadoLabel : cb.estado;
    const grupo = ab ? ab.grupo : cb.grupo;
    const grupoKind = ab ? ab.grupoKind : "Bancada o proponente";
    const autor = ab?.autor || cb?.autor || "";
    const title = cb ? cb.title : ab.titulo;
    const url = ab ? ab.portal : cb.url;
    const etapa = cb ? st.C.etapas[cb.stage].label : st.d.labels.tier[ab.tier]?.label;
    let html = dhead(`${camaraFull} · ${estado}`, au.k, `Expediente <span class="nb">${esc(pl)}</span>`, esc(`${au.head}.`));
    html +=
      `<dl class="cgx-dl">${dlRow("Expediente", pl, "cgx-mono")}${dlRow("Cámara", camaraFull)}` +
      `${dlRow("Presentado", ab ? fmtDate(ab.fecha) : cb.fecha)}${dlRow("Estado", estado)}${dlRow("Etapa en el mapa", etapa)}` +
      `${dlRow(grupoKind, grupo)}${dlRow("Autor principal", autor)}${ab ? dlRow("Documento auditado", ab.stage) : ""}</dl>`;
    html += `<p class="cgx-title">${esc(title)}</p>`;
    html += `<div class="cgx-audit cgx-audit--${au.cls}"><p class="m-k ${au.k}">Auditoría leyes-pe</p><p class="cgx-audit-t">${esc(au.text)}</p></div>`;
    const links = [ext(url, "Expediente oficial en SPLey")];
    if (ab?.pdf) links.push(ext(ab.pdf, "PDF oficial"));
    if (M.flagged.has(pl)) links.push(`<a href="/congreso?pl=${esc(pl)}">Fichas en /congreso</a>`);
    else if (au.cls === "limpio") links.push(`<a href="/congreso#exp-${esc(pl)}">Revisión en /congreso</a>`);
    else if (ab) links.push(`<a href="/congreso#idx-${esc(pl)}">Índice en /congreso</a>`);
    links.push(`<button type="button" data-bancada="${esc(slug(grupo))}">Ver los expedientes de ${esc(grupo)}</button>`);
    html += `<p class="cgx-links">${links.join(" ")}</p>`;
    const fb = M.flagged.get(pl);
    if (fb) {
      html += `<h3 class="m-h">Choques verificados (${fb.arcs.length})</h3>`;
      html += fb.arcs.map((a) => cardHTML(a.f, { billChips: false })).join("");
    }
    return html;
  }

  function findingPanel(a) {
    const f = a.f;
    let html = dhead(
      `#${f.n} · ${f.catLabel}`,
      a.tone === "amber" ? "m-k--amber" : "m-k--alert",
      `${f.pls.map((pl) => `<span class="nb">${esc(shortPl(pl))}</span>`).join(" + ")} frente a ${esc(f.law.short)}`,
      esc(`Severidad ${f.sevLabel.toLowerCase()} · ${f.law.artLabel} · acuerdo ${f.agreement}`),
    );
    html += cardHTML(f);
    const others = st.M.arcs.filter((x) => x.id !== a.id && x.pls.some((pl) => a.pls.includes(pl)));
    if (others.length) {
      html += `<h3 class="m-h">Otros hallazgos del expediente (${others.length})</h3><ol class="cgx-jump">${others
        .map(
          (x) =>
            `<li><a href="/congreso/mapa?id=${esc(x.id)}" data-f="${esc(x.id)}"><span class="cgx-jump-n">${esc(x.n)}</span> ` +
            `<span class="cgx-jump-b"><span class="cgx-jump-id">${esc(x.catLabel)}</span> <span class="cgx-jump-t">${esc(x.title)}</span></span></a></li>`,
        )
        .join("")}</ol>`;
    }
    return html;
  }

  function normPanel(nm) {
    let html = dhead(
      `Norma vigente · SPIJ ${nm.spij}`,
      "",
      esc(nm.name),
      `${esc(nWord(nm.arcs.length, "choque", "choques"))} en ${esc(nWord(nm.bills.size, "expediente", "expedientes"))} · ${ext(nm.url, "Texto oficial en el SPIJ")}`,
    );
    html += `<h3 class="m-h">Choques verificados (${nm.arcs.length})</h3>`;
    html += nm.arcs.map((a) => cardHTML(a.f)).join("");
    return html;
  }

  function resultsHTML() {
    const C = st.C;
    if (!C) return `<p class="m-loading">Cargando el censo…</p>`;
    const t = qTokens();
    const qn = fold(S.q).replace(/[^a-z0-9]/g, "");
    const hits = C.bills.filter((b) => censusOk(b, t));
    const exact = (b) => (fold(b.id).replace(/[^a-z0-9]/g, "") === qn || String(b.num) === qn.replace(/^0+/, "") ? 0 : 1);
    hits.sort((a, b) => exact(a) - exact(b) || b.rev - a.rev || a.ch - b.ch || a.stage - b.stage || a.num - b.num);
    const rows = hits
      .slice(0, 40)
      .map(
        (b) =>
          `<li><a href="/congreso/mapa?escala=censo&amp;pl=${esc(b.id)}" data-pl="${esc(b.id)}"><span class="cgx-res-id">${esc(b.id)}</span> ` +
          `<span class="cgx-res-t">${esc(b.title)}</span> <span class="cgx-res-m">${esc(b.camara)} · ${esc(b.estado)} · ${esc(b.fecha)}</span></a></li>`,
      )
      .join("");
    return (
      `<h2 class="m-h">Resultados en el censo (${NUM.format(hits.length)})</h2>` +
      (hits.length ? `<ol class="cgx-results">${rows}</ol>` : `<p class="m-read">Ningún expediente coincide con “${esc(S.q)}”.</p>`) +
      (hits.length > 40 ? `<p class="cgx-more">Se muestran 40 de ${NUM.format(hits.length)}. Afine la búsqueda para ver el resto.</p>` : "")
    );
  }

  function sheetLabel() {
    if (S.id) {
      const a = st.M.arcBy.get(S.id);
      return `#${a.n} · ${a.catLabel}`;
    }
    if (S.pl) return `${shortPl(S.pl)} · ${auditOf(S.pl).short}`;
    if (S.ley) {
      const nm = st.M.normBy.get(S.ley);
      return `${nm.short} · ${nWord(nm.arcs.length, "choque", "choques")}`;
    }
    if (searchOn()) return `Resultados de “${S.q}”`;
    return "Lectura del mapa y expedientes";
  }

  function renderPanel(o = {}) {
    const census = S.escala === "censo";
    const key = S.id ? `f:${S.id}` : S.pl ? `p:${S.pl}:${st.C ? 1 : 0}` : S.ley ? `n:${S.ley}` : `o:${S.escala}:${searchOn() ? S.q : ""}`;
    const changed = st.panelKey !== key;
    const enter = st.panelKey !== null && changed;
    st.panelKey = key;
    els.sheetLabel.textContent = sheetLabel();
    if (key.startsWith("o:")) {
      els.ov.hidden = false;
      els.detail.hidden = true;
      $("#cgx-read-a").hidden = census;
      $("#cgx-read-c").hidden = !census;
      $("#cgx-legend").hidden = census;
      $("#cgx-legend-c").hidden = !census;
      if (searchOn()) {
        els.results.innerHTML = resultsHTML();
        els.results.hidden = false;
      } else {
        els.results.hidden = true;
        els.results.replaceChildren();
      }
      if (enter) restartAnim(els.ov, "is-enter");
      return;
    }
    els.ov.hidden = true;
    els.detail.hidden = false;
    if (changed || o.force) {
      els.detail.innerHTML = S.id ? findingPanel(st.M.arcBy.get(S.id)) : S.pl ? billPanel(S.pl) : normPanel(st.M.normBy.get(S.ley));
      els.panelBody.scrollTop = 0;
      if (enter) restartAnim(els.detail, "is-enter");
    }
  }

  /* tooltip */

  function hideTip() {
    els.tip.classList.remove("is-on");
    els.tip.hidden = true;
  }

  function wrapPoint(cx, cy) {
    const r = els.wrap.getBoundingClientRect();
    return { x: cx - r.left + els.wrap.scrollLeft, y: cy - r.top + els.wrap.scrollTop };
  }

  function placeTip(x, y) {
    const host = els.wrap;
    const tw = els.tip.offsetWidth;
    const th = els.tip.offsetHeight;
    const minX = host.scrollLeft + 4;
    const maxX = host.scrollLeft + host.clientWidth - 4;
    let left = x + 14;
    let top = y + 16;
    if (left + tw > maxX) left = Math.max(minX, x - tw - 14);
    const bottom = mobileMQ.matches
      ? window.innerHeight - host.getBoundingClientRect().top + host.scrollTop - 60
      : host.scrollTop + host.clientHeight;
    if (top + th > bottom - 4 && y - th - 12 > host.scrollTop) top = y - th - 12;
    els.tip.style.left = `${Math.round(left)}px`;
    els.tip.style.top = `${Math.round(top)}px`;
  }

  function showTip(lines, x, y) {
    els.tip.replaceChildren(
      ...lines.map(([cls, text]) => {
        const p = document.createElement("p");
        p.className = cls
          .split(" ")
          .map((c) => `tip-${c}`)
          .join(" ");
        p.textContent = text;
        return p;
      }),
    );
    els.tip.hidden = false;
    placeTip(x, y);
    if (!els.tip.classList.contains("is-on")) requestAnimationFrame(() => els.tip.classList.add("is-on"));
  }

  function tipActivos(key) {
    const M = st.M;
    const t = key[0];
    const id = key.slice(2);
    if (t === "b") {
      const fb = M.flagged.get(id);
      const b = fb.bill;
      const n = fb.arcs.length;
      return [
        [`k k--${fb.tone}`, `${b.camara} · ${estadoShort(b.estadoLabel)}`],
        ["t", `${id} · ${nWord(n, "choque", "choques")}`],
        ["m", `${b.grupoKind}: ${b.grupo}${b.autor ? ` · ${b.autor}` : ""}`],
        ["ti", b.titulo],
        ["h", `Clic: abrir ${n === 1 ? "su ficha verificada" : `sus ${n} fichas verificadas`}`],
      ];
    }
    if (t === "n") {
      const nm = M.normBy.get(id);
      return [
        ["k", `Norma vigente · SPIJ ${nm.spij}`],
        ["t", nm.name],
        ["m", `${nWord(nm.arcs.length, "choque", "choques")} en ${nWord(nm.bills.size, "proyecto", "proyectos")}`],
        ["h", "Clic: abrir sus fichas"],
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
    if (t === "c") {
      return [
        ["k k--ok", "Revisado a fondo sin choques"],
        ["t", id],
        ["m", `${b.camara} · ${estadoShort(b.estadoLabel)} · ${b.grupoKind}: ${b.grupo}`],
        ["ti", b.titulo],
        ["h", "Clic: ver la revisión"],
      ];
    }
    return [
      ["k", `${b.camara} · ${estadoShort(b.estadoLabel)}`],
      ["t", id],
      ["m", `${b.grupoKind}: ${b.grupo}${b.autor ? ` · ${b.autor}` : ""} · ${fmtDate(b.fecha)}`],
      ["ti", b.titulo],
      ["h", `${b.review === "note" ? "Escaneado · nota de cita" : "Escaneado sin alerta"} · Clic: abrir la ficha`],
    ];
  }

  function tipCensus(b) {
    const k = censusKind(b);
    const cls = k === "flag" ? `k k--${b.tone}` : k === "clean" ? "k k--ok" : k === "pub" ? "k k--pub" : "k";
    let au = "Fuera del escaneo de activos";
    if (k === "flag") au = nWord(st.M.flagged.get(b.id)?.arcs.length || 0, "choque verificado", "choques verificados");
    else if (k === "clean") au = "Revisado a fondo sin choques";
    else if (k === "quiet") au = b.rev === 2 ? "Escaneado · nota de cita" : "Escaneado sin alerta";
    else if (k === "pub") au = "Publicado en El Peruano";
    return [
      [cls, `${b.camaraFull} · ${b.estado}`],
      ["t", `Expediente ${b.id}`],
      ["m", `Presentado el ${b.fecha} · ${b.grupo}${b.autor ? ` · ${b.autor}` : ""}`],
      ["ti", b.title],
      ["h", `${au} · Clic: abrir la ficha`],
    ];
  }

  /* scale 1 interactions */

  function relatedKeys(key) {
    const M = st.M;
    const t = key[0];
    const id = key.slice(2);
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

  function selKey() {
    const M = st.M;
    if (S.id) return `f:${S.id}`;
    if (S.pl) {
      if (M.flagged.has(S.pl)) return `b:${S.pl}`;
      const b = M.billBy.get(S.pl);
      return b ? `${b.review === "clean" ? "c" : "s"}:${S.pl}` : "";
    }
    return S.ley ? `n:${S.ley}` : "";
  }

  function activosOut(key) {
    if (!filtersOn()) return false;
    const t = key[0];
    const id = key.slice(2);
    if (t === "s" || t === "c" || t === "b") return !billOk(id);
    if (t === "f") return !st.M.arcBy.get(id).pls.some(billOk);
    if (t === "n") return !st.M.normBy.get(id).arcs.some((a) => a.pls.some(billOk));
    return false;
  }

  function applySVG() {
    const sk = selKey();
    const rel = sk ? relatedKeys(sk) : null;
    els.svg.classList.toggle("is-pin", Boolean(sk));
    for (const it of st.items) {
      const k = it.dataset.key;
      const out = activosOut(k);
      it.classList.toggle("is-out", out);
      it.classList.toggle("is-rel", !out && Boolean(rel?.has(k)));
      it.classList.toggle("is-sel", k === sk);
    }
  }

  function focusedItem() {
    const a = document.activeElement;
    return a && els.svg.contains(a) && a.classList.contains("cgm-i") ? a : null;
  }

  function setCur(el) {
    for (const it of st.items) it.setAttribute("tabindex", it === el ? "0" : "-1");
    st.cur = el.dataset.key;
  }

  function heat(el, pt) {
    const key = el ? el.dataset.key : "";
    if (key !== st.hot) {
      st.hot = key;
      const on = key ? relatedKeys(key) : null;
      els.svg.classList.toggle("is-hot", Boolean(key));
      for (const it of st.items) it.classList.toggle("is-on", Boolean(on?.has(it.dataset.key)) && !it.classList.contains("is-out"));
    }
    if (!el) {
      hideTip();
      return;
    }
    let p = pt;
    if (!p) {
      const r = (el.querySelector(".cgm-chip, .cgm-pill, .cgm-bar") || el).getBoundingClientRect();
      p = wrapPoint(r.left + r.width / 2, r.bottom);
    }
    showTip(tipActivos(key), p.x, p.y);
  }

  function drawActivos(W, H) {
    const fin = Number.isFinite(H);
    const T0 = W < 480 ? MAP_T.narrow : W < 900 ? MAP_T.hero : MAP_T.full;
    const T = fin ? { ...T0, barH: Math.round(clamp(H * 0.2, T0.barH, T0.barHMax)) } : T0;
    try {
      st.L = mapOrder(st.M, W, T, fontVars(), fin ? { H } : {});
    } catch {
      app.classList.add("is-failed");
      return;
    }
    const had = focusedItem()?.dataset.key || "";
    const r = mapSVG(els.svg, st.L);
    st.items = r.items;
    st.bands = r.bands;
    st.itemBy = new Map(st.items.map((it) => [it.dataset.key, it]));
    st.hot = "";
    els.svg.classList.remove("is-hot");
    applySVG();
    const cur = st.itemBy.get(st.cur) || st.itemBy.get(selKey()) || r.bands[1][0] || st.items[0];
    if (cur) setCur(cur);
    if (had) st.itemBy.get(had)?.focus({ preventScroll: true });
    app.classList.add("is-ready");
  }

  /* scale 2 interactions */

  function censusRel() {
    const C = st.C;
    if (!C) return null;
    let pls = null;
    if (S.ley) pls = [...st.M.normBy.get(S.ley).bills];
    else if (S.id) pls = st.M.arcBy.get(S.id).pls;
    return pls ? pls.map((pl) => C.byId.get(pl)).filter(Boolean) : null;
  }

  function censusView(pngMode) {
    const t = qTokens();
    const filt = filtersOn() || t.length > 0;
    const dim = pngMode ? PNG_CEN_PAL.dim : st.P?.dim || 0.16;
    const sel = S.pl && st.C ? st.C.byId.get(S.pl) || null : null;
    const parts = [];
    if (filt) parts.push(`Vista filtrada: ${NUM.format(st.C.bills.filter((b) => censusOk(b, t)).length)} de ${NUM.format(st.C.stats.total)} expedientes`);
    if (sel) parts.push(`expediente ${sel.id} destacado`);
    return {
      alphaOf: filt ? (b) => (censusOk(b, t) ? 1 : dim) : null,
      mark: t.length ? (b) => censusOk(b, t) : null,
      rel: censusRel(),
      sel,
      note: parts.length ? `${parts.join(" · ")}. Cada trazo es un expediente del SPLey agrupado por cámara y etapa.` : "",
    };
  }

  function paintC(ctx = els.canvas.getContext("2d")) {
    if (!st.CL) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = st.P.paper;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const v = censusView(false);
    const cur = st.cursor >= 0 ? st.C.bills[st.cursor] : null;
    paintCensus(ctx, st.CL, st.P, { scale: st.dpr, alphaOf: v.alphaOf, mark: v.mark, rel: v.rel, sel: v.sel, selId: v.sel?.id, hover: st.hoverB || cur });
  }

  function repaintC(anim) {
    if (!st.CL) return;
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
    if (!anim || reduceMQ.matches || !els.canvas.width) {
      paintC();
      return;
    }
    const prev = document.createElement("canvas");
    prev.width = els.canvas.width;
    prev.height = els.canvas.height;
    prev.getContext("2d").drawImage(els.canvas, 0, 0);
    const next = document.createElement("canvas");
    next.width = els.canvas.width;
    next.height = els.canvas.height;
    paintC(next.getContext("2d"));
    const ctx = els.canvas.getContext("2d");
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 160);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(prev, 0, 0);
      ctx.globalAlpha = EASE(t);
      ctx.drawImage(next, 0, 0);
      ctx.globalAlpha = 1;
      if (t < 1) st.raf = requestAnimationFrame(step);
      else {
        st.raf = 0;
        paintC();
      }
    };
    st.raf = requestAnimationFrame(step);
  }

  function drawCensus(W, H) {
    if (!st.C) {
      els.cload.hidden = false;
      els.canvas.hidden = true;
      return;
    }
    els.cload.hidden = true;
    els.canvas.hidden = false;
    const narrow = W < 640;
    st.CL = indexLayout(censusLayout(st.C, W, H, narrow ? CEN_T.narrow : CEN_T.screen, fontVars(), narrow ? "narrow" : "wide"));
    st.dpr = clamp(window.devicePixelRatio || 1, 1, 3);
    st.P = censusPalette();
    els.canvas.width = Math.round(W * st.dpr);
    els.canvas.height = Math.round(st.CL.H * st.dpr);
    els.canvas.style.width = `${W}px`;
    els.canvas.style.height = `${st.CL.H}px`;
    const cs = st.C.stats;
    els.canvas.setAttribute(
      "aria-label",
      `Censo bicameral ${st.d.meta.periodo}: ${NUM.format(cs.total)} expedientes, uno por trazo, agrupados por cámara y etapa. ${NUM.format(cs.published)} publicados en El Peruano, ${NUM.format(cs.quiet)} activos escaneados sin alerta, ${NUM.format(cs.clean)} revisados sin choques y ${NUM.format(cs.flagged)} con choques verificados. Use las flechas para recorrer los expedientes y Enter para abrir la ficha.`,
    );
    paintC();
    app.classList.add("is-ready");
  }

  function hitAt(ev) {
    if (!st.CL) return null;
    const r = els.canvas.getBoundingClientRect();
    return hitCensus(st.CL, ev.clientX - r.left, ev.clientY - r.top);
  }

  function tickPoint(b) {
    const at = st.CL?.at.get(b.i);
    if (!at) return null;
    const r = els.canvas.getBoundingClientRect();
    return wrapPoint(r.left + at.row.x0 + at.j * st.CL.p + st.CL.bw / 2, r.top + at.row.y + at.row.h);
  }

  /* layout, scale switch and selection */

  function avail() {
    const cs = getComputedStyle(els.wrap);
    const W = Math.floor(els.wrap.clientWidth - Number.parseFloat(cs.paddingLeft) - Number.parseFloat(cs.paddingRight));
    const H = Math.floor(els.wrap.clientHeight - Number.parseFloat(cs.paddingTop) - Number.parseFloat(cs.paddingBottom));
    return { W, H: mobileMQ.matches ? Number.POSITIVE_INFINITY : Math.max(300, H) };
  }

  function draw() {
    if (!st.M) return;
    const { W, H } = avail();
    if (W < 120) return;
    st.key = `${els.wrap.clientWidth}x${els.wrap.clientHeight}x${S.escala}`;
    if (S.escala === "activos") drawActivos(W, H);
    else drawCensus(W, H);
  }
  const schedule = rafOnce(draw);

  function crossfade(show, hide, anim) {
    clearTimeout(st.xf);
    if (!anim || reduceMQ.matches) {
      hide.hidden = true;
      hide.classList.remove("is-out");
      show.hidden = false;
      show.classList.remove("is-out");
      return;
    }
    show.classList.add("is-out");
    show.hidden = false;
    void show.offsetWidth;
    requestAnimationFrame(() => {
      show.classList.remove("is-out");
      hide.classList.add("is-out");
    });
    st.xf = setTimeout(() => {
      hide.hidden = true;
      hide.classList.remove("is-out");
    }, 240);
  }

  function renderScale(anim) {
    const census = S.escala === "censo";
    app.dataset.escala = S.escala;
    hideTip();
    st.hoverB = null;
    buildControls();
    syncControls();
    renderHead();
    renderPanel();
    crossfade(census ? els.lC : els.lA, census ? els.lA : els.lC, anim);
    draw();
    if (census && !st.C) {
      loadCensus().catch(() => {
        els.cload.textContent = "No se pudo cargar el censo. Los datos están en /congreso-census.json.";
      });
    }
  }

  function setScale(next) {
    if (next === S.escala) return;
    S.escala = next;
    writeURL(true);
    renderScale(true);
  }

  function openSheet(on) {
    els.panel.classList.toggle("is-open", on);
    els.sheet.setAttribute("aria-expanded", String(on));
  }

  function afterSelect(o = {}) {
    writeURL(o.push !== false);
    syncControls();
    renderPanel({ force: true });
    if (S.escala === "activos") applySVG();
    else repaintC(false);
    if (o.open && mobileMQ.matches) openSheet(true);
    if (S.pl && !st.M.billBy.has(S.pl) && !st.C) {
      loadCensus()
        .then(() => renderPanel({ force: true }))
        .catch(() => {});
    }
  }

  function selectPl(pl, o) {
    S.pl = pl;
    S.id = "";
    S.ley = "";
    afterSelect(o);
  }

  function selectId(id, o) {
    S.id = id;
    S.pl = "";
    S.ley = "";
    afterSelect(o);
  }

  function selectLey(ley, o) {
    S.ley = ley;
    S.pl = "";
    S.id = "";
    afterSelect(o);
  }

  function clearSel(o) {
    S.pl = "";
    S.id = "";
    S.ley = "";
    afterSelect(o);
  }

  function renderFilters(push = false) {
    writeURL(push);
    syncControls();
    renderHead();
    renderPanel();
    if (S.escala === "activos") applySVG();
    else repaintC(true);
  }

  function loadCensus() {
    if (st.censusP) return st.censusP;
    st.censusP = getJSON(app.dataset.census)
      .then((raw) => {
        st.C = censusModel(raw, st.M);
        if (S.pl && !st.M.billBy.has(S.pl) && !st.C.byId.has(S.pl)) {
          S.pl = "";
          writeURL(false);
        }
        buildControls();
        syncControls();
        renderHead();
        renderPanel({ force: Boolean(S.pl) });
        if (S.escala === "censo") draw();
        return st.C;
      })
      .catch((e) => {
        st.censusP = null;
        throw e;
      });
    return st.censusP;
  }

  /* events: scale 1 */

  const plainClick = (ev) => ev.button === 0 && !(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey);

  els.svg.addEventListener("pointerover", (ev) => {
    if (ev.pointerType && ev.pointerType !== "mouse") return;
    const el = ev.target.closest(".cgm-i");
    if (el) heat(el, wrapPoint(ev.clientX, ev.clientY));
  });
  els.svg.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse" || !st.hot) return;
    const el = ev.target.closest(".cgm-i");
    if (el && el.dataset.key === st.hot) {
      const p = wrapPoint(ev.clientX, ev.clientY);
      placeTip(p.x, p.y);
    }
  });
  els.svg.addEventListener("pointerout", (ev) => {
    if (ev.pointerType && ev.pointerType !== "mouse") return;
    const el = ev.target.closest(".cgm-i");
    if (!el || el.contains(ev.relatedTarget)) return;
    if (ev.relatedTarget?.closest?.(".cgm-i")) return;
    heat(focusedItem());
  });
  els.svg.addEventListener("focusin", (ev) => {
    const el = ev.target.closest(".cgm-i");
    if (!el) return;
    setCur(el);
    heat(el);
  });
  els.svg.addEventListener("focusout", (ev) => {
    if (!els.svg.contains(ev.relatedTarget)) heat(null);
  });
  els.svg.addEventListener("click", (ev) => {
    const el = ev.target.closest(".cgm-i");
    if (!el || !plainClick(ev)) return;
    ev.preventDefault();
    heat(null);
    const key = el.dataset.key;
    const id = key.slice(2);
    if (key[0] === "f") selectId(id, { open: true });
    else if (key[0] === "n") selectLey(id, { open: true });
    else selectPl(id, { open: true });
  });
  els.svg.addEventListener("keydown", (ev) => {
    const el = ev.target.closest(".cgm-i");
    if (!el) return;
    if (ev.key === " ") {
      ev.preventDefault();
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
      return;
    }
    const bands = st.bands;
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

  /* events: scale 2 */

  els.canvas.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse" || !st.CL) return;
    const h = hitAt(ev);
    const b = h ? h.b : null;
    if (b !== st.hoverB) {
      st.hoverB = b;
      if (!st.raf) paintC();
    }
    els.canvas.style.cursor = b ? "pointer" : "default";
    if (!b) {
      hideTip();
      return;
    }
    const p = wrapPoint(ev.clientX, ev.clientY);
    showTip(tipCensus(b), p.x, p.y);
  });
  els.canvas.addEventListener("pointerleave", (ev) => {
    if (ev.pointerType !== "mouse") return;
    hideTip();
    if (st.hoverB) {
      st.hoverB = null;
      if (!st.raf) paintC();
    }
  });
  els.canvas.addEventListener("click", (ev) => {
    const h = hitAt(ev);
    if (!h) return;
    selectPl(h.b.id, { open: true });
  });
  els.canvas.addEventListener("keydown", (ev) => {
    if (!st.C || !st.CL) return;
    const n = st.C.bills.length;
    const start = S.pl && st.C.byId.has(S.pl) ? st.C.byId.get(S.pl).i : 0;
    let c = st.cursor < 0 ? start : st.cursor;
    if (ev.key === "ArrowRight") c += 1;
    else if (ev.key === "ArrowLeft") c -= 1;
    else if (ev.key === "ArrowDown") c += 10;
    else if (ev.key === "ArrowUp") c -= 10;
    else if (ev.key === "Home") c = 0;
    else if (ev.key === "End") c = n - 1;
    else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (st.cursor >= 0) selectPl(st.C.bills[st.cursor].id, { open: true });
      return;
    } else return;
    ev.preventDefault();
    st.cursor = clamp(c, 0, n - 1);
    const b = st.C.bills[st.cursor];
    paintC();
    const p = tickPoint(b);
    if (p) showTip(tipCensus(b), p.x, p.y);
  });
  els.canvas.addEventListener("blur", () => {
    if (st.cursor < 0) return;
    st.cursor = -1;
    hideTip();
    paintC();
  });

  /* events: bar, head and drawer */

  for (const a of els.scale) {
    a.addEventListener("click", (ev) => {
      if (!plainClick(ev)) return;
      ev.preventDefault();
      setScale(a.dataset.escala);
    });
  }
  els.form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!searchOn()) return;
    const first = els.results.querySelector("a[data-pl]");
    if (first) selectPl(first.getAttribute("data-pl"), { open: true });
  });
  els.camara.addEventListener("change", () => {
    S.camara = els.camara.value;
    renderFilters();
  });
  els.estado.addEventListener("change", () => {
    S.estado = els.estado.value;
    renderFilters();
  });
  els.ley.addEventListener("change", () => {
    if (els.ley.value) selectLey(els.ley.value, { open: true });
    else clearSel();
  });
  let qt = 0;
  els.q.addEventListener("input", () => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      S.q = els.q.value.trim().slice(0, 120);
      if (S.q && !st.C) {
        loadCensus()
          .then(() => renderFilters())
          .catch(() => {});
      }
      renderFilters();
    }, 140);
  });

  els.head.addEventListener("click", (ev) => {
    const f = ev.target.closest("[data-clear-f]");
    if (f) {
      S[f.getAttribute("data-clear-f")] = "";
      renderFilters();
      return;
    }
    if (ev.target.closest("[data-clear-all]")) {
      S.camara = "";
      S.estado = "";
      S.bancada = "";
      S.q = "";
      renderFilters();
    }
  });

  async function onCopy(btn) {
    const f = st.M.arcBy.get(btn.dataset.f)?.f;
    if (!f) return;
    const text = f.observacion || f.cite || "";
    const ok = await copyText(text);
    flash(btn, ok ? "Observación copiada" : "Copie la observación abajo", ok);
    toast(ok ? "Observación técnica copiada al portapapeles." : "El navegador bloqueó el portapapeles: la observación quedó seleccionada abajo.");
    if (ok) return;
    const host = btn.closest(".cg-foot") || btn.parentElement;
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

  async function onCardPNG(btn) {
    const f = st.M.arcBy.get(btn.dataset.f)?.f;
    if (!f) return;
    btn.disabled = true;
    try {
      const cv = await renderCard(f, st.d.meta.corteCorto, 1);
      await download(cv, `leyes-pe-congreso-${f.sides[0].bill.id}-${f.id.toLowerCase()}.png`);
      toast("PNG de ficha de 1200 × 675 descargado.");
    } catch {
      toast("No se pudo generar el PNG de la ficha.");
    } finally {
      btn.disabled = false;
    }
  }

  els.panel.addEventListener("click", (ev) => {
    const t = ev.target;
    const plain = !(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey);
    const plA = t.closest("a[data-pl]");
    if (plA && plain) {
      ev.preventDefault();
      selectPl(plA.getAttribute("data-pl"), { open: true });
      return;
    }
    const leyA = t.closest("a[data-ley]");
    if (leyA && plain) {
      ev.preventDefault();
      selectLey(leyA.getAttribute("data-ley"), { open: true });
      return;
    }
    const fA = t.closest("a[data-f]");
    if (fA && plain) {
      ev.preventDefault();
      selectId(fA.getAttribute("data-f"), { open: true });
      return;
    }
    if (t.closest("[data-clear]")) {
      clearSel();
      return;
    }
    const bn = t.closest("button[data-bancada]");
    if (bn) {
      S.bancada = bn.getAttribute("data-bancada");
      S.pl = "";
      S.id = "";
      S.ley = "";
      if (S.escala !== "censo") {
        S.escala = "censo";
        writeURL(true);
        renderScale(true);
      } else renderFilters(true);
      return;
    }
    const copy = t.closest(".cgx-copy");
    if (copy) {
      onCopy(copy);
      return;
    }
    const png = t.closest(".cgx-cardpng");
    if (png) onCardPNG(png);
  });
  els.sheet.addEventListener("click", () => openSheet(!els.panel.classList.contains("is-open")));

  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || ev.target.closest("input, select, textarea")) return;
    if (els.panel.classList.contains("is-open")) openSheet(false);
    else if (S.pl || S.id || S.ley) clearSel();
    else heat(null);
  });

  window.addEventListener("popstate", () => {
    if (!st.M) return;
    const was = S.escala;
    readURL();
    if (was !== S.escala) {
      renderScale(true);
      return;
    }
    buildControls();
    syncControls();
    renderHead();
    renderPanel({ force: true });
    if (S.escala === "activos") applySVG();
    else repaintC(true);
  });

  /* PNG export of whichever scale is active */

  async function makePNG(escala = S.escala, scale = 1) {
    if (escala === "censo") {
      const C = await loadCensus();
      return renderCensusPNG(C, censusView(true), scale);
    }
    const sk = selKey();
    const rel = sk ? relatedKeys(sk) : null;
    const parts = [];
    if (filtersOn()) parts.push(`Vista filtrada: ${NUM.format(matchCount())} de ${NUM.format(st.d.stats.scanned)} expedientes activos`);
    if (sk) {
      const what = sk[0] === "n" ? st.M.normBy.get(S.ley).short : sk[0] === "f" ? `hallazgo #${st.M.arcBy.get(S.id).n}` : `expediente ${S.pl}`;
      parts.push(`${what} destacado`);
    }
    return renderActivosPNG(
      st.M,
      {
        alphaOf: (key) => (activosOut(key) || (rel && !rel.has(key)) ? 0.16 : 1),
        note: parts.length ? `${parts.join(" · ")}. ${NUM.format(st.d.stats.findings)} choques verificados palabra por palabra contra el SPIJ.` : "",
      },
      scale,
    );
  }

  els.png.addEventListener("click", async () => {
    if (!st.M) return;
    els.png.disabled = true;
    try {
      const census = S.escala === "censo";
      const cv = await makePNG(S.escala, 1);
      await download(cv, census ? "leyes-pe-congreso-censo-1155-expedientes.png" : "leyes-pe-congreso-mapa-102-activos.png");
      toast("PNG de 1200 × 675 descargado.");
    } catch {
      toast("No se pudo generar el PNG.");
    } finally {
      els.png.disabled = false;
    }
  });

  /* boot */

  new ResizeObserver(() => {
    const key = `${els.wrap.clientWidth}x${els.wrap.clientHeight}x${S.escala}`;
    if (key !== st.key) schedule();
  }).observe(els.wrap);
  new MutationObserver(() => {
    if (S.escala === "censo" && st.CL) {
      st.P = censusPalette();
      paintC();
    }
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if (document.fonts?.ready) document.fonts.ready.then(schedule);
  mobileMQ.addEventListener("change", () => {
    openSheet(false);
    schedule();
  });

  initTheme();

  const ready = getJSON(app.dataset.src)
    .then((d) => {
      st.d = d;
      st.M = mapModel(d);
      readURL();
      writeURL(false);
      renderScale(false);
      if (S.escala === "censo" || (S.pl && !st.M.billBy.has(S.pl))) loadCensus().catch(() => {});
      else setTimeout(() => loadCensus().catch(() => {}), 1200);
      if ((S.pl || S.id || S.ley) && mobileMQ.matches) openSheet(true);
      return true;
    })
    .catch(() => {
      app.classList.add("is-failed");
      els.head.innerHTML = `<p class="m-hint">No se pudo cargar el mapa. Los datos están en <a href="/congreso.json">congreso.json</a>.</p>`;
      return false;
    });

  window.leyesCongresoMapa = {
    ready: () => ready,
    census: () => loadCensus().then(() => true),
    state: () => ({ ...S, census: Boolean(st.C) }),
    png: async (escala = S.escala, scale = 1) => (await makePNG(escala, scale)).toDataURL("image/png"),
    layout: () => ({
      escala: S.escala,
      activos: st.L
        ? { W: st.L.W, H: st.L.H, p: st.L.p, bw: st.L.bw, bars: st.L.bars.length, chips: st.L.chips.length, arcs: st.L.arcs.length, pills: st.L.pills.length, style: st.L.plan.style }
        : null,
      censo: st.CL
        ? { W: st.CL.W, H: st.CL.H, p: st.CL.p, bw: st.CL.bw, tick: st.CL.tick, rows: st.CL.rows.length, ticks: st.CL.at.size, chips: st.CL.chips.length, gutter: st.CL.LW }
        : null,
      items: st.items.length,
    }),
  };
})();
