(() => {
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const words = (n, one, many) => `${miles(n)} ${n === 1 ? one : many}`;
  const joinY = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
  const leadInt = (s) => {
    const m = /^(\d+)/.exec(s || "");
    return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
  };
  const SVGNS = "http://www.w3.org/2000/svg";
  const TAU = Math.PI * 2;
  const TONE = {
    contradiccion: "alert",
    remision: "alert",
    inexistente: "alert",
    derogada: "alert",
    entidad: "amber",
    numeracion: "amber",
  };

  function artLabel(num, cap = true) {
    if (!num) return "";
    const w = cap ? "Art." : "art.";
    if (num.startsWith("TP-")) return `${w} ${num.slice(3)} del Título Preliminar`;
    if (num.toUpperCase() === "UNICO") return cap ? "Artículo único" : "artículo único";
    if (num === "PREAMBULO") return cap ? "Preámbulo" : "preámbulo";
    return `${w} ${num}`;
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

  function onTheme(fn) {
    new MutationObserver(fn).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  async function getJSON(url) {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.json();
  }

  function svgEl(tag, attrs, text) {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  /* palette: every color comes from the CSS theme tokens */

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

  const rgbCss = (c, a = 1) =>
    a >= 1
      ? `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`
      : `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const mix = (a, b, t) => [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t)];

  function palette() {
    const cs = getComputedStyle(root);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const dark = root.getAttribute("data-theme") === "dark";
    const paper = rgb(v("--paper", "#faf9f6"));
    const ink = rgb(v("--ink", "#141413"));
    const alert = rgb(v("--alert", "#9e2a2b"));
    const amber = rgb(v("--amber", "#9a6324"));
    return {
      dark,
      paper: rgbCss(paper),
      ink: rgbCss(ink),
      ink2: v("--ink-2", "#3a3833"),
      mute: v("--mute", "#6b675e"),
      hair: v("--hair", "#e4e0d8"),
      hair2: v("--hair-2", "#cfc8ba"),
      alert: rgbCss(alert),
      amber: rgbCss(amber),
      live: v("--live", "#1b5e4a"),
      alertSoft: rgbCss(alert, 0.34),
      amberSoft: rgbCss(amber, 0.34),
      cell: rgbCss(mix(ink, paper, dark ? 0.34 : 0.27)),
      cellSoft: rgbCss(mix(ink, paper, dark ? 0.24 : 0.15)),
      cellDim: rgbCss(mix(ink, paper, dark ? 0.12 : 0.08)),
      rep: rgbCss(mix(ink, paper, dark ? 0.52 : 0.44)),
      repDim: rgbCss(mix(ink, paper, dark ? 0.2 : 0.16)),
      repTiny: rgbCss(mix(ink, paper, dark ? 0.16 : 0.11)),
      hatch: rgbCss(mix(ink, paper, dark ? 0.3 : 0.24)),
      arc: rgbCss(mix(ink, paper, dark ? 0.62 : 0.55), dark ? 0.42 : 0.38),
      arcFaint: rgbCss(mix(ink, paper, dark ? 0.62 : 0.55), 0.12),
      mono: v("--mono", "ui-monospace, monospace"),
      sans: v("--sans", "system-ui, sans-serif"),
      serif: v("--serif", "Georgia, serif"),
    };
  }

  function setSpacing(ctx, px) {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
  }

  /* data */

  function decodeNums(s) {
    const out = [];
    for (const tok of s ? s.split(",") : []) {
      const i = tok.indexOf("~");
      if (i > 0) {
        const a = Number(tok.slice(0, i));
        const b = Number(tok.slice(i + 1));
        for (let k = a; k <= b; k++) out.push(String(k));
      } else out.push(tok);
    }
    return out;
  }

  const numsOf = (l) => {
    if (!l._nums) l._nums = decodeNums(l.nums);
    return l._nums;
  };

  function prep(raw) {
    const D = raw;
    D.byId = new Map();
    D.laws.forEach((l, i) => {
      l.i = i;
      l.repSet = new Set(l.rep);
      l.marks = [];
      l.out = [];
      l.inn = [];
      l.ghosts = [];
      D.byId.set(l.id, l);
    });
    D.ramaBy = new Map(D.ramas.map((r) => [r.key, r]));
    D.typeBy = new Map(D.types.map((t) => [t.key, t]));
    D.caseBy = new Map(D.cases.map((c) => [c.n, c]));
    D.markBy = new Map();
    for (const m of D.marks) {
      D.byId.get(m.law).marks.push(m);
      D.markBy.set(m.id, m);
    }
    for (const b of D.broken) {
      const s = D.byId.get(b.src);
      const t = D.byId.get(b.dst);
      s.out.push(b);
      if (t !== s) t.inn.push(b);
      if (b.to === "ghost") {
        let g = t.ghosts.find((x) => x.art === b.dstArt);
        if (!g) {
          g = { art: b.dstArt, label: b.label, law: t, broken: [] };
          t.ghosts.push(g);
        }
        g.broken.push(b);
        b.ghost = g;
      }
    }
    for (const l of D.laws) l.ghosts.sort((a, b) => leadInt(a.art) - leadInt(b.art) || a.art.localeCompare(b.art));
    return D;
  }

  function ghostGroupLabel(l) {
    const gs = l.ghosts;
    if (gs.length === 1) return gs[0].label;
    const notes = gs.map((g) => g.label.split(": ").slice(1).join(": "));
    if (notes.every((n) => n === notes[0])) return `Arts. ${joinY(gs.map((g) => g.art))}: ${notes[0]}`;
    return gs.map((g) => g.label).join(" · ");
  }

  function describe(D) {
    const s = D.stats;
    return (
      `El plano de la legislación peruana: ${s.laws} normas y ${miles(s.articles)} artículos, ` +
      `${miles(s.inForce)} vigentes y ${miles(s.repealed)} derogados, con ${s.published} hallazgos verificados ` +
      `y ${s.broken} remisiones rotas.`
    );
  }

  /* overview layout: one block per law, articles in column-major order, laws flowed on shelves by rama */

  const blockRows = (n, R) => Math.max(1, Math.min(R, Math.ceil(Math.sqrt(n))));

  function pack(laws, W, R, p, g, bg, rg, gs, widowMin) {
    const dims = (l) => {
      const rows = blockRows(l.n, R);
      const cols = Math.ceil(l.n / rows);
      return { rows, cols, w: cols * p - g, gw: l.ghosts.length ? bg + gs : 0 };
    };
    const shelves = [];
    let cur = null;
    let x = 0;
    let prev = null;
    for (let i = 0; i < laws.length; i++) {
      const l = laws[i];
      const d = dims(l);
      if (d.w + d.gw > W || l.ghosts.length * (gs + g) > d.rows * p) return null;
      const startsRun = Boolean(cur?.items.length) && l.rama !== prev;
      let lead = cur?.items.length ? (startsRun ? rg : bg) : 0;
      let brk = !cur || x + lead + d.w + d.gw > W;
      if (!brk && startsRun) {
        let xx = x + lead;
        let j = i;
        while (j < laws.length && laws[j].rama === l.rama) {
          const dj = j === i ? d : dims(laws[j]);
          const lj = j === i ? 0 : bg;
          if (xx + lj + dj.w + dj.gw > W) break;
          xx += lj + dj.w + dj.gw;
          j++;
        }
        if (j < laws.length && laws[j].rama === l.rama && xx - x - lead < widowMin) brk = true;
      }
      if (brk) {
        cur = { items: [], used: 0 };
        shelves.push(cur);
        x = 0;
        lead = 0;
      }
      cur.items.push({ l, x: x + lead, ...d });
      x += lead + d.w + d.gw;
      cur.used = x;
      prev = l.rama;
    }
    let ragged = 0;
    for (let i = 0; i < shelves.length - 1; i++) ragged += W - shelves[i].used;
    return { shelves, ragged };
  }

  function layoutOverview(D, o) {
    const dpr = o.dpr;
    const W = Math.max(60, Math.floor(o.W * dpr));
    const H = Math.max(60, Math.floor(o.H * dpr));
    const band = Math.round(o.band * dpr);
    const gapY = Math.round(o.gapY * dpr);
    const maxC = Math.max(2, Math.round((o.maxCell || 8) * dpr));
    const widowMin = Math.max(W * 0.1, Math.round(56 * dpr));
    const metrics = (c, g) => {
      const p = c + g;
      const bg = Math.max(2 * g, Math.round(p * 1.25));
      return { c, g, p, bg, rg: bg + Math.max(2 * g, Math.round(p * 1.6)), gs: 2 * c + g };
    };
    const cands = [];
    for (let c = maxC; c >= 1; c--) {
      const gs = new Set([Math.max(1, Math.round(c * 0.28)), Math.max(1, Math.round(c * 0.17))]);
      for (const g of gs) if (g <= c) cands.push(metrics(c, g));
    }
    cands.sort((a, b) => b.p - a.p || b.c - a.c);
    let best = null;
    for (const m of cands) {
      if (best) break;
      for (let R = 6; R <= 96; R++) {
        const pk = pack(D.laws, W, R, m.p, m.g, m.bg, m.rg, m.gs, widowMin);
        if (!pk) continue;
        const sh = band + R * m.p - m.g;
        const total = pk.shelves.length * (sh + gapY) - gapY;
        if (total > H) continue;
        const waste = (H - total) * W + pk.ragged * sh;
        if (!best || waste < best.waste) best = { ...m, R, sh, total, waste, shelves: pk.shelves };
      }
    }
    if (!best) {
      const m = metrics(1, 1);
      for (let R = 6; R <= 160; R++) {
        const pk = pack(D.laws, W, R, m.p, m.g, m.bg, m.rg, m.gs, widowMin);
        if (!pk) continue;
        const sh = band + R * m.p - m.g;
        const total = pk.shelves.length * (sh + gapY) - gapY;
        if (!best || total < best.total) best = { ...m, R, sh, total, waste: 0, shelves: pk.shelves };
      }
    }
    const L = best;
    const S = L.shelves.length;
    const spare = Math.max(0, H - L.total);
    const extra = S > 1 ? Math.min(Math.floor(spare / (S + 1)), Math.round(16 * dpr)) : 0;
    const used = L.total + extra * (S - 1);
    const y0 = Math.max(0, Math.floor((H - used) / 2));
    const blocks = new Array(D.laws.length);
    const runs = [];
    L.shelves.forEach((sh, si) => {
      const top = y0 + si * (L.sh + gapY + extra);
      const cellsTop = top + band;
      const k = sh.items.length;
      let slack = si === S - 1 || k < 2 ? 0 : W - sh.used;
      if (slack > (k - 1) * L.bg * 3) slack = 0;
      sh.items.forEach((it, i) => {
        const x = it.x + (slack ? Math.round((slack * i) / (k - 1)) : 0);
        const h = it.rows * L.p - L.g;
        const y = cellsTop + L.R * L.p - L.g - h;
        const B = { l: it.l, x, y, w: it.w, h, rows: it.rows, cols: it.cols, gw: it.gw, shelf: si, top, base: y + h, ghosts: [] };
        it.l.ghosts.forEach((gh, j) => {
          B.ghosts.push({ gh, x: x + it.w + L.bg, y: y + j * (L.gs + L.g), s: L.gs });
        });
        blocks[it.l.i] = B;
        const prev = runs[runs.length - 1];
        if (prev && prev.shelf === si && prev.rama === it.l.rama) prev.x1 = x + it.w + it.gw;
        else {
          const cont = runs.some((r) => r.rama === it.l.rama);
          runs.push({ rama: it.l.rama, shelf: si, top, x0: x, x1: x + it.w + it.gw, cont });
        }
      });
    });
    return {
      kind: "overview",
      W,
      H,
      dpr,
      c: L.c,
      g: L.g,
      p: L.p,
      R: L.R,
      bg: L.bg,
      band,
      blocks,
      runs,
      markR: Math.max(1.5 * dpr, L.p * 0.8),
    };
  }

  function cellC(G, B, k) {
    return {
      x: B.x + Math.floor(k / B.rows) * G.p + G.c / 2,
      y: B.y + (k % B.rows) * G.p + G.c / 2,
    };
  }

  function ghostPos(B, ghost) {
    return B.ghosts.find((x) => x.gh === ghost) || B.ghosts[0];
  }

  function brokenEnds(G, D, b) {
    const sB = G.blocks[D.byId.get(b.src).i];
    const tB = G.blocks[D.byId.get(b.dst).i];
    const s = cellC(G, sB, b.srcIdx);
    let t;
    if (b.to === "cell") t = cellC(G, tB, b.dstIdx);
    else if (b.to === "ghost") {
      const gp = ghostPos(tB, b.ghost);
      t = { x: gp.x + gp.s / 2, y: gp.y };
    } else t = { x: tB.x + tB.w / 2, y: tB.y };
    return { s, t, tB };
  }

  /* drawing primitives */

  function hatchRect(ctx, x, y, w, h, step, color, lw) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let d = -h; d < w; d += step) {
      ctx.moveTo(x + d, y + h);
      ctx.lineTo(x + d + h, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function arrowHead(ctx, t, ang, size, color) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x - size * Math.cos(ang) + size * 0.55 * Math.sin(ang), t.y - size * Math.sin(ang) - size * 0.55 * Math.cos(ang));
    ctx.lineTo(t.x - size * Math.cos(ang) - size * 0.55 * Math.sin(ang), t.y - size * Math.sin(ang) + size * 0.55 * Math.cos(ang));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function liftArc(ctx, s, t, o) {
    const dx = t.x - s.x;
    const d = Math.hypot(dx, t.y - s.y) || 1;
    const lift = clamp(d * 0.32, 5 * o.dpr, 130 * o.dpr);
    const top = Math.max(o.minY ?? 1, Math.min(s.y, t.y) - lift);
    const c1x = s.x + dx * 0.12;
    const c2x = s.x + dx * 0.88;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.bezierCurveTo(c1x, top, c2x, top, t.x, t.y);
    };
    if (o.halo) {
      ctx.setLineDash([]);
      path();
      ctx.strokeStyle = o.halo;
      ctx.lineWidth = o.width + 2.4 * o.dpr;
      ctx.stroke();
    }
    path();
    ctx.setLineDash(o.dash || []);
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.width;
    ctx.stroke();
    ctx.setLineDash([]);
    if (o.head) arrowHead(ctx, t, Math.atan2(t.y - top, t.x - c2x), o.head, o.color);
  }

  function dot(ctx, x, y, r, fill, ring, ringW) {
    if (ringW > 0) {
      ctx.beginPath();
      ctx.arc(x, y, r + ringW, 0, TAU);
      ctx.fillStyle = ring;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function fitText(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    let t = text;
    while (t.length > 2 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
    return t.length > 2 ? `${t.trimEnd()}…` : "";
  }

  /* overview painter */

  function bandLabels(ctx, G, D, P, S) {
    const dpr = G.dpr;
    const boxes = S.PL ? S.PL.boxes.map((b) => b.slice()) : [];
    const out = [];
    const pad = Math.round(5 * dpr);
    const free = (x0, x1, y0, y1) =>
      x0 >= 0 && x1 <= G.W && boxes.every((b) => x1 + pad <= b[0] || x0 >= b[1] || y1 <= b[2] || y0 >= b[3]);
    const base = (top) => top + G.band - Math.round(3 * dpr);
    const fR = `500 ${Math.round(S.big ? 9 : 8) * dpr}px ${P.mono}`;
    const fL = `500 ${Math.round((S.big ? 10.5 : 9.5) * dpr)}px ${P.sans}`;
    const fG = `500 ${Math.round((S.big ? 9.5 : 8.5) * dpr)}px ${P.mono}`;
    const ls = 0.7 * dpr;

    ctx.font = fR;
    setSpacing(ctx, ls);
    G.runs.forEach((run, i) => {
      const next = G.runs[i + 1];
      const limit = (next && next.shelf === run.shelf ? next.x0 : G.W) - pad;
      const full = D.ramaBy.get(run.rama).short.toUpperCase();
      const fw = ctx.measureText(full).width;
      const y0 = run.top;
      const y1 = run.top + G.band;
      let x = run.x0;
      for (let tries = 0; tries < 3; tries++) {
        const over = boxes.filter((b) => b[0] < x + fw && b[1] > x && b[2] < y1 && b[3] > y0);
        if (!over.length) break;
        x = Math.max(...over.map((b) => b[1])) + Math.round(2 * dpr);
      }
      if (x >= limit) return;
      const text = run.cont ? (fw <= limit - x ? full : "") : fitText(ctx, full, limit - x);
      if (!text) return;
      const w = ctx.measureText(text).width;
      if (!free(x, x + w, y0, y1)) return;
      out.push({ text, x, y: base(run.top), font: fR, color: P.mute, ls });
      boxes.push([x, x + w + pad, y0, y1]);
    });
    setSpacing(ctx, 0);

    ctx.font = fL;
    const order = G.blocks.filter(Boolean).filter((B) => B.l.major || S.labelAll);
    order.sort((a, b) => Number(b.l.major) - Number(a.l.major) || b.l.n - a.l.n);
    for (const B of order) {
      const text = B.l.lbl;
      const w = ctx.measureText(text).width;
      if (!B.l.major && w > B.w + B.gw + G.bg) continue;
      let x = B.x;
      const y0 = B.top;
      const y1 = B.top + G.band;
      for (let tries = 0; tries < 3 && !free(x, x + w, y0, y1); tries++) {
        const over = boxes.filter((b) => b[0] < x + w + pad && b[1] > x && b[2] < y1 && b[3] > y0);
        if (!over.length) break;
        x = Math.max(x, ...over.map((b) => b[1]));
      }
      if (x > B.x + B.w || !free(x, x + w, y0, y1)) continue;
      out.push({ text, x, y: base(B.top), font: fL, color: S.rama && B.l.rama !== S.rama ? P.hair2 : P.ink2, ls: 0 });
      boxes.push([x, x + w + pad, B.top, B.top + G.band]);
    }

    if (S.ghostLabels) {
      ctx.font = fG;
      const pinned = new Set(S.PL ? S.PL.pins.filter((q) => q.label && q.c.pin.at === "ghost").map((q) => q.c.pin.law) : []);
      for (const B of G.blocks) {
        if (!B?.ghosts.length || pinned.has(B.l.id)) continue;
        const text = ghostGroupLabel(B.l);
        const w = ctx.measureText(text).width;
        const gx = B.ghosts[0].x;
        const gr = gx + B.ghosts[0].s;
        for (const x of [gx, gr - w, B.x + B.w - w]) {
          if (free(x, x + w, B.top, B.top + G.band)) {
            out.push({ text, x, y: base(B.top), font: fG, color: P.alert, ls: 0 });
            boxes.push([x, x + w + pad, B.top, B.top + G.band]);
            break;
          }
        }
      }
    }
    return out;
  }

  function paintOverview(ctx, G, D, P, S) {
    const { c, p, dpr } = G;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, S.ox || 0, S.oy || 0);
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = P.paper;
    ctx.fillRect(0, 0, G.W, G.H);
    const lw = Math.max(1, Math.round(dpr));

    for (const run of G.runs) {
      const dim = S.rama && run.rama !== S.rama;
      ctx.fillStyle = dim ? P.hair : P.hair2;
      ctx.fillRect(run.x0, run.top, run.x1 - run.x0, lw);
      if (run.cont) continue;
      ctx.fillStyle = dim ? P.hair2 : P.ink;
      ctx.fillRect(run.x0, run.top, Math.max(lw, Math.round(2 * dpr)), Math.round(4 * dpr));
    }

    for (const B of G.blocks) {
      if (!B) continue;
      const l = B.l;
      const dim = Boolean(S.rama) && l.rama !== S.rama;
      if (l.status !== "inForce") {
        hatchRect(ctx, B.x, B.y, B.w, B.h, Math.max(3, Math.round(p * 1.5)), dim ? P.cellDim : P.hatch, Math.max(1, Math.round(dpr * 0.75)));
      }
      ctx.fillStyle = dim ? P.cellDim : P.cell;
      for (let k = 0; k < l.n; k++) {
        if (l.repSet.has(k)) continue;
        ctx.fillRect(B.x + Math.floor(k / B.rows) * p, B.y + (k % B.rows) * p, c, c);
      }
      if (c >= 3) {
        ctx.strokeStyle = dim ? P.repDim : P.rep;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const k of l.rep) ctx.rect(B.x + Math.floor(k / B.rows) * p + 0.5, B.y + (k % B.rows) * p + 0.5, c - 1, c - 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = dim ? P.cellDim : P.repTiny;
        for (const k of l.rep) ctx.fillRect(B.x + Math.floor(k / B.rows) * p, B.y + (k % B.rows) * p, c, c);
      }
      if (S.hoverLaw === l.id || S.selLaw === l.id) {
        const o = Math.round(2 * dpr);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = lw;
        ctx.strokeRect(B.x - o + 0.5 * lw, B.y - o + 0.5 * lw, B.w + 2 * o - lw, B.h + 2 * o - lw);
      }
      for (const gp of B.ghosts) {
        ctx.fillStyle = P.paper;
        ctx.fillRect(gp.x, gp.y, gp.s, gp.s);
        ctx.setLineDash([Math.max(1, Math.round(1.6 * dpr)), Math.max(1, Math.round(1.2 * dpr))]);
        ctx.strokeStyle = dim ? P.alertSoft : P.alert;
        ctx.lineWidth = lw;
        ctx.strokeRect(gp.x + lw / 2, gp.y + lw / 2, gp.s - lw, gp.s - lw);
        ctx.setLineDash([]);
      }
    }

    for (const A of overviewArcs(G, D, S)) {
      const { b, s, t, tB } = A;
      const dim = (S.rama && D.byId.get(b.src).rama !== S.rama && D.byId.get(b.dst).rama !== S.rama) || (S.hoverArc && S.hoverArc !== b.fid);
      if (b.to === "block") {
        ctx.strokeStyle = dim ? P.alertSoft : P.alert;
        ctx.lineWidth = lw;
        ctx.strokeRect(tB.x - lw / 2, tB.y - lw / 2, tB.w + lw, tB.h + lw);
      }
      bowArc(ctx, s, t, OV_BOW, {
        dpr,
        color: dim ? P.alertSoft : P.alert,
        halo: P.paper,
        width: Math.max(1, (S.hoverArc === b.fid ? 1.8 : 1.25) * dpr),
        dash: [Math.round(4.5 * dpr), Math.round(2.2 * dpr)],
        head: Math.max(3, 3.6 * dpr),
        ...ovBowOpts(dpr),
      });
    }

    const r = G.markR;
    for (const m of D.marks) {
      if (S.tipo && m.type !== S.tipo) continue;
      const B = G.blocks[D.byId.get(m.law).i];
      const pt = cellC(G, B, m.idx);
      const dim = S.rama && m.rama !== S.rama;
      const tone = TONE[m.type] === "alert" ? (dim ? P.alertSoft : P.alert) : dim ? P.amberSoft : P.amber;
      dot(ctx, pt.x, pt.y, r, tone, P.paper, Math.max(1, Math.round(0.9 * dpr)));
      if (S.selMark === m.id || S.hoverMark === m.id) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + Math.round(3 * dpr), 0, TAU);
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    }

    for (const lb of bandLabels(ctx, G, D, P, S)) {
      ctx.font = lb.font;
      setSpacing(ctx, lb.ls);
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.text, lb.x, lb.y);
    }
    setSpacing(ctx, 0);

    if (S.pins && S.PL) paintPins(ctx, G, P, S.PL);
    ctx.restore();
  }

  /* case pins */

  function pinAnchor(G, D, pin) {
    const B = G.blocks[D.byId.get(pin.law).i];
    if (pin.at === "ghost") {
      const gp = B.ghosts.find((x) => x.gh.art === pin.art);
      if (gp) return { x: gp.x + gp.s / 2, y: gp.y + gp.s / 2 };
    }
    return cellC(G, B, pin.idx || 0);
  }

  const overlaps = (b, list) => list.some((q) => b[0] < q[1] && b[1] > q[0] && b[2] < q[3] && b[3] > q[2]);

  function pinLayout(ctx, G, D, P, o) {
    const dpr = G.dpr;
    const r = o.r * dpr;
    const m = Math.round(2 * dpr);
    const OFF = [
      [0.72, -0.72],
      [-0.72, -0.72],
      [0.72, 0.72],
      [-0.72, 0.72],
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ];
    ctx.save();
    ctx.font = `500 ${Math.round(o.big ? 9 : 8) * dpr}px ${P.mono}`;
    setSpacing(ctx, 0.7 * dpr);
    const reserved = G.runs
      .filter((run) => !run.cont)
      .map((run) => {
        const w = Math.min(ctx.measureText(D.ramaBy.get(run.rama).short.toUpperCase()).width, run.x1 - run.x0);
        return [run.x0, run.x0 + w, run.top, run.top + G.band];
      });
    setSpacing(ctx, 0);
    const pinBox = (x, y) => [x - r - m, x + r + m, y - r - m, y + r + m];
    const anchors = D.cases.map((cs) => pinAnchor(G, D, cs.pin));
    const pins = [];
    D.cases.forEach((cs, i) => {
      const a = anchors[i];
      let pick = null;
      for (const strict of [true, false]) {
        for (const k of [2.6, 3.6, 4.8]) {
          for (const [ox, oy] of OFF) {
            const x = a.x + ox * k * r;
            const y = a.y + oy * k * r;
            if (x < r + 2 || x > G.W - r - 2 || y < r + 2 || y > G.H - r - 2) continue;
            if (pins.some((q) => Math.hypot(q.x - x, q.y - y) < 2 * r + 3 * dpr)) continue;
            if (anchors.some((b, j) => j !== i && Math.hypot(b.x - x, b.y - y) < r * 1.3)) continue;
            if (strict && overlaps(pinBox(x, y), reserved)) continue;
            pick = { x, y };
            break;
          }
          if (pick) break;
        }
        if (pick) break;
      }
      if (!pick) pick = { x: clamp(a.x + 2.6 * r, r + 2, G.W - r - 2), y: clamp(a.y - 2.6 * r, r + 2, G.H - r - 2) };
      pins.push({ x: pick.x, y: pick.y, a, c: cs, label: null });
    });
    const boxes = pins.map((q) => pinBox(q.x, q.y));
    if (o.labels) {
      const hh = Math.round(7 * dpr);
      const padX = Math.round(4 * dpr);
      const gap = Math.round(3 * dpr);
      ctx.font = `500 ${Math.round(9.5 * dpr)}px ${P.mono}`;
      for (const q of pins) {
        const text = q.c.pin.label;
        if (!text) continue;
        const w = Math.ceil(ctx.measureText(text).width);
        for (const side of q.x >= q.a.x ? [1, -1] : [-1, 1]) {
          const x0 = side > 0 ? q.x + r + gap + padX : q.x - r - gap - padX - w;
          const box = [x0 - padX, x0 + w + padX, q.y - hh, q.y + hh];
          if (box[0] < 0 || box[1] > G.W || overlaps(box, boxes)) continue;
          boxes.push(box);
          q.label = { text, x0, w, box };
          break;
        }
      }
    }
    ctx.restore();
    return { pins, boxes, r };
  }

  function paintPins(ctx, G, P, PL) {
    const dpr = G.dpr;
    const r = PL.r;
    ctx.save();
    for (const q of PL.pins) {
      const ang = Math.atan2(q.y - q.a.y, q.x - q.a.x);
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = Math.max(1, dpr);
      ctx.beginPath();
      ctx.moveTo(q.a.x, q.a.y);
      ctx.lineTo(q.x - Math.cos(ang) * r, q.y - Math.sin(ang) * r);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(q.a.x, q.a.y, Math.max(1.5, 2 * dpr), 0, TAU);
      ctx.fillStyle = P.ink;
      ctx.fill();
      dot(ctx, q.x, q.y, r, P.ink, P.paper, Math.max(1, Math.round(1.2 * dpr)));
      ctx.fillStyle = P.paper;
      ctx.font = `600 ${Math.round(r * 0.95)}px ${P.mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(q.c.n, q.x, q.y + 0.5);
    }
    ctx.font = `500 ${Math.round(9.5 * dpr)}px ${P.mono}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const q of PL.pins) {
      if (!q.label) continue;
      const [x0, x1, y0, y1] = q.label.box;
      ctx.fillStyle = P.paper;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = P.alertSoft;
      ctx.lineWidth = Math.max(1, Math.round(dpr));
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);
      ctx.fillStyle = P.alert;
      ctx.fillText(q.label.text, q.label.x0, q.y + 0.5);
    }
    ctx.restore();
  }

  function renderPins(svg, G, PL, o) {
    const k = 1 / G.dpr;
    const f = (v) => (v * k).toFixed(1);
    const rr = PL.r * k;
    svg.setAttribute("viewBox", `0 0 ${f(G.W)} ${f(G.H)}`);
    svg.replaceChildren();
    const lines = svgEl("g", { class: "pin-lines", "aria-hidden": "true" });
    svg.append(lines);
    for (const q of PL.pins) {
      const ang = Math.atan2(q.y - q.a.y, q.x - q.a.x);
      lines.append(
        svgEl("line", { x1: f(q.a.x), y1: f(q.a.y), x2: f(q.x - Math.cos(ang) * PL.r), y2: f(q.y - Math.sin(ang) * PL.r) }),
        svgEl("circle", { class: "pin-at", cx: f(q.a.x), cy: f(q.a.y), r: 1.9 }),
      );
    }
    for (const q of PL.pins) {
      if (!q.label) continue;
      const [x0, x1, y0, y1] = q.label.box;
      svg.append(
        svgEl("rect", { class: "pin-lb", x: f(x0), y: f(y0), width: f(x1 - x0), height: f(y1 - y0), rx: 2, "aria-hidden": "true" }),
        svgEl("text", { class: "pin-l", x: f(q.label.x0), y: f(q.y), dy: "0.35em", "aria-hidden": "true" }, q.label.text),
      );
    }
    for (const q of PL.pins) {
      const a = svgEl("a", {
        class: "pin",
        href: o.href(q.c),
        "data-caso": q.c.n,
        "aria-label": `Caso ${q.c.n}: ${q.c.sumario} (${q.c.norma})${q.c.pin.label ? `. ${q.c.pin.label}` : ""}`,
      });
      a.append(
        svgEl("circle", { class: "pin-dot", cx: f(q.x), cy: f(q.y), r: rr.toFixed(1) }),
        svgEl("text", { class: "pin-n", x: f(q.x), y: f(q.y), "text-anchor": "middle", dy: "0.35em" }, q.c.n),
      );
      svg.append(a);
    }
  }

  /* overview hit testing and tooltips */

  function hitOverview(G, D, x, y, S) {
    let best = null;
    let bd = Math.max(G.markR * 1.8, 5 * G.dpr);
    for (const m of D.marks) {
      if (S.tipo && m.type !== S.tipo) continue;
      const pt = cellC(G, G.blocks[D.byId.get(m.law).i], m.idx);
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < bd) {
        bd = d;
        best = { kind: "mark", m, law: D.byId.get(m.law) };
      }
    }
    if (best) return best;
    const e = Math.max(G.g, Math.round(2 * G.dpr));
    for (const B of G.blocks) {
      if (!B) continue;
      for (const gp of B.ghosts) {
        if (x >= gp.x - e && x <= gp.x + gp.s + e && y >= gp.y - e && y <= gp.y + gp.s + e) return { kind: "ghost", gp, law: B.l };
      }
    }
    let ad = 4 * G.dpr;
    for (const A of overviewArcs(G, D, S)) {
      const d = curveDist(A.s, A.c, null, A.t, x, y);
      if (d < ad) {
        ad = d;
        best = { kind: "arc", b: A.b, law: D.byId.get(A.b.src) };
      }
    }
    if (best) return best;
    for (const B of G.blocks) {
      if (!B) continue;
      if (x >= B.x - e && x <= B.x + B.w + e && y >= B.y - e && y <= B.y + B.h + e) {
        const col = clamp(Math.floor((x - B.x) / G.p), 0, B.cols - 1);
        const row = clamp(Math.floor((y - B.y) / G.p), 0, B.rows - 1);
        const k = col * B.rows + row;
        return { kind: "block", B, law: B.l, k: k < B.l.n ? k : null };
      }
    }
    return null;
  }

  function chip(type, D) {
    const t = D.typeBy.get(type);
    return `<span class="tip-chip tip-chip--${TONE[type]}">${esc(t ? t.label : type)}</span>`;
  }

  function tipHTML(h, D, o = {}) {
    if (h.kind === "arc") {
      const b = h.b;
      const src = D.byId.get(b.src);
      const dst = D.byId.get(b.dst);
      return (
        `<p class="tip-k tip-k--alert">Remisión rota${b.case ? ` · Caso ${esc(b.case)}` : ""}</p><p class="tip-t">${esc(b.label)}</p>` +
        `<p class="tip-m">${esc(src.lbl)}, ${esc(artLabel(b.srcArt, false))} → ${esc(dst.lbl)}</p>` +
        (o.hint ? `<p class="tip-h">${esc(o.hint)}</p>` : "")
      );
    }
    if (h.kind === "mark") {
      const m = h.m;
      const cs = m.case ? ` · Caso ${esc(m.case)}` : "";
      return (
        `${chip(m.type, D)}<p class="tip-t">${esc(m.title)}</p>` +
        `<p class="tip-m">${esc(artLabel(m.art))} · ${esc(h.law.name)}${cs}</p>` +
        (o.hint ? `<p class="tip-h">${esc(o.hint)}</p>` : "")
      );
    }
    if (h.kind === "ghost") {
      const g = h.gp ? h.gp.gh : h.g;
      const by = g.broken.map((b) => {
        const s = D.byId.get(b.src);
        return `${s.lbl}, ${artLabel(b.srcArt, false)}`;
      });
      const last = h.law.lastNum ? ` El articulado de ${esc(h.law.lbl)} termina en el art. ${esc(h.law.lastNum)}.` : "";
      return (
        `<p class="tip-k tip-k--alert">Remisión rota</p><p class="tip-t">${esc(g.label)}</p>` +
        `<p class="tip-m">Citado por ${esc(joinY([...new Set(by)]))}.${last}</p>`
      );
    }
    const l = h.law;
    const rep = l.rep.length;
    const facts = [words(l.n, "artículo", "artículos")];
    if (l.status !== "inForce") facts.push(l.repBy ? `derogada por ${l.repBy}` : "derogada");
    else if (rep) facts.push(words(rep, "derogado", "derogados"));
    facts.push(words(l.f, "hallazgo", "hallazgos"));
    let cell = "";
    if (o.cell && h.k != null) {
      const num = numsOf(l)[h.k];
      cell = `<p class="tip-m">${esc(artLabel(num))} · ${l.repSet.has(h.k) ? "derogado" : "vigente"}</p>`;
    }
    return (
      `<p class="tip-k">${esc(D.ramaBy.get(l.rama).short)} · ${esc(l.abbr)}</p><p class="tip-t">${esc(l.name)}</p>` +
      `<p class="tip-m">${esc(facts.join(" · "))}</p>${cell}` +
      (o.hint ? `<p class="tip-h">${esc(o.hint)}</p>` : "")
    );
  }

  function showTip(tip, host, html, x, y) {
    tip.innerHTML = html;
    tip.hidden = false;
    const hw = host.clientWidth;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = x + 14;
    let top = y + 16;
    if (left + tw > hw - 4) left = Math.max(4, x - tw - 14);
    if (top + th > host.scrollTop + host.clientHeight - 4 && y - th - 12 > host.scrollTop) top = y - th - 12;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function hideTip(tip) {
    tip.hidden = true;
  }

  /* hero figure on / */

  function initHero(fig) {
    const stage = $(".plano-stage", fig);
    const canvas = $(".plano-canvas", stage);
    const svg = $(".plano-pins", stage);
    const tip = $(".plano-tip", stage);
    const ctx = canvas.getContext("2d");
    const st = { D: null, G: null, P: null, PL: null, hover: null, touch: false, key: "" };
    const S = { rama: "", tipo: "", hoverLaw: null, hoverMark: null, ghostLabels: false, big: false, PL: null };

    function paint() {
      if (st.G) paintOverview(ctx, st.G, st.D, st.P, S);
    }

    function draw() {
      if (!st.D) return;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (W < 40 || H < 40) return;
      const dpr = clamp(window.devicePixelRatio || 1, 1, 3);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      st.P = palette();
      st.G = layoutOverview(st.D, { W, H, dpr, band: W < 480 ? 11 : 12, gapY: 6, maxCell: 8 });
      S.PL = pinLayout(ctx, st.G, st.D, st.P, { r: W < 480 ? 8 : 9, labels: true, big: false });
      paint();
      renderPins(svg, st.G, S.PL, { href: (c) => `#caso-${c.n}` });
    }
    const schedule = rafOnce(draw);

    function hitAt(ev) {
      if (!st.G) return null;
      const r = canvas.getBoundingClientRect();
      const dpr = st.G.dpr;
      return hitOverview(st.G, st.D, (ev.clientX - r.left) * dpr, (ev.clientY - r.top) * dpr, S);
    }

    const hrefOf = (h) => {
      if (!h) return "/mapa";
      if (h.kind === "mark") return `/mapa?h=${encodeURIComponent(h.m.id)}`;
      if (h.kind === "arc") return `/mapa?h=${encodeURIComponent(h.b.fid)}`;
      return `/mapa?norma=${encodeURIComponent(h.law.id)}`;
    };

    canvas.addEventListener("pointerdown", (ev) => {
      st.touch = ev.pointerType !== "mouse";
    });
    canvas.addEventListener("pointermove", (ev) => {
      if (ev.pointerType !== "mouse") return;
      const h = hitAt(ev);
      const hl = h && h.kind === "block" ? h.law.id : null;
      const hm = h && h.kind === "mark" ? h.m.id : null;
      const ha = h && h.kind === "arc" ? h.b.fid : null;
      if (hl !== S.hoverLaw || hm !== S.hoverMark || ha !== S.hoverArc) {
        S.hoverLaw = hl;
        S.hoverMark = hm;
        S.hoverArc = ha;
        paint();
      }
      canvas.style.cursor = h ? "pointer" : "default";
      if (!h) return hideTip(tip);
      const r = stage.getBoundingClientRect();
      const hint = h.kind === "block" ? "Clic para inspeccionar la norma" : "Clic para ver la ficha en el mapa";
      showTip(tip, stage, tipHTML(h, st.D, { hint }), ev.clientX - r.left, ev.clientY - r.top);
    });
    canvas.addEventListener("pointerleave", () => {
      hideTip(tip);
      if (S.hoverLaw || S.hoverMark || S.hoverArc) {
        S.hoverLaw = null;
        S.hoverMark = null;
        S.hoverArc = null;
        paint();
      }
    });
    canvas.addEventListener("click", (ev) => {
      location.href = st.touch ? "/mapa" : hrefOf(hitAt(ev));
    });

    const pinTip = (a) => {
      const c = st.D?.caseBy.get(a.getAttribute("data-caso"));
      if (!c) return;
      const dot = $(".pin-dot", a);
      const r = stage.getBoundingClientRect();
      const b = dot.getBoundingClientRect();
      showTip(
        tip,
        stage,
        `<p class="tip-k tip-k--alert">Caso ${esc(c.n)} · ${esc(c.norma)}</p><p class="tip-t">${esc(c.sumario)}</p>` +
          (c.pin.label ? `<p class="tip-m tip-m--alert">${esc(c.pin.label)}</p>` : ""),
        b.right - r.left - 4,
        b.bottom - r.top - 4,
      );
    };
    svg.addEventListener("mouseover", (ev) => {
      const a = ev.target.closest(".pin");
      if (a) pinTip(a);
    });
    svg.addEventListener("mouseout", (ev) => {
      if (ev.target.closest(".pin")) hideTip(tip);
    });
    svg.addEventListener("focusin", (ev) => {
      const a = ev.target.closest(".pin");
      if (a) pinTip(a);
    });
    svg.addEventListener("focusout", () => hideTip(tip));

    new ResizeObserver(() => {
      const key = `${stage.clientWidth}x${stage.clientHeight}`;
      if (key !== st.key) {
        st.key = key;
        schedule();
      }
    }).observe(stage);
    onTheme(schedule);
    if (document.fonts?.ready) document.fonts.ready.then(schedule);

    getJSON(fig.getAttribute("data-src"))
      .then((raw) => {
        st.D = prep(raw);
        canvas.setAttribute("aria-label", describe(st.D));
        fig.classList.add("is-ready");
        draw();
      })
      .catch(() => {
        fig.classList.add("is-failed");
      });
  }

  /* law inspection layout: ordered article grid plus a rail of related laws */

  function relatedOf(D, l, refs) {
    const map = new Map();
    const get = (law) => {
      let r = map.get(law.i);
      if (!r) {
        r = { law, out: [], inn: [], bOut: [], bIn: [] };
        map.set(law.i, r);
      }
      return r;
    };
    const internal = [];
    if (refs) {
      for (const row of refs) {
        if (row[0] === l.i && row[2] === l.i) internal.push(row);
        else if (row[0] === l.i) get(D.laws[row[2]]).out.push(row);
        else if (row[2] === l.i) get(D.laws[row[0]]).inn.push(row);
      }
    }
    for (const b of l.out) if (b.dst !== l.id) get(D.byId.get(b.dst)).bOut.push(b);
    for (const b of l.inn) if (b.src !== l.id) get(D.byId.get(b.src)).bIn.push(b);
    const rel = [...map.values()].sort(
      (a, b) =>
        b.bOut.length + b.bIn.length - (a.bOut.length + a.bIn.length) ||
        b.out.length + b.inn.length - (a.out.length + a.inn.length) ||
        a.law.i - b.law.i,
    );
    return { rel, internal };
  }

  function layoutLaw(D, l, o) {
    const dpr = o.dpr;
    const sn = (v) => Math.round(v * dpr);
    const W = Math.floor(o.W * dpr);
    const vertical = o.W < 720;
    const pad = sn(vertical ? 2 : 6);
    const { rel, internal } = relatedOf(D, l, o.refs);
    const ghosts = l.ghosts;
    const total = l.n + (ghosts.length ? ghosts.length + 1 : 0);
    const railW = vertical ? W - 2 * pad : sn(clamp(o.W * 0.26, 200, 300));
    const gutter = vertical ? 0 : sn(clamp(o.W * 0.075, 44, 96));
    const gridW = vertical ? W - 2 * pad : W - 2 * pad - railW - gutter;
    const blockIn = l.inn.some((b) => b.to === "block");
    const gLabelH = ghosts.length || blockIn ? sn(20) : 0;
    const availH = Number.isFinite(o.H) ? Math.floor(o.H * dpr) - 2 * pad - gLabelH : sn(Math.max(o.W * 1.1, 260));
    let G = null;
    for (let s = o.maxCell || 34; s >= 8; s--) {
      const p = sn(s);
      const g = Math.max(1, Math.round(p * 0.16));
      const cols = Math.max(1, Math.floor((gridW + g) / p));
      const rows = Math.ceil(total / cols);
      G = { p, g, c: p - g, cols, rows };
      if (rows * p - g <= availH) break;
    }
    const gx = pad;
    const gy = pad;
    const gridBottom = gy + G.rows * G.p - G.g;
    const gridRight = gx + Math.min(G.cols, total) * G.p - G.g;
    const ghostCells = ghosts.map((gh, j) => {
      const k = l.n + 1 + j;
      return { gh, x: gx + (k % G.cols) * G.p, y: gy + Math.floor(k / G.cols) * G.p, s: G.c };
    });
    const rowH = sn(36);
    const headH = sn(22);
    const rx = vertical ? pad : W - pad - railW;
    const ry0 = vertical ? gridBottom + gLabelH + sn(26) : pad;
    const maxRows = vertical ? 10 : Math.max(4, Math.floor((Math.max(availH + gLabelH, sn(280)) - headH) / rowH));
    let entries = rel;
    if (rel.length > maxRows) {
      const rest = rel.slice(maxRows - 1);
      entries = rel.slice(0, maxRows - 1).concat([
        {
          law: null,
          count: rest.length,
          laws: rest.map((r) => r.law),
          out: rest.flatMap((r) => r.out),
          inn: rest.flatMap((r) => r.inn),
          bOut: rest.flatMap((r) => r.bOut),
          bIn: rest.flatMap((r) => r.bIn),
        },
      ]);
    }
    const rail = entries.map((r, i) => {
      const y = ry0 + headH + i * rowH;
      return { ...r, x: rx, y, w: railW, h: rowH, ax: rx, ay: y + sn(11) };
    });
    const railOf = new Map();
    for (const r of rail) {
      if (r.law) railOf.set(r.law.id, r);
      else for (const x of r.laws) railOf.set(x.id, r);
    }
    const railBottom = ry0 + headH + Math.max(1, rail.length) * rowH;
    let H = Math.max(gridBottom + gLabelH + pad, railBottom + pad);
    if (Number.isFinite(o.H) && !vertical) H = Math.max(H, Math.floor(o.H * dpr));
    return {
      kind: "law",
      l,
      W,
      H,
      dpr,
      vertical,
      pad,
      ...G,
      gx,
      gy,
      gridBottom,
      gridRight,
      gLabelH,
      ghostCells,
      rail,
      railOf,
      rx,
      ry0,
      headH,
      railW,
      internal,
      rel,
      refsReady: Boolean(o.refs),
    };
  }

  const lawCell = (LG, k) => ({
    x: LG.gx + (k % LG.cols) * LG.p + LG.c / 2,
    y: LG.gy + Math.floor(k / LG.cols) * LG.p + LG.c / 2,
  });

  const lawEdge = (LG, k) => {
    const x = LG.gx + (k % LG.cols) * LG.p;
    const y = LG.gy + Math.floor(k / LG.cols) * LG.p;
    return LG.vertical ? { x: x + LG.c / 2, y: y + LG.c } : { x: x + LG.c, y: y + LG.c / 2 };
  };

  function bowCtrl(s, t, bend, o) {
    const mx = (s.x + t.x) / 2;
    const my = (s.y + t.y) / 2;
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    let nx = -dy / d;
    let ny = dx / d;
    if (ny > 0 || (ny === 0 && nx > 0)) {
      nx = -nx;
      ny = -ny;
    }
    const k = Math.max(bend * d, o.min || 0);
    return { x: mx + nx * k, y: o.minY != null ? Math.max(o.minY, my + ny * k) : my + ny * k };
  }

  function flowCtrl(s, t, vertical) {
    if (vertical) {
      const my = (s.y + t.y) / 2;
      return [
        { x: s.x, y: my },
        { x: t.x, y: my },
      ];
    }
    const mx = (s.x + t.x) / 2;
    return [
      { x: mx, y: s.y },
      { x: mx, y: t.y },
    ];
  }

  function strokePath(ctx, path, o) {
    if (o.halo) {
      path();
      ctx.strokeStyle = o.halo;
      ctx.lineWidth = o.width + 2.4 * o.dpr;
      ctx.setLineDash([]);
      ctx.stroke();
    }
    path();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = o.width;
    ctx.setLineDash(o.dash || []);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function bowArc(ctx, s, t, bend, o) {
    const c = bowCtrl(s, t, bend, o);
    strokePath(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.quadraticCurveTo(c.x, c.y, t.x, t.y);
      },
      o,
    );
    if (o.head) arrowHead(ctx, t, Math.atan2(t.y - c.y, t.x - c.x), o.head, o.color);
  }

  function flowArc(ctx, s, t, vertical, o) {
    const [c1, c2] = flowCtrl(s, t, vertical);
    strokePath(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, t.x, t.y);
      },
      o,
    );
  }

  function curveDist(s, c1, c2, t, x, y) {
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const v = 1 - u;
      let px;
      let py;
      if (c2) {
        px = v * v * v * s.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * t.x;
        py = v * v * v * s.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * t.y;
      } else {
        px = v * v * s.x + 2 * v * u * c1.x + u * u * t.x;
        py = v * v * s.y + 2 * v * u * c1.y + u * u * t.y;
      }
      best = Math.min(best, Math.hypot(px - x, py - y));
    }
    return best;
  }

  const OV_BOW = 0.2;
  const ovBowOpts = (dpr) => ({ min: Math.round(5 * dpr), minY: Math.round(2 * dpr) });

  function overviewArcs(G, D, S) {
    const out = [];
    for (const b of D.broken) {
      if (S.tipo && b.type !== S.tipo) continue;
      const e = brokenEnds(G, D, b);
      out.push({ b, ...e, c: bowCtrl(e.s, e.t, OV_BOW, ovBowOpts(G.dpr)) });
    }
    return out;
  }

  function lawBroken(LG, S) {
    const l = LG.l;
    const out = [];
    const ghost = (g, edge) => {
      const gc = LG.ghostCells.find((x) => x.gh === g);
      if (!gc) return null;
      if (!edge) return { x: gc.x + gc.s / 2, y: gc.y + gc.s / 2 };
      return LG.vertical ? { x: gc.x + gc.s / 2, y: gc.y + gc.s } : { x: gc.x + gc.s, y: gc.y + gc.s / 2 };
    };
    for (const b of l.out) {
      if (S.tipo && b.type !== S.tipo) continue;
      if (b.dst === l.id) {
        const t = b.to === "cell" ? lawCell(LG, b.dstIdx) : ghost(b.ghost, false);
        if (t) out.push({ b, kind: "bow", s: lawCell(LG, b.srcIdx), t });
      } else {
        const r = LG.railOf.get(b.dst);
        if (r) out.push({ b, kind: "flow", s: lawEdge(LG, b.srcIdx), t: { x: r.ax, y: r.ay } });
      }
    }
    for (const b of l.inn) {
      if (b.src === l.id || (S.tipo && b.type !== S.tipo)) continue;
      const r = LG.railOf.get(b.src);
      if (!r) continue;
      const t = b.to === "cell" ? lawEdge(LG, b.dstIdx) : b.to === "ghost" ? ghost(b.ghost, true) : { x: LG.gridRight, y: LG.gy };
      if (t) out.push({ b, kind: "flow", s: { x: r.ax, y: r.ay }, t });
    }
    return out;
  }

  function paintLaw(ctx, LG, D, P, S) {
    const { l, dpr, p, c } = LG;
    const sn = (v) => Math.round(v * dpr);
    const lw = Math.max(1, Math.round(dpr));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, S.ox || 0, S.oy || 0);
    ctx.fillStyle = P.paper;
    ctx.fillRect(0, 0, LG.W, LG.H);
    ctx.textBaseline = "alphabetic";
    const nums = numsOf(l);
    const marks = new Map();
    for (const m of l.marks) {
      if (S.tipo && m.type !== S.tipo) continue;
      if (!marks.has(m.idx)) marks.set(m.idx, []);
      marks.get(m.idx).push(m);
    }
    const caseIds = new Set(S.caso && D.caseBy.get(S.caso) ? D.caseBy.get(S.caso).entries : []);
    const sel = S.selMark ? D.markBy.get(S.selMark) : null;
    const selCell = sel && sel.law === l.id ? sel.idx : null;
    const hover = S.hoverCell != null ? S.hoverCell : null;
    const fillOf = (k) => {
      const ms = marks.get(k);
      if (ms) return ms.some((m) => TONE[m.type] === "alert") ? P.alert : P.amber;
      return l.repSet.has(k) ? P.paper : P.cellSoft;
    };

    if (l.status !== "inForce") {
      hatchRect(ctx, LG.gx, LG.gy, LG.gridRight - LG.gx, LG.gridBottom - LG.gy, Math.max(4, Math.round(p * 0.7)), P.hatch, Math.max(1, Math.round(dpr * 0.75)));
    }
    for (let k = 0; k < l.n; k++) {
      const x = LG.gx + (k % LG.cols) * p;
      const y = LG.gy + Math.floor(k / LG.cols) * p;
      ctx.fillStyle = fillOf(k);
      ctx.fillRect(x, y, c, c);
      if (l.repSet.has(k) && !marks.has(k)) {
        ctx.strokeStyle = P.rep;
        ctx.lineWidth = lw;
        ctx.strokeRect(x + lw / 2, y + lw / 2, c - lw, c - lw);
      }
    }
    for (const gc of LG.ghostCells) {
      ctx.fillStyle = P.paper;
      ctx.fillRect(gc.x, gc.y, gc.s, gc.s);
      ctx.setLineDash([sn(2.5), sn(1.8)]);
      ctx.strokeStyle = P.alert;
      ctx.lineWidth = lw;
      ctx.strokeRect(gc.x + lw / 2, gc.y + lw / 2, gc.s - lw, gc.s - lw);
      ctx.setLineDash([]);
    }

    const hl = S.hlRail != null ? LG.rail[S.hlRail] : null;
    const arcW = Math.max(1, Math.round(0.9 * dpr));
    const focus = hover != null ? hover : selCell;
    const liveColor = (touches, r) => {
      if (hover != null) return touches ? P.ink : null;
      if (selCell != null) return touches ? P.ink : P.arcFaint;
      if (hl) return hl === r ? P.ink : P.arcFaint;
      return P.arc;
    };
    if (S.vig && LG.refsReady) {
      for (const row of LG.internal) {
        const color = liveColor(focus != null && (row[1] === focus || row[3] === focus), null);
        if (!color) continue;
        bowArc(ctx, lawCell(LG, row[1]), lawCell(LG, row[3]), 0.3, { dpr, color, width: arcW, min: sn(4) });
      }
      for (const r of LG.rail) {
        const a = { x: r.ax, y: r.ay };
        for (const row of r.out) {
          const color = liveColor(focus != null && row[1] === focus, r);
          if (color) flowArc(ctx, lawEdge(LG, row[1]), a, LG.vertical, { dpr, color, width: arcW });
        }
        for (const row of r.inn) {
          const color = liveColor(focus != null && row[3] === focus, r);
          if (color) flowArc(ctx, a, lawEdge(LG, row[3]), LG.vertical, { dpr, color, width: arcW });
        }
      }
    }

    const bw = Math.max(1.4, 1.5 * dpr);
    const dash = [sn(3.4), sn(2)];
    const head = Math.max(3.5, 4 * dpr);
    const anySel = selCell != null || [...l.out, ...l.inn].some((b) => b.fid === S.selMark);
    for (const A of lawBroken(LG, S)) {
      const on = A.b.fid === S.selMark || (selCell != null && A.b.src === l.id && A.b.srcIdx === selCell);
      const color = anySel && !on ? P.alertSoft : P.alert;
      const width = on ? bw * 1.4 : bw;
      if (A.b.to === "block" && A.b.dst === l.id) {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.strokeRect(LG.gx - sn(3), LG.gy - sn(3), LG.gridRight - LG.gx + sn(6), LG.gridBottom - LG.gy + sn(6));
      }
      if (A.kind === "bow") bowArc(ctx, A.s, A.t, 0.34, { dpr, color, halo: P.paper, width, dash, head, min: sn(10) });
      else flowArc(ctx, A.s, A.t, LG.vertical, { dpr, color, halo: P.paper, width, dash });
    }

    if (p / dpr >= 22) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const fs = Math.round(clamp(p * 0.3, 8 * dpr, 10.5 * dpr));
      ctx.font = `500 ${fs}px ${P.mono}`;
      const plate = (x, y, text, bg, fg) => {
        const t = fitText(ctx, text, c - sn(3));
        if (!t) return;
        const tw = ctx.measureText(t).width;
        ctx.fillStyle = bg;
        ctx.fillRect(Math.round(x - tw / 2 - sn(1.5)), Math.round(y - fs * 0.62), Math.round(tw + sn(3)), Math.round(fs * 1.24));
        ctx.fillStyle = fg;
        ctx.fillText(t, x, y + 0.5);
      };
      for (let k = 0; k < l.n; k++) {
        const pt = lawCell(LG, k);
        const fg = marks.has(k) ? P.paper : l.repSet.has(k) ? P.mute : P.ink2;
        plate(pt.x, pt.y, nums[k].replace(/^TP-/, ""), fillOf(k), fg);
      }
      for (const gc of LG.ghostCells) plate(gc.x + gc.s / 2, gc.y + gc.s / 2, gc.gh.art, P.paper, P.alert);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
    if (LG.gLabelH) {
      ctx.font = `500 ${sn(10)}px ${P.mono}`;
      ctx.fillStyle = P.alert;
      const parts = [];
      if (l.ghosts.length) parts.push(`${ghostGroupLabel(l)} (cuadros punteados)`);
      if (l.inn.some((b) => b.to === "block")) parts.push(`Norma ${l.status === "inForce" ? "citada" : "derogada"}, aún citada por otras normas`);
      ctx.fillText(fitText(ctx, parts.join(" · "), LG.gridRight - LG.gx + sn(200)), LG.gx, LG.gridBottom + sn(15));
    }

    ctx.font = `500 ${sn(9)}px ${P.mono}`;
    setSpacing(ctx, 0.8 * dpr);
    ctx.fillStyle = P.mute;
    const head0 = LG.rel.length ? "OTRAS NORMAS CONECTADAS" : "SIN REMISIONES A OTRAS NORMAS DEL PLANO";
    ctx.fillText(head0, LG.rx, LG.ry0 + sn(12));
    setSpacing(ctx, 0);
    if (!LG.refsReady && !LG.rail.length) {
      ctx.font = `400 ${sn(11)}px ${P.sans}`;
      ctx.fillText("Cargando remisiones…", LG.rx, LG.ry0 + sn(32));
    }
    LG.rail.forEach((r, i) => {
      const on = S.hlRail === i;
      const bx = r.x + sn(3);
      const by = r.ay - sn(4);
      const bs = sn(8);
      const broken = r.bOut.length + r.bIn.length;
      if (r.law && r.law.status !== "inForce") {
        ctx.strokeStyle = P.rep;
        ctx.lineWidth = lw;
        ctx.strokeRect(bx + lw / 2, by + lw / 2, bs - lw, bs - lw);
        hatchRect(ctx, bx, by, bs, bs, sn(3), P.hatch, lw);
      } else {
        ctx.fillStyle = broken ? P.alert : P.cell;
        ctx.fillRect(bx, by, bs, bs);
      }
      const tx = r.x + sn(18);
      const maxW = r.w - sn(20);
      ctx.font = `${on ? 600 : 500} ${sn(12)}px ${P.sans}`;
      ctx.fillStyle = P.ink;
      const name = r.law ? r.law.lbl : `Otras ${r.count} normas`;
      ctx.fillText(fitText(ctx, name, maxW), tx, r.ay + sn(4));
      ctx.font = `400 ${sn(10)}px ${P.mono}`;
      const counts = [];
      if (r.out.length) counts.push(`${r.out.length} salientes`);
      if (r.inn.length) counts.push(`${r.inn.length} entrantes`);
      const line = counts.join(" · ");
      if (broken) {
        const labels = [...new Set([...r.bOut, ...r.bIn].map((b) => b.label))];
        const bl = labels.length > 1 ? `${labels[0]} y ${labels.length - 1} más` : labels[0];
        ctx.fillStyle = P.alert;
        const t = fitText(ctx, bl, maxW);
        ctx.fillText(t, tx, r.ay + sn(18));
        const used = ctx.measureText(t).width;
        if (line && used + sn(14) < maxW) {
          ctx.fillStyle = P.mute;
          ctx.fillText(fitText(ctx, ` · ${line}`, maxW - used), tx + used, r.ay + sn(18));
        }
      } else {
        ctx.fillStyle = P.mute;
        ctx.fillText(fitText(ctx, line || "Sin remisiones vigentes", maxW), tx, r.ay + sn(18));
      }
    });

    const ring = (k, color, wd) => {
      const x = LG.gx + (k % LG.cols) * p;
      const y = LG.gy + Math.floor(k / LG.cols) * p;
      const o = sn(2);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, Math.round(wd * dpr));
      ctx.strokeRect(x - o, y - o, c + 2 * o, c + 2 * o);
    };
    for (const m of l.marks) if (caseIds.has(m.id) || S.hlMark === m.id) ring(m.idx, P.ink, 1.5);
    if (selCell != null) ring(selCell, P.ink, 2);
    if (hover != null) ring(hover, P.ink, 1.5);
    ctx.restore();
  }

  function hitLaw(LG, x, y, S) {
    for (let i = 0; i < LG.rail.length; i++) {
      const r = LG.rail[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: "rail", r, i };
    }
    for (const gc of LG.ghostCells) {
      if (x >= gc.x && x <= gc.x + gc.s && y >= gc.y && y <= gc.y + gc.s) return { kind: "ghost", g: gc.gh, law: LG.l };
    }
    let arc = null;
    let bd = 4 * LG.dpr;
    for (const A of lawBroken(LG, S)) {
      const d =
        A.kind === "bow"
          ? curveDist(A.s, bowCtrl(A.s, A.t, 0.34, { min: Math.round(10 * LG.dpr) }), null, A.t, x, y)
          : curveDist(A.s, ...flowCtrl(A.s, A.t, LG.vertical), A.t, x, y);
      if (d < bd) {
        bd = d;
        arc = A.b;
      }
    }
    if (arc) return { kind: "arc", b: arc };
    const col = Math.floor((x - LG.gx) / LG.p);
    const row = Math.floor((y - LG.gy) / LG.p);
    if (col < 0 || row < 0 || col >= LG.cols || row >= LG.rows) return null;
    const k = row * LG.cols + col;
    if (k >= LG.l.n) return null;
    return { kind: "cell", k };
  }

  /* PNG export: 1200x675, theme, filters and selected law baked in */

  async function renderPNG(D, S, refs, scale = 1) {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    }
    const WC = 1200;
    const HC = 675;
    const M = 48;
    const cv = document.createElement("canvas");
    cv.width = WC * scale;
    cv.height = HC * scale;
    const ctx = cv.getContext("2d");
    const P = palette();
    const s = (v) => Math.round(v * scale);
    const st = D.stats;
    const law = S.norma ? D.byId.get(S.norma) : null;
    ctx.fillStyle = P.paper;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = P.ink;
    ctx.fillRect(s(M), s(26), s(WC - 2 * M), s(2));
    ctx.fillRect(s(M), s(31), s(WC - 2 * M), Math.max(1, s(1)));
    ctx.textBaseline = "alphabetic";
    ctx.font = `500 ${s(11)}px ${P.mono}`;
    setSpacing(ctx, 1.4 * scale);
    ctx.fillStyle = P.alert;
    ctx.fillText(`PLANO DE LA LEGISLACIÓN PERUANA · ${st.laws} NORMAS · SPIJ ${D.snapshot}`, s(M), s(55));
    setSpacing(ctx, 0);
    ctx.font = `500 ${s(33)}px ${P.serif}`;
    ctx.fillStyle = P.ink;
    ctx.fillText(
      fitText(ctx, `leyes-pe · ${miles(st.articles)} artículos leídos, ${st.published} hallazgos verificados`, s(WC - 2 * M)),
      s(M),
      s(93),
    );
    let sub = law
      ? `Inspección: ${law.name}${law.name.includes(law.abbr) ? "" : ` (${law.abbr})`} · ${words(law.n, "artículo", "artículos")} · ${words(law.f, "hallazgo", "hallazgos")}`
      : "Cada cuadro es un artículo del texto consolidado del SPIJ; cada bloque, una norma, ordenada por rama del derecho.";
    const filt = [];
    if (S.rama && !law) filt.push(`Rama: ${D.ramaBy.get(S.rama).label}`);
    if (S.tipo) filt.push(`Tipo: ${D.typeBy.get(S.tipo).label}`);
    if (filt.length) sub += ` · ${filt.join(" · ")}`;
    ctx.font = `400 ${s(14)}px ${P.sans}`;
    ctx.fillStyle = P.mute;
    ctx.fillText(fitText(ctx, sub, s(WC - 2 * M)), s(M), s(117));

    const bx = M;
    const by = 136;
    const bw = WC - 2 * M;
    const bh = 470;
    ctx.save();
    ctx.beginPath();
    ctx.rect(s(bx), s(by), s(bw), s(bh));
    ctx.clip();
    if (law) {
      const LG = layoutLaw(D, law, { W: bw, H: bh, dpr: scale, refs, maxCell: 44 });
      paintLaw(ctx, LG, D, P, { tipo: S.tipo, vig: S.vig, caso: S.caso, selMark: S.h, ox: s(bx), oy: s(by) });
    } else {
      const G = layoutOverview(D, { W: bw, H: bh, dpr: scale, band: 13, gapY: 7, maxCell: 10 });
      const PL = pinLayout(ctx, G, D, P, { r: 9, labels: true, big: true });
      paintOverview(ctx, G, D, P, {
        rama: S.rama,
        tipo: S.tipo,
        ghostLabels: true,
        labelAll: true,
        big: true,
        pins: true,
        PL,
        ox: s(bx),
        oy: s(by),
      });
    }
    ctx.restore();

    const fy = 624;
    ctx.fillStyle = P.hair2;
    ctx.fillRect(s(M), s(fy), s(WC - 2 * M), Math.max(1, s(1)));
    const ly = s(fy + 26);
    let x = s(M);
    ctx.textBaseline = "middle";
    ctx.font = `400 ${s(12.5)}px ${P.sans}`;
    const item = (glyph, w, text) => {
      glyph(x, ly);
      x += s(w + 7);
      ctx.fillStyle = P.ink2;
      ctx.font = `400 ${s(12.5)}px ${P.sans}`;
      ctx.fillText(text, x, ly);
      x += ctx.measureText(text).width + s(22);
    };
    item(
      (x0, y) => {
        ctx.fillStyle = P.cell;
        ctx.fillRect(x0, y - s(5), s(10), s(10));
      },
      10,
      `Vigente (${miles(st.inForce)})`,
    );
    item(
      (x0, y) => {
        const l1 = Math.max(1, s(1));
        ctx.strokeStyle = P.rep;
        ctx.lineWidth = l1;
        ctx.strokeRect(x0 + l1 / 2, y - s(5) + l1 / 2, s(10) - l1, s(10) - l1);
      },
      10,
      `Derogado (${miles(st.repealed)})`,
    );
    item(
      (x0, y) => {
        dot(ctx, x0 + s(4), y, s(4), P.alert, P.paper, 0);
        dot(ctx, x0 + s(12), y, s(4), P.amber, P.paper, 0);
      },
      16,
      `Hallazgo verificado (${st.published})`,
    );
    item(
      (x0, y) => {
        liftArc(ctx, { x: x0, y: y + s(4) }, { x: x0 + s(20), y: y + s(2) }, {
          dpr: scale,
          color: P.alert,
          width: Math.max(1, 1.3 * scale),
          dash: [s(3), s(2)],
          head: s(3.5),
        });
        ctx.setLineDash([s(1.6), s(1.2)]);
        ctx.strokeStyle = P.alert;
        ctx.lineWidth = Math.max(1, s(1));
        ctx.strokeRect(x0 + s(24) + 0.5, y - s(5) + 0.5, s(10) - 1, s(10) - 1);
        ctx.setLineDash([]);
      },
      34,
      `Remisión rota (${st.broken})`,
    );
    ctx.font = `500 ${s(11)}px ${P.mono}`;
    ctx.fillStyle = P.mute;
    ctx.textAlign = "right";
    ctx.fillText(`Fuente: SPIJ (MINJUSDH), ${D.snapshot} · leyes-pe.crafter.ing`, s(WC - M), ly);
    ctx.textAlign = "start";
    return cv;
  }

  /* motion: restrained editorial easing, skipped entirely under prefers-reduced-motion */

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
      for (let i = 0; i < 24; i++) {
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

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function snapshotCanvas(src) {
    if (!src.width || !src.height) return null;
    const c = makeCanvas(src.width, src.height);
    c.getContext("2d").drawImage(src, 0, 0);
    return c;
  }

  function restartAnim(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* /mapa workbench */

  const CHIP_TONE = { ...TONE, numeracion: "neutral" };

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("is-on"), 2400);
  }

  function initMapa(app) {
    const els = {
      rama: $("#m-rama"),
      tipo: $("#m-tipo"),
      norma: $("#m-norma"),
      head: $("#m-head"),
      wrap: $("#m-wrap"),
      canvas: $("#m-canvas"),
      svg: $("#m-pins"),
      tip: $("#m-tip"),
      panel: $("#m-panel"),
      sheet: $("#m-sheet"),
      sheetLabel: $("#m-sheet-l"),
      ov: $("#m-panel-overview"),
      law: $("#m-panel-law"),
      top: $("#m-top"),
      png: $("#m-png"),
    };
    const ctx = els.canvas.getContext("2d");
    const st = { D: null, refs: null, cards: null, cardsP: null, G: null, LG: null, P: null, PL: null, key: "", touch: false, panelKey: null };
    const S = {
      norma: "",
      h: "",
      caso: "",
      rama: "",
      tipo: "",
      vig: true,
      hoverLaw: null,
      hoverMark: null,
      hoverCell: null,
      hoverArc: null,
      hlRail: null,
      hlMark: null,
    };
    const mobileMQ = matchMedia("(max-width: 860px)");
    const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
    const MS = { zoom: 220, law: 220, filter: 160, select: 180 };
    const tr = { raf: 0 };

    function readURL() {
      const D = st.D;
      const q = new URLSearchParams(location.search);
      S.rama = D.ramaBy.has(q.get("rama")) ? q.get("rama") : "";
      S.tipo = D.typeBy.has(q.get("tipo")) ? q.get("tipo") : "";
      S.h = D.markBy.has(q.get("h")) ? q.get("h") : "";
      S.caso = D.caseBy.has(q.get("caso")) ? q.get("caso") : "";
      S.vig = q.get("vigentes") !== "0";
      let n = D.byId.has(q.get("norma")) ? q.get("norma") : "";
      if (!n && S.h) n = D.markBy.get(S.h).law;
      if (!n && S.caso) n = D.caseBy.get(S.caso).law;
      S.norma = n;
      S.hoverCell = null;
      S.hlRail = null;
    }

    function writeURL(push) {
      const q = new URLSearchParams();
      if (S.norma) q.set("norma", S.norma);
      if (S.h) q.set("h", S.h);
      if (S.caso) q.set("caso", S.caso);
      if (S.rama) q.set("rama", S.rama);
      if (S.tipo) q.set("tipo", S.tipo);
      if (!S.vig) q.set("vigentes", "0");
      const qs = q.toString();
      const next = `${location.pathname}${qs ? `?${qs}` : ""}`;
      if (next !== `${location.pathname}${location.search}`) history[push ? "pushState" : "replaceState"](null, "", next);
    }

    function buildControls() {
      const D = st.D;
      const byRama = new Map();
      for (const m of D.marks) byRama.set(m.rama, (byRama.get(m.rama) || 0) + 1);
      els.rama.innerHTML =
        `<option value="">Todas las ramas</option>` +
        D.ramas.map((r) => `<option value="${esc(r.key)}">${esc(r.label)} (${byRama.get(r.key) || 0})</option>`).join("");
      const byType = new Map();
      for (const m of D.marks) byType.set(m.type, (byType.get(m.type) || 0) + 1);
      els.tipo.innerHTML =
        `<option value="">Todos los tipos</option>` +
        D.types
          .filter((t) => byType.get(t.key))
          .map((t) => `<option value="${esc(t.key)}">${esc(t.label)} (${byType.get(t.key)})</option>`)
          .join("");
      const top = D.laws
        .filter((l) => l.f)
        .sort((a, b) => b.f - a.f || a.i - b.i)
        .slice(0, 8);
      els.top.innerHTML = top
        .map(
          (l) =>
            `<li><a href="/mapa?norma=${esc(l.id)}" data-norma="${esc(l.id)}"><span class="m-top-n">${l.f}</span>` +
            `<span class="m-top-l">${esc(l.name)}</span><span class="m-top-a">${esc(l.abbr)}</span></a></li>`,
        )
        .join("");
    }

    function syncControls() {
      const D = st.D;
      els.rama.value = S.rama;
      els.tipo.value = S.tipo;
      const groups = D.ramas
        .filter((r) => !S.rama || r.key === S.rama)
        .map((r) => {
          const opts = D.laws
            .filter((l) => l.rama === r.key)
            .map((l) => {
              const t = l.name.includes(l.abbr) ? l.name : `${l.name} · ${l.abbr}`;
              return `<option value="${esc(l.id)}">${esc(t)}${l.f ? ` (${l.f})` : ""}</option>`;
            })
            .join("");
          return `<optgroup label="${esc(r.label)}">${opts}</optgroup>`;
        })
        .join("");
      const html = `<option value="">Saltar a norma…</option>${groups}`;
      if (els.norma.dataset.k !== (S.rama || "*")) {
        els.norma.innerHTML = html;
        els.norma.dataset.k = S.rama || "*";
      }
      els.norma.value = S.norma && (!S.rama || D.byId.get(S.norma).rama === S.rama) ? S.norma : "";
    }

    function renderHead() {
      const D = st.D;
      const s = D.stats;
      if (!S.norma) {
        const filt = [];
        if (S.rama) filt.push(D.ramaBy.get(S.rama).label);
        if (S.tipo) filt.push(D.typeBy.get(S.tipo).label);
        const nm = D.marks.filter((m) => (!S.tipo || m.type === S.tipo) && (!S.rama || m.rama === S.rama)).length;
        els.head.innerHTML =
          `<div class="m-head-l"><p class="m-k">Vista general</p><p class="m-meta">${s.laws} normas · ` +
          `${miles(s.articles)} artículos · ${s.published} hallazgos verificados · ${s.broken} remisiones rotas</p></div>` +
          `<p class="m-hint" aria-live="polite">${
            filt.length
              ? `${esc(filt.join(" · "))}: ${words(nm, "hallazgo", "hallazgos")}`
              : "Haga clic en una norma para inspeccionar sus artículos y remisiones"
          }</p>`;
        return;
      }
      const l = D.byId.get(S.norma);
      const meta = [esc(l.abbr), words(l.n, "artículo", "artículos")];
      if (l.status !== "inForce") meta.push(esc(l.repBy ? `derogada por ${l.repBy}` : "derogada"));
      else meta.push(`${miles(l.n - l.rep.length)} vigentes`, words(l.rep.length, "derogado", "derogados"));
      meta.push(words(l.f, "hallazgo", "hallazgos"));
      meta.push(`<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">SPIJ ${esc(l.spij)}</a>`);
      els.head.innerHTML =
        `<button type="button" class="m-back" data-back>← Vista general</button>` +
        `<div class="m-head-l"><p class="m-k">Inspección de norma · ${esc(D.ramaBy.get(l.rama).label)}</p>` +
        `<h2 class="m-law-t">${esc(l.name)}</h2><p class="m-meta">${meta.join(" · ")}</p></div>` +
        `<label class="check m-vig"><input type="checkbox" data-vig${S.vig ? " checked" : ""}>` +
        `<span>Mostrar remisiones vigentes</span></label>`;
    }

    function card(e) {
      const D = st.D;
      const tone = CHIP_TONE[e.type] || "neutral";
      const t = D.typeBy.get(e.type);
      const src = e.law !== S.norma ? `<p class="m-card-src">${esc(D.byId.get(e.law).name)}</p>` : "";
      const cs = e.case ? `<a class="m-card-case" href="/#caso-${esc(e.case)}">Caso ${esc(e.case)}</a>` : "";
      const links = e.links
        .map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)} · SPIJ ${esc(x.spij)}</a>`)
        .join("");
      const tl = e.theoremLinks || [];
      const lead = tl.find((t) => t.name.endsWith("_holds")) || tl[0];
      const lean = lead
        ? `<a class="lean-link" href="${esc(lead.url)}" target="_blank" rel="noopener noreferrer" title="${esc(lead.name)}" aria-label="Teorema ${esc(lead.name)} en GitHub, línea ${lead.line}">Lean 4 #L${lead.line} <span aria-hidden="true">↗</span></a>`
        : "";
      return (
        `<article class="m-card m-card--${tone}${S.h === e.id ? " is-target" : ""}" id="m-h-${esc(e.id)}" data-id="${esc(e.id)}">` +
        `<header class="m-card-head"><span class="chip chip--${tone}">${esc(t ? t.label : e.type)}</span>` +
        `<span class="m-card-art">${esc(artLabel(e.art))}</span>${cs}</header>${src}` +
        `<h4 class="m-card-t">${esc(e.title)}</h4><p class="m-card-sum">${esc(e.summary)}</p>` +
        (e.quote ? `<blockquote class="m-card-q">“${esc(e.quote)}”</blockquote>` : "") +
        (e.impact ? `<p class="m-card-imp"><b>Consecuencia práctica.</b> ${esc(e.impact)}</p>` : "") +
        (e.note ? `<p class="m-card-note"><b>Nota del SPIJ.</b> ${esc(e.note)}</p>` : "") +
        `<footer class="m-card-foot"><button type="button" class="btn-cite" data-cite="${esc(e.cite)}">Copiar cita jurídica</button>` +
        `<div class="m-card-links">${links}<a href="/#h-${esc(e.id)}">Ficha en el buscador</a>${lean}</div></footer></article>`
      );
    }

    function lawPanel(l) {
      const D = st.D;
      const c = S.caso ? D.caseBy.get(S.caso) : null;
      let html =
        `<div class="m-law-head"><p class="m-k">${esc(D.ramaBy.get(l.rama).label)}</p><h2 class="m-law-name">${esc(l.name)}</h2>` +
        `<p class="m-meta">${esc(l.abbr)} · ${words(l.n, "artículo", "artículos")}` +
        ` · <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">Texto oficial en el SPIJ</a></p></div>`;
      if (c) {
        html +=
          `<div class="m-case-note"><p class="m-k m-k--alert">Caso ${esc(c.n)} · ${esc(c.norma)}</p>` +
          `<p class="m-case-t">${esc(c.title)}</p><a class="btn-text" href="/#caso-${esc(c.n)}">Leer el caso completo</a></div>`;
      }
      if (!st.cards) return `${html}<p class="m-loading">Cargando fichas…</p>`;
      const ord = (e) => (D.markBy.get(e.id) ? D.markBy.get(e.id).idx : 1e9);
      const own = st.cards
        .filter((e) => e.law === l.id && e.status !== "retenido")
        .sort((a, b) => (a.case || "99").localeCompare(b.case || "99") || ord(a) - ord(b) || a.id.localeCompare(b.id));
      const inc = st.cards.filter((e) => e.dst === l.id && e.law !== l.id && e.status !== "retenido");
      const pick = (xs) => (S.tipo ? xs.filter((e) => e.type === S.tipo) : xs);
      const fo = pick(own);
      const fi = pick(inc);
      const title = fo.length
        ? `Hallazgos verificados (${fo.length}${S.tipo ? ` de ${own.length}` : ""})`
        : own.length
          ? "Ningún hallazgo de este tipo en esta norma"
          : "Sin hallazgos verificados en esta norma";
      html += `<h3 class="m-h">${title}</h3>${fo.map(card).join("")}`;
      if (fi.length) html += `<h3 class="m-h">Remisiones rotas desde otras normas (${fi.length})</h3>${fi.map(card).join("")}`;
      return html;
    }

    function renderPanel(o = {}) {
      const key = S.norma || "*";
      const enter = o.enter || (st.panelKey !== null && st.panelKey !== key);
      st.panelKey = key;
      if (!S.norma) {
        els.ov.hidden = false;
        els.law.hidden = true;
        els.sheetLabel.textContent = "Lectura del plano y casos";
        if (enter && !reduceMQ.matches) restartAnim(els.ov, "is-enter");
        return;
      }
      const l = st.D.byId.get(S.norma);
      els.ov.hidden = true;
      els.law.hidden = false;
      els.sheetLabel.textContent = `${l.lbl} · ${words(l.f, "hallazgo", "hallazgos")}`;
      els.law.innerHTML = lawPanel(l);
      if (enter && !reduceMQ.matches) restartAnim(els.law, "is-enter");
      if (!st.cards) loadCards();
      if (S.h && st.cards) {
        const el = document.getElementById(`m-h-${S.h}`);
        if (el) {
          el.scrollIntoView({ block: "nearest", behavior: reduceMQ.matches ? "auto" : "smooth" });
          if (o.focus && !reduceMQ.matches) restartAnim(el, "is-focus");
        }
      }
    }

    function loadCards() {
      if (st.cardsP) return st.cardsP;
      st.cardsP = getJSON(app.getAttribute("data-cards"))
        .then((d) => {
          st.cards = d.entries;
          if (S.norma) renderPanel({ enter: true, focus: Boolean(S.h) });
        })
        .catch(() => {
          st.cardsP = null;
          const box = $(".m-loading", els.law);
          if (box) box.innerHTML = `No se pudieron cargar las fichas. <a href="/#explorador">Abrir el buscador</a>`;
        });
      return st.cardsP;
    }

    function paintTo(c2d) {
      if (st.G) {
        paintOverview(c2d, st.G, st.D, st.P, {
          rama: S.rama,
          tipo: S.tipo,
          hoverLaw: S.hoverLaw,
          hoverMark: S.hoverMark,
          hoverArc: S.hoverArc,
          ghostLabels: true,
          labelAll: true,
          big: st.G.W / st.G.dpr > 900,
          PL: st.PL,
        });
      } else if (st.LG) {
        paintLaw(c2d, st.LG, st.D, st.P, {
          tipo: S.tipo,
          vig: S.vig,
          caso: S.caso,
          selMark: S.h,
          hlMark: S.hlMark,
          hoverCell: S.hoverCell,
          hlRail: S.hlRail,
        });
      }
    }

    function paint() {
      if (!tr.raf) paintTo(ctx);
    }

    function stopAnim() {
      if (tr.raf) cancelAnimationFrame(tr.raf);
      tr.raf = 0;
      els.wrap.classList.remove("is-anim");
    }

    function animate(spec) {
      stopAnim();
      const W = els.canvas.width;
      const H = els.canvas.height;
      const t0 = performance.now();
      const frame = (e) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = st.P.paper;
        ctx.fillRect(0, 0, W, H);
        for (const L of spec.layers(e)) {
          if (L.alpha <= 0) continue;
          ctx.save();
          ctx.globalAlpha = Math.min(1, L.alpha);
          if (L.tf) {
            ctx.translate(L.tf.tx, L.tf.ty);
            ctx.scale(L.tf.s, L.tf.s);
            ctx.translate(-L.tf.ox, -L.tf.oy);
          }
          ctx.drawImage(L.img, 0, 0);
          ctx.restore();
        }
      };
      const step = (now) => {
        const t = Math.min(1, (now - t0) / spec.ms);
        if (t < 1) {
          frame(EASE(t));
          tr.raf = requestAnimationFrame(step);
        } else {
          tr.raf = 0;
          els.wrap.classList.remove("is-anim");
          paintTo(ctx);
        }
      };
      els.wrap.classList.add("is-anim");
      frame(0);
      tr.raf = requestAnimationFrame(step);
    }

    function transition(kind, prev, next, prevG, prevLG) {
      const lerp = (a, b, e) => a + (b - a) * e;
      const zoom = (G, LG) => {
        const B = G.blocks[LG.l.i];
        const gw = Math.max(1, LG.gridRight - LG.gx);
        const gh = Math.max(1, LG.gridBottom - LG.gy);
        return {
          bc: { x: B.x + B.w / 2, y: B.y + B.h / 2 },
          gc: { x: LG.gx + gw / 2, y: LG.gy + gh / 2 },
          k: clamp(Math.min(gw / Math.max(1, B.w), gh / Math.max(1, B.h)), 1, 8),
        };
      };
      if (kind === "in" && prevG && st.LG) {
        const { bc, gc, k } = zoom(prevG, st.LG);
        return {
          ms: MS.zoom,
          layers: (e) => [
            { img: prev, alpha: 1, tf: { s: lerp(1, k, e), ox: bc.x, oy: bc.y, tx: lerp(bc.x, gc.x, e), ty: lerp(bc.y, gc.y, e) } },
            { img: next, alpha: e, tf: { s: lerp(0.97, 1, e), ox: gc.x, oy: gc.y, tx: gc.x, ty: gc.y } },
          ],
        };
      }
      if (kind === "out" && prevLG && st.G) {
        const { bc, gc, k } = zoom(st.G, prevLG);
        return {
          ms: MS.zoom,
          layers: (e) => [
            { img: next, alpha: 1, tf: { s: lerp(1.03, 1, e), ox: bc.x, oy: bc.y, tx: bc.x, ty: bc.y } },
            { img: prev, alpha: 1 - e, tf: { s: lerp(1, 1 / k, e), ox: gc.x, oy: gc.y, tx: lerp(gc.x, bc.x, e), ty: lerp(gc.y, bc.y, e) } },
          ],
        };
      }
      const cx = next.width / 2;
      const cy = Math.min(next.height, prev.height) / 2;
      const scaled = kind === "law" || kind === "in" || kind === "out";
      return {
        ms: scaled ? MS.law : kind === "select" ? MS.select : MS.filter,
        layers: (e) => [
          { img: prev, alpha: 1 },
          { img: next, alpha: e, tf: scaled ? { s: lerp(0.985, 1, e), ox: cx, oy: cy, tx: cx, ty: cy } : null },
        ],
      };
    }

    function repaint(kind) {
      if (!st.G && !st.LG) return;
      const prev = !reduceMQ.matches && kind ? snapshotCanvas(els.canvas) : null;
      if (!prev) {
        stopAnim();
        paintTo(ctx);
        return;
      }
      const next = makeCanvas(els.canvas.width, els.canvas.height);
      paintTo(next.getContext("2d"));
      animate(transition(kind, prev, next, null, null));
    }

    function draw(anim) {
      const D = st.D;
      if (!D) return;
      const wrap = els.wrap;
      const cs = getComputedStyle(wrap);
      const W = Math.floor(wrap.clientWidth - Number.parseFloat(cs.paddingLeft) - Number.parseFloat(cs.paddingRight));
      const HA = Math.floor(wrap.clientHeight - Number.parseFloat(cs.paddingTop) - Number.parseFloat(cs.paddingBottom));
      if (W < 40) return;
      const mobile = mobileMQ.matches;
      const dpr = clamp(window.devicePixelRatio || 1, 1, 3);
      const prev = anim && !reduceMQ.matches && (st.G || st.LG) ? snapshotCanvas(els.canvas) : null;
      const prevG = st.G;
      const prevLG = st.LG;
      st.P = palette();
      let Hc;
      if (!S.norma) {
        const H = mobile ? Math.round(clamp(W * 1.18, 340, 760)) : Math.max(300, HA);
        st.G = layoutOverview(D, { W, H, dpr, band: W > 900 ? 14 : 12, gapY: W > 900 ? 10 : 7, maxCell: 12 });
        st.PL = pinLayout(ctx, st.G, D, st.P, { r: W > 900 ? 10 : 9, labels: true, big: W > 900 });
        st.LG = null;
        Hc = H;
      } else {
        const l = D.byId.get(S.norma);
        st.LG = layoutLaw(D, l, {
          W,
          H: mobile ? Number.POSITIVE_INFINITY : Math.max(300, HA),
          dpr,
          refs: st.refs,
          maxCell: mobile ? 34 : 48,
        });
        st.G = null;
        st.PL = null;
        Hc = Math.round(st.LG.H / dpr);
      }
      els.canvas.width = Math.round(W * dpr);
      els.canvas.height = Math.round(Hc * dpr);
      els.canvas.style.width = `${W}px`;
      els.canvas.style.height = `${Hc}px`;
      els.svg.style.width = `${W}px`;
      els.svg.style.height = `${Hc}px`;
      if (prev) {
        const next = makeCanvas(els.canvas.width, els.canvas.height);
        paintTo(next.getContext("2d"));
        animate(transition(anim, prev, next, prevG, prevLG));
      } else {
        stopAnim();
        paintTo(ctx);
      }
      if (st.G) {
        els.svg.hidden = false;
        renderPins(els.svg, st.G, st.PL, { href: (c) => `/mapa?caso=${c.n}` });
      } else {
        els.svg.hidden = true;
        els.svg.replaceChildren();
      }
      const l = S.norma ? D.byId.get(S.norma) : null;
      els.canvas.setAttribute(
        "aria-label",
        l
          ? `${l.name}: ${words(l.n, "artículo", "artículos")}, ${words(l.rep.length, "derogado", "derogados")} y ${words(l.f, "hallazgo verificado", "hallazgos verificados")}.`
          : describe(D),
      );
      st.key = `${wrap.clientWidth}x${wrap.clientHeight}x${S.norma}`;
    }
    const schedule = rafOnce(() => draw());

    function render(o = {}) {
      syncControls();
      app.dataset.mode = S.norma ? "law" : "overview";
      document.title = S.norma
        ? `${st.D.byId.get(S.norma).name} · El plano · leyes-pe`
        : "El plano de la legislación peruana · leyes-pe";
      renderHead();
      renderPanel({ focus: o.focus });
      hideTip(els.tip);
      if (o.top) els.wrap.scrollTop = 0;
      draw(o.anim);
    }

    function select(id, o = {}) {
      S.h = id;
      writeURL(false);
      renderPanel({ focus: true });
      repaint("select");
      if (o.open && mobileMQ.matches) openSheet(true);
    }

    function goLaw(id, extra = {}) {
      const anim = S.norma ? (S.norma === id ? "select" : "law") : "in";
      S.norma = id;
      S.h = extra.h || "";
      S.caso = extra.caso || "";
      S.hoverCell = null;
      S.hlRail = null;
      S.hoverLaw = null;
      S.hoverMark = null;
      if (S.rama && st.D.byId.get(id).rama !== S.rama) S.rama = "";
      writeURL(true);
      render({ top: true, anim, focus: Boolean(S.h) });
      if (extra.open) openSheet(true);
    }

    function goOverview() {
      const anim = S.norma ? "out" : "filter";
      S.norma = "";
      S.h = "";
      S.caso = "";
      S.hoverCell = null;
      S.hlRail = null;
      writeURL(true);
      render({ top: true, anim });
    }

    function goCase(n) {
      const c = st.D.caseBy.get(n);
      if (c) goLaw(c.law, { caso: n, open: mobileMQ.matches });
    }

    function openSheet(on) {
      els.panel.classList.toggle("is-open", on);
      els.sheet.setAttribute("aria-expanded", String(on));
    }

    function point(ev) {
      const r = els.canvas.getBoundingClientRect();
      const w = els.wrap.getBoundingClientRect();
      const dpr = (st.G || st.LG).dpr;
      return {
        x: (ev.clientX - r.left) * dpr,
        y: (ev.clientY - r.top) * dpr,
        tx: ev.clientX - w.left + els.wrap.scrollLeft,
        ty: ev.clientY - w.top + els.wrap.scrollTop,
      };
    }

    function cellTip(k) {
      const D = st.D;
      const LG = st.LG;
      const l = LG.l;
      let html = `<p class="tip-k">${esc(l.lbl)}</p><p class="tip-t">${esc(artLabel(numsOf(l)[k]))} · ${l.repSet.has(k) ? "derogado" : "vigente"}</p>`;
      for (const m of l.marks) if (m.idx === k) html += `${chip(m.type, D)}<p class="tip-m">${esc(m.title)}</p>`;
      for (const b of l.out) {
        if (b.srcIdx !== k) continue;
        const where = b.dst === l.id ? b.label : `${D.byId.get(b.dst).lbl}, ${b.label}`;
        html += `<p class="tip-m tip-m--alert">Remisión rota: ${esc(where)}</p>`;
      }
      if (LG.refsReady) {
        let out = 0;
        let inn = 0;
        for (const row of LG.internal) {
          if (row[1] === k) out++;
          if (row[3] === k) inn++;
        }
        for (const r of LG.rail) {
          for (const row of r.out) if (row[1] === k) out++;
          for (const row of r.inn) if (row[3] === k) inn++;
        }
        const parts = [];
        if (out) parts.push(`${words(out, "remisión vigente", "remisiones vigentes")}`);
        if (inn) parts.push(`citado ${words(inn, "vez", "veces")}`);
        if (parts.length) html += `<p class="tip-m">${esc(parts.join(" · "))}</p>`;
      }
      return html;
    }

    function railTip(r) {
      const names = r.law ? `${r.law.name} · ${r.law.abbr}` : r.laws.map((x) => x.lbl).join(", ");
      const counts = [];
      if (r.out.length) counts.push(`${words(r.out.length, "remisión saliente", "remisiones salientes")}`);
      if (r.inn.length) counts.push(`${words(r.inn.length, "remisión entrante", "remisiones entrantes")}`);
      const broken = [...new Set([...r.bOut, ...r.bIn].map((b) => b.label))];
      return (
        `<p class="tip-t">${esc(names)}</p>` +
        (counts.length ? `<p class="tip-m">${esc(counts.join(" · "))}</p>` : "") +
        (broken.length ? `<p class="tip-m tip-m--alert">Remisión rota: ${esc(broken.join(" · "))}</p>` : "") +
        (r.law ? `<p class="tip-h">Clic para inspeccionar esta norma</p>` : "")
      );
    }

    function hover(ev, sticky) {
      if (!st.G && !st.LG) return;
      const pt = point(ev);
      if (st.G) {
        const h = hitOverview(st.G, st.D, pt.x, pt.y, S);
        const hl = h && h.kind === "block" ? h.law.id : null;
        const hm = h && h.kind === "mark" ? h.m.id : null;
        const ha = h && h.kind === "arc" ? h.b.fid : null;
        if (hl !== S.hoverLaw || hm !== S.hoverMark || ha !== S.hoverArc) {
          S.hoverLaw = hl;
          S.hoverMark = hm;
          S.hoverArc = ha;
          paint();
        }
        els.canvas.style.cursor = h ? "pointer" : "default";
        if (!h) return hideTip(els.tip);
        const hint = h.kind === "block" || h.kind === "ghost" ? "Clic para inspeccionar" : "Clic para abrir la ficha";
        showTip(els.tip, els.wrap, tipHTML(h, st.D, { hint, cell: true }), pt.tx, pt.ty);
        return;
      }
      const h = hitLaw(st.LG, pt.x, pt.y, S);
      const cell = h && h.kind === "cell" ? h.k : null;
      const rail = h && h.kind === "rail" ? h.i : null;
      if (cell !== S.hoverCell || rail !== S.hlRail) {
        S.hoverCell = cell;
        S.hlRail = rail;
        paint();
      }
      els.canvas.style.cursor = h && (h.kind === "rail" ? h.r.law : true) ? "pointer" : "default";
      if (!h) return hideTip(els.tip);
      const html =
        h.kind === "cell"
          ? cellTip(h.k)
          : h.kind === "rail"
            ? railTip(h.r)
            : tipHTML(h, st.D, { hint: h.kind === "arc" ? "Clic para destacar la ficha" : "" });
      showTip(els.tip, els.wrap, html, pt.tx, pt.ty);
      if (sticky) clearTimeout(hover.t);
    }

    els.canvas.addEventListener("pointerdown", (ev) => {
      st.touch = ev.pointerType !== "mouse";
    });
    els.canvas.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "mouse") hover(ev);
    });
    els.canvas.addEventListener("pointerleave", (ev) => {
      if (ev.pointerType !== "mouse") return;
      hideTip(els.tip);
      if (S.hoverLaw || S.hoverMark || S.hoverArc || S.hoverCell != null || S.hlRail != null) {
        S.hoverLaw = null;
        S.hoverMark = null;
        S.hoverArc = null;
        S.hoverCell = null;
        S.hlRail = null;
        paint();
      }
    });
    els.canvas.addEventListener("click", (ev) => {
      const pt = point(ev);
      if (st.G) {
        const h = hitOverview(st.G, st.D, pt.x, pt.y, S);
        if (!h) return;
        if (h.kind === "mark") goLaw(h.law.id, { h: h.m.id, open: mobileMQ.matches });
        else if (h.kind === "arc") goLaw(h.b.src, { h: h.b.fid, open: mobileMQ.matches });
        else goLaw(h.law.id);
        return;
      }
      if (!st.LG) return;
      const h = hitLaw(st.LG, pt.x, pt.y, S);
      if (h && h.kind === "rail" && h.r.law) return goLaw(h.r.law.id);
      if (h && h.kind === "arc") select(h.b.fid, { open: true });
      if (h && h.kind === "cell") {
        const m = st.LG.l.marks.find((x) => x.idx === h.k && (!S.tipo || x.type === S.tipo));
        if (m) select(m.id, { open: true });
      }
      if (st.touch) hover(ev, true);
    });

    els.svg.addEventListener("click", (ev) => {
      const a = ev.target.closest(".pin");
      if (!a) return;
      ev.preventDefault();
      goCase(a.getAttribute("data-caso"));
    });
    const pinTip = (a) => {
      const c = st.D?.caseBy.get(a.getAttribute("data-caso"));
      if (!c) return;
      const w = els.wrap.getBoundingClientRect();
      const b = $(".pin-dot", a).getBoundingClientRect();
      showTip(
        els.tip,
        els.wrap,
        `<p class="tip-k tip-k--alert">Caso ${esc(c.n)} · ${esc(c.norma)}</p><p class="tip-t">${esc(c.sumario)}</p>` +
          (c.pin.label ? `<p class="tip-m tip-m--alert">${esc(c.pin.label)}</p>` : "") +
          `<p class="tip-h">Clic para inspeccionar el caso</p>`,
        b.right - w.left + els.wrap.scrollLeft - 4,
        b.bottom - w.top + els.wrap.scrollTop - 4,
      );
    };
    els.svg.addEventListener("mouseover", (ev) => {
      const a = ev.target.closest(".pin");
      if (a) pinTip(a);
    });
    els.svg.addEventListener("mouseout", (ev) => {
      if (ev.target.closest(".pin")) hideTip(els.tip);
    });
    els.svg.addEventListener("focusin", (ev) => {
      const a = ev.target.closest(".pin");
      if (a) pinTip(a);
    });
    els.svg.addEventListener("focusout", () => hideTip(els.tip));

    els.head.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-back]")) goOverview();
    });
    els.head.addEventListener("change", (ev) => {
      if (!ev.target.matches("[data-vig]")) return;
      S.vig = ev.target.checked;
      writeURL(false);
      repaint("filter");
    });
    els.rama.addEventListener("change", () => {
      S.rama = els.rama.value;
      let anim = "filter";
      if (S.norma && S.rama && st.D.byId.get(S.norma).rama !== S.rama) {
        S.norma = "";
        S.h = "";
        S.caso = "";
        anim = "out";
      }
      writeURL(false);
      render({ anim });
    });
    els.tipo.addEventListener("change", () => {
      S.tipo = els.tipo.value;
      writeURL(false);
      render({ anim: "filter" });
    });
    els.norma.addEventListener("change", () => {
      if (els.norma.value) goLaw(els.norma.value);
      else goOverview();
    });
    $("#m-filters").addEventListener("submit", (ev) => ev.preventDefault());

    els.panel.addEventListener("click", (ev) => {
      const c = ev.target.closest("a[data-caso]");
      if (c) {
        ev.preventDefault();
        goCase(c.getAttribute("data-caso"));
        return;
      }
      const n = ev.target.closest("a[data-norma]");
      if (n) {
        ev.preventDefault();
        goLaw(n.getAttribute("data-norma"), { open: false });
        return;
      }
      const cardEl = ev.target.closest(".m-card");
      if (cardEl && !ev.target.closest("a, button, textarea")) select(cardEl.getAttribute("data-id"));
    });
    els.panel.addEventListener("mouseover", (ev) => {
      const cardEl = ev.target.closest(".m-card");
      const id = cardEl ? cardEl.getAttribute("data-id") : null;
      if (id !== S.hlMark && st.LG) {
        S.hlMark = id;
        paint();
      }
    });
    els.panel.addEventListener("mouseleave", () => {
      if (S.hlMark && st.LG) {
        S.hlMark = null;
        paint();
      }
    });
    els.sheet.addEventListener("click", () => openSheet(!els.panel.classList.contains("is-open")));

    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || ev.target.closest("input, select, textarea")) return;
      if (els.panel.classList.contains("is-open")) openSheet(false);
      else if (S.norma) goOverview();
    });
    window.addEventListener("popstate", () => {
      if (!st.D) return;
      const before = S.norma;
      readURL();
      const anim = before === S.norma ? "filter" : !before ? "in" : !S.norma ? "out" : "law";
      render({ top: true, anim });
    });

    async function makePNG(scale = 1) {
      return renderPNG(st.D, S, st.refs, scale);
    }

    els.png.addEventListener("click", async () => {
      if (!st.D) return;
      els.png.disabled = true;
      try {
        const cv = await makePNG(1);
        const blob = await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const slug = S.norma ? `-${S.norma.toLowerCase()}` : S.rama ? `-${S.rama}` : "";
        a.href = url;
        a.download = `leyes-pe-plano${slug}.png`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast("PNG de 1200 × 675 descargado.");
      } catch {
        toast("No se pudo generar el PNG.");
      } finally {
        els.png.disabled = false;
      }
    });

    window.leyesMapa = {
      png: async (scale = 1) => (await makePNG(scale)).toDataURL("image/png"),
      state: () => ({ norma: S.norma, h: S.h, caso: S.caso, rama: S.rama, tipo: S.tipo, vig: S.vig }),
    };

    new ResizeObserver(() => {
      const key = `${els.wrap.clientWidth}x${els.wrap.clientHeight}x${S.norma}`;
      if (key !== st.key) schedule();
    }).observe(els.wrap);
    onTheme(schedule);
    if (document.fonts?.ready) document.fonts.ready.then(schedule);

    getJSON(app.getAttribute("data-src"))
      .then((raw) => {
        st.D = prep(raw);
        buildControls();
        readURL();
        writeURL(false);
        app.classList.add("is-ready");
        render();
        if (S.h && mobileMQ.matches) openSheet(true);
        return getJSON(app.getAttribute("data-refs"));
      })
      .then((rows) => {
        st.refs = rows;
        if (S.norma) draw("filter");
      })
      .catch(() => {
        if (!st.D) {
          app.classList.add("is-failed");
          els.head.innerHTML = `<p class="m-hint">No se pudo cargar el plano. Los datos están en <a href="/mapa.json">mapa.json</a>.</p>`;
        }
      });
  }

  const fig = $("#plano");
  if (fig) initHero(fig);
  const app = $("#mapa-app");
  if (app) initMapa(app);
})();
