/*
 * Ornament maker (/ornament-macher/): turns a filled SVG into a printable two-colour ornament.
 * Every separate outline is an island; connectors (own part, second colour, half height) join loose islands.
 * Export: 3MF with two parts – body → filament 1, connectors → filament 2.
 *
 * Port of editor.html from the repo falkorichter/2d (keep geometry and 3MF format in sync with it and with
 * ornament/make_ornament.py there). Differences: libraries are local copies (assets/js/third-party/), the
 * editor lives inside the page layout, and it contains no visible text – all labels and messages come from
 * data-msg-* attributes on #ornament-editor (German page content).
 * Needs: polygonClipping, earcut, JSZip (loaded before this file).
 */
(function () {
  'use strict';
  const root = document.getElementById('ornament-editor');
  if (!root || !window.polygonClipping || !window.earcut || !window.JSZip) return;

  const pc = window.polygonClipping;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (name) => root.querySelector('[data-oe="' + name + '"]');
  const stage = $('stage');

  // messages from the page: data-msg-foo-bar="… {name} …" → msg('fooBar', { name })
  const msg = (key, vars = {}) => (root.dataset['msg' + key[0].toUpperCase() + key.slice(1)] || key)
    .replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ''));
  const num = (v, digits = 1) => Number(v).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  // ---------- state ----------
  let S = null;            // { name, vb:[x,y,w,h], islands:[{rings, area, bbox}], segs:[...], body:MultiPolygon }
  let conns = [];          // [{a:[x,y], b:[x,y], ia, ib, w, l}]
  const params = { w: 1.4, l: 1.5, t: 3, h: 1.5 };
  let sel = -1, adding = false, view = null, exact = [];

  // ---------- geometry helpers ----------
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const len = (v) => Math.hypot(v[0], v[1]);
  function ringArea(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; }
  function inRing(p, r) {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  }
  function bboxOf(pts) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    return b;
  }
  function closestOnSeg(p, a, b) {
    const d = sub(b, a), l2 = d[0] * d[0] + d[1] * d[1];
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l2)) : 0;
    return [a[0] + t * d[0], a[1] + t * d[1]];
  }
  function mpArea(mp) { return mp.reduce((s, poly) => s + poly.reduce((t, r, i) => t + (i ? -1 : 1) * Math.abs(ringArea(r)), 0), 0); }

  // ---------- SVG parsing ----------
  // Flatten every subpath of every filled path into a ring (mm, SVG coordinates, y down).
  function parseSvg(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.nodeName !== 'svg') throw new Error(msg('notSvg'));
    let vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || vb.some(isNaN)) vb = [0, 0, parseFloat(svg.getAttribute('width')) || 100, parseFloat(svg.getAttribute('height')) || 100];
    const paths = [...doc.querySelectorAll('path')].filter(p => p.id !== 'connectors');
    const host = document.createElementNS(NS, 'svg'); host.style.cssText = 'position:absolute;width:0;height:0';
    document.body.appendChild(host);
    const rings = [];
    for (const p of paths) {
      let start = [0, 0], cur = [0, 0];
      for (let sp of (p.getAttribute('d') || '').match(/[Mm][^Mm]*/g) || []) {
        if (sp[0] === 'm') {                       // relative moveto -> absolute (later pairs are relative linetos)
          const m = sp.slice(1).trim().match(/^([-+]?[\d.]+(?:e[-+]?\d+)?)[\s,]*([-+]?[\d.]+(?:e[-+]?\d+)?)(.*)$/is);
          if (!m) continue;
          const x = cur[0] + +m[1], y = cur[1] + +m[2], rest = m[3].trim();
          sp = `M${x},${y}` + (/^[-+.\d]/.test(rest) ? ' l' + rest : rest);
        }
        const el = document.createElementNS(NS, 'path'); el.setAttribute('d', sp); host.appendChild(el);
        let pts;
        if (/^[MLZz\s\d.,eE+-]*$/.test(sp)) {       // polygon: take the vertices as they are
          const n = sp.replace(/[MLZz]/g, ' ').trim().split(/[\s,]+/).map(Number);
          pts = []; for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
        } else {                                   // curves: sample every 0.2 mm
          const L = el.getTotalLength(), steps = Math.max(8, Math.ceil(L / 0.2));
          pts = []; for (let i = 0; i < steps; i++) { const q = el.getPointAtLength(L * i / steps); pts.push([q.x, q.y]); }
        }
        const endPt = el.getTotalLength() ? el.getPointAtLength(el.getTotalLength()) : { x: pts[0][0], y: pts[0][1] };
        start = pts[0] || start; cur = /[Zz]\s*$/.test(sp) ? start : [endPt.x, endPt.y];
        pts = pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1]);
        if (pts.length > 1 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1]) pts.pop();
        if (pts.length >= 3 && Math.abs(ringArea(pts)) > 1e-6) rings.push(pts);
      }
    }
    host.remove();
    if (!rings.length) throw new Error(msg('noShapes'));

    // even-odd nesting: depth 0, 2, … = outer rings (islands), odd = holes of the smallest container
    const depth = rings.map((r, i) => rings.filter((o, j) => j !== i && Math.abs(ringArea(o)) > Math.abs(ringArea(r)) && inRing(r[0], o)).length);
    const islands = [];
    rings.forEach((r, i) => { if (depth[i] % 2 === 0) islands.push({ rings: [r], idx: i }); });
    rings.forEach((r, i) => {
      if (depth[i] % 2 === 0) return;
      let best = null;
      for (const is of islands) if (depth[is.idx] === depth[i] - 1 && inRing(r[0], is.rings[0]) && (!best || Math.abs(ringArea(is.rings[0])) < Math.abs(ringArea(best.rings[0])))) best = is;
      if (best) best.rings.push(r);
    });
    for (const is of islands) { is.area = Math.abs(ringArea(is.rings[0])) - is.rings.slice(1).reduce((s, r) => s + Math.abs(ringArea(r)), 0); is.bbox = bboxOf(is.rings[0]); }
    const segs = [];                               // [ax, ay, bx, by, island]
    islands.forEach((is, k) => is.rings.forEach(r => r.forEach((p, i) => { const q = r[(i + 1) % r.length]; segs.push([p[0], p[1], q[0], q[1], k]); })));
    return { vb, islands, segs, body: islands.map(is => is.rings) };
  }

  // nearest point on any island edge (optionally only one island)
  function snap(p, only = -1) {
    let best = null, bd = Infinity;
    for (const s of S.segs) {
      if (only >= 0 && s[4] !== only) continue;
      const q = closestOnSeg(p, [s[0], s[1]], [s[2], s[3]]), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
      if (d < bd) { bd = d; best = { p: q, island: s[4], d: Math.sqrt(d) }; }
    }
    return best;
  }
  function islandAt(p) {                           // island containing p (inside outer ring, not in a hole)
    return S.islands.findIndex(is => inRing(p, is.rings[0]) && !is.rings.slice(1).some(h => inRing(p, h)));
  }

  // ---------- suggestion: minimum spanning tree over the islands (like make_ornament.py) ----------
  function closestPair(A, B) {
    let best = { d: Infinity };
    const test = (P, Q, swap) => {
      for (const r of P.rings) for (const p of r) for (const q2 of Q.rings) for (let i = 0; i < q2.length; i++) {
        const c = closestOnSeg(p, q2[i], q2[(i + 1) % q2.length]), d = Math.hypot(c[0] - p[0], c[1] - p[1]);
        if (d < best.d) best = swap ? { d, a: c, b: p } : { d, a: p, b: c };
      }
    };
    test(A, B, false); test(B, A, true);
    return best;                                   // a on A, b on B
  }
  function suggest() {
    const n = S.islands.length; conns = []; sel = -1;
    if (n < 2) return refresh();
    const rootIsland = S.islands.reduce((m, is, i) => is.area > S.islands[m].area ? i : m, 0);
    const pairs = new Map(), key = (i, j) => i < j ? i + ',' + j : j + ',' + i;
    const pair = (i, j) => { const k = key(i, j); if (!pairs.has(k)) { const r = closestPair(S.islands[Math.min(i, j)], S.islands[Math.max(i, j)]); pairs.set(k, r); } const r = pairs.get(k); return i < j ? r : { d: r.d, a: r.b, b: r.a }; };
    const tree = new Set([rootIsland]);
    while (tree.size < n) {
      let best = null;
      for (let i = 0; i < n; i++) if (!tree.has(i)) for (const j of tree) {
        // cheap bbox lower bound first
        const A = S.islands[i].bbox, B = S.islands[j].bbox;
        const lb = Math.hypot(Math.max(0, A[0] - B[2], B[0] - A[2]), Math.max(0, A[1] - B[3], B[1] - A[3]));
        if (best && lb >= best.d) continue;
        const r = pair(i, j);
        if (!best || r.d < best.d) best = { d: r.d, i, j, a: r.a, b: r.b };
      }
      tree.add(best.i);
      conns.push({ a: best.a, b: best.b, ia: best.i, ib: best.j, w: params.w, l: params.l });
    }
    refresh();
  }

  // ---------- connector geometry ----------
  function rectPoly(p, q, w) {
    const d = sub(q, p), L = len(d) || 1e-9, u = [d[0] / L, d[1] / L], n = [-u[1] * w / 2, u[0] * w / 2];
    return [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]];
  }
  function connRects(c) {
    const d = sub(c.b, c.a), L = len(d) || 1e-9, u = [d[0] / L, d[1] / L], e = 0.02;
    const ext = (k) => [[c.a[0] - u[0] * k, c.a[1] - u[1] * k], [c.b[0] + u[0] * k, c.b[1] + u[1] * k]];
    const [a1, b1] = ext(c.l), [a0, b0] = ext(e);
    return { full: rectPoly(a1, b1, c.w), core: rectPoly(a0, b0, c.w) };
  }
  // exact: (full ∩ islands it may touch) ∪ core, keeping only pieces attached to the core
  function connGeometry(c) {
    const { full, core } = connRects(c), fb = bboxOf(full);
    const near = S.islands.filter(is => is.bbox[0] <= fb[2] && is.bbox[2] >= fb[0] && is.bbox[1] <= fb[3] && is.bbox[3] >= fb[1]).map(is => is.rings);
    const inside = near.length ? pc.intersection([full], near) : [];
    const all = pc.union([core], ...(inside.length ? [inside] : []));
    const kept = all.filter(poly => pc.intersection(poly, [core]).length > 0);
    return { poly: kept.length ? kept : [[core]], inside };
  }

  // ---------- rendering ----------
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const ringsD = (rings) => rings.map(r => 'M' + r.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join('L') + 'Z').join('');
  let gConn, gHandles, ghost;

  function buildScene() {
    stage.textContent = '';
    const defs = el('defs', {}, stage);
    el('path', { id: 'oe-body-shape', d: S.islands.map(is => ringsD(is.rings)).join(''), 'clip-rule': 'evenodd' }, defs);
    const gBody = el('g', {}, stage);
    el('use', { href: '#oe-body-shape', class: 'oe-body' }, gBody);
    gConn = el('g', {}, stage);
    gHandles = el('g', {}, stage);
    ghost = el('line', { class: 'oe-ghost', visibility: 'hidden' }, stage);
  }

  function fitView() {
    const [x, y, w, h] = S.vb, r = stage.clientWidth / stage.clientHeight, pad = 0.08;
    let W = w * (1 + 2 * pad), H = h * (1 + 2 * pad);
    if (W / H < r) W = H * r; else H = W / r;
    view = [x + w / 2 - W / 2, y + h / 2 - H / 2, W, H];
    applyView();
  }
  function applyView() { stage.setAttribute('viewBox', view.join(' ')); drawConnectors(); }

  function components() {                         // union-find over islands via connectors
    const n = S.islands.length, par = [...Array(n).keys()], f = (i) => par[i] === i ? i : (par[i] = f(par[i]));
    for (const c of conns) if (c.ia >= 0 && c.ib >= 0) par[f(c.ia)] = f(c.ib);
    const r = f(S.islands.reduce((m, is, i) => is.area > S.islands[m].area ? i : m, 0));
    return S.islands.map((_, i) => f(i) === r);
  }

  function drawConnectors(dragging = -1) {
    if (!S) return;
    gConn.textContent = ''; gHandles.textContent = '';
    const px = view[2] / stage.clientWidth;        // mm per screen pixel
    const ok = components();                       // loose islands
    S.islands.forEach((is, i) => { if (!ok[i]) el('path', { d: ringsD(is.rings), class: 'oe-loose', 'stroke-width': 3 * px }, gConn); });
    conns.forEach((c, i) => {
      const g = el('g', { 'data-i': i }, gConn);
      const cls = 'oe-conn' + (i === sel ? ' oe-selected' : '');
      if (i === dragging || !exact[i]) {          // fast preview: clip the full rectangle to body ∪ core
        const { full, core } = connRects(c);
        const cp = el('clipPath', { id: 'oe-clip' + i }, g);
        el('use', { href: '#oe-body-shape' }, cp);
        el('path', { d: ringsD([core]) }, cp);
        el('path', { d: ringsD([full]), class: cls, 'clip-path': `url(#oe-clip${i})`, 'stroke-width': 2 * px, 'data-i': i }, g);
      } else {
        el('path', { d: exact[i].poly.map(ringsD).join(''), 'fill-rule': 'evenodd', class: cls, 'stroke-width': 2 * px, 'data-i': i }, g);
        if (exact[i].inside.length) el('path', { d: exact[i].inside.map(ringsD).join(''), class: 'oe-inside', 'stroke-width': px, 'stroke-dasharray': `${3 * px} ${2 * px}` }, g);
      }
      if (i === sel || adding === false) {
        for (const end of ['a', 'b'])
          el('circle', { cx: c[end][0], cy: c[end][1], r: (i === sel ? 5 : 3) * px, class: 'oe-handle', 'stroke-width': (i === sel ? 1.5 : 1) * px, 'data-i': i, 'data-end': end }, gHandles);
      }
    });
  }

  function recompute(only = null) {
    if (only === null) exact = conns.map(connGeometry);
    else exact[only] = connGeometry(conns[only]);
  }

  function refresh(only = null) {
    recompute(only);
    drawConnectors();
    updatePanel();
    save();
  }

  function setStatus(lines) {                     // lines: [[text, className?], …]
    const box = $('status'); box.replaceChildren();
    lines.forEach(([text, cls], i) => {
      if (i) box.append(document.createElement('br'));
      if (cls) { const b = document.createElement('strong'); b.className = cls; b.textContent = text; box.append(b); }
      else box.append(text);
    });
  }

  function updatePanel() {
    if (S) {
      const ok = components(), loose = ok.filter(x => !x).length;
      const overlap = exact.reduce((s, e) => s + (e ? mpArea(e.inside) : 0), 0);
      setStatus([
        [msg('status', { name: S.name, islands: S.islands.length, conns: conns.length, overlap: num(overlap) })],
        loose ? [msg(loose > 1 ? 'looseMany' : 'looseOne', { n: loose }), 'oe-bad'] : [msg('allConnected'), 'oe-ok'],
      ]);
    }
    $('del').disabled = sel < 0;
    $('sel-title').textContent = sel >= 0 ? msg('selected', { n: sel + 1 }) : msg('newConnectors');
    const src = sel >= 0 ? conns[sel] : params;
    $('w').value = src.w; $('wo').value = num(src.w) + ' mm';
    $('l').value = src.l; $('lo').value = num(src.l) + ' mm';
    $('t').value = params.t; $('to').value = num(params.t) + ' mm';
    $('h').value = params.h; $('ho').value = num(params.h) + ' mm';
  }

  // ---------- interaction ----------
  function toModel(ev) {
    const pt = stage.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(stage.getScreenCTM().inverse());
    return [p.x, p.y];
  }
  function endpoint(p, ev) {                       // snapped endpoint + its island
    if (ev.altKey) { const k = islandAt(p); const s = snap(p); return { p, island: k >= 0 ? k : (s && s.d < 1 ? s.island : -1) }; }
    const s = snap(p); return { p: s.p, island: s.island };
  }
  let drag = null;
  stage.addEventListener('pointerdown', (ev) => {
    if (!S) return;
    stage.setPointerCapture(ev.pointerId);
    const t = ev.target, p = toModel(ev);
    if (t.classList.contains('oe-handle')) { sel = +t.dataset.i; drag = { kind: 'end', i: sel, end: t.dataset.end }; updatePanel(); return; }
    if (adding) { const s = endpoint(p, ev); drag = { kind: 'add', a: s }; ghost.setAttribute('visibility', 'visible'); return; }
    if (t.dataset && t.dataset.i !== undefined) { sel = +t.dataset.i; drawConnectors(); updatePanel(); return; }
    drag = { kind: 'pan', start: [ev.clientX, ev.clientY], view: [...view], moved: false };
    stage.classList.add('oe-panning');
  });
  stage.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const p = toModel(ev);
    if (drag.kind === 'end') {
      const s = endpoint(p, ev); const c = conns[drag.i];
      c[drag.end] = s.p; c[drag.end === 'a' ? 'ia' : 'ib'] = s.island;
      requestAnimationFrame(() => drawConnectors(drag ? drag.i : -1));
    } else if (drag.kind === 'add') {
      const s = endpoint(p, ev); drag.b = s;
      const px = view[2] / stage.clientWidth;
      for (const [k, v] of Object.entries({ x1: drag.a.p[0], y1: drag.a.p[1], x2: s.p[0], y2: s.p[1], 'stroke-width': Math.max(params.w, 3 * px) })) ghost.setAttribute(k, v);
    } else if (drag.kind === 'pan') {
      const k = view[2] / stage.clientWidth;
      view = [drag.view[0] - (ev.clientX - drag.start[0]) * k, drag.view[1] - (ev.clientY - drag.start[1]) * k, view[2], view[3]];
      drag.moved = drag.moved || Math.hypot(ev.clientX - drag.start[0], ev.clientY - drag.start[1]) > 3;
      applyView();
    }
  });
  stage.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag; drag = null; stage.classList.remove('oe-panning');
    if (d.kind === 'end') refresh(d.i);
    else if (d.kind === 'add') {
      ghost.setAttribute('visibility', 'hidden');
      if (d.b && len(sub(d.b.p, d.a.p)) > 0.05) {
        conns.push({ a: d.a.p, b: d.b.p, ia: d.a.island, ib: d.b.island, w: params.w, l: params.l });
        sel = conns.length - 1; setAdding(false); refresh(sel);
      }
    } else if (d.kind === 'pan' && !d.moved) { sel = -1; drawConnectors(); updatePanel(); }
  });
  stage.addEventListener('wheel', (ev) => {
    if (!S) return;
    ev.preventDefault();
    const p = toModel(ev), f = Math.exp(ev.deltaY * 0.0015);
    view = [p[0] - (p[0] - view[0]) * f, p[1] - (p[1] - view[1]) * f, view[2] * f, view[3] * f];
    applyView();
  }, { passive: false });
  let lastWidth = 0;
  window.addEventListener('resize', () => { if (S && stage.clientWidth !== lastWidth) { lastWidth = stage.clientWidth; fitView(); } });
  window.addEventListener('keydown', (ev) => {
    if (!S || ev.target.closest('input, textarea, select, [contenteditable]')) return;
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && sel >= 0) { ev.preventDefault(); removeSelected(); }
    if (ev.key === 'Escape' && (sel >= 0 || adding)) { sel = -1; setAdding(false); drawConnectors(); updatePanel(); }
  });

  function setAdding(on) { adding = on; $('add').classList.toggle('oe-on', on); $('add').setAttribute('aria-pressed', on); stage.classList.toggle('oe-adding', on); }
  function removeSelected() { conns.splice(sel, 1); exact.splice(sel, 1); sel = -1; refresh(); }
  const suggestBtn = $('suggest');
  suggestBtn.onclick = () => { if (S && (!conns.length || confirmReplace())) suggest(); };
  function confirmReplace() { return suggestBtn.dataset.armed === '1' || (armSuggest(), false); }
  function armSuggest() {                          // second click within 3 s replaces existing connectors
    suggestBtn.dataset.armed = '1'; suggestBtn.textContent = msg('replaceAll');
    setTimeout(() => { suggestBtn.dataset.armed = ''; suggestBtn.textContent = msg('suggest'); }, 3000);
  }
  $('add').onclick = () => S && setAdding(!adding);
  $('del').onclick = removeSelected;
  for (const k of ['w', 'l']) $(k).oninput = (ev) => {
    const v = +ev.target.value;
    if (sel >= 0) { conns[sel][k] = v; refresh(sel); } else { params[k] = v; updatePanel(); save(); }
  };
  $('apply-all').onclick = () => { if (!S) return; const src = sel >= 0 ? conns[sel] : params; for (const c of conns) { c.w = src.w; c.l = src.l; } params.w = src.w; params.l = src.l; refresh(); };
  $('t').oninput = (ev) => { params.t = +ev.target.value; if (params.h > params.t) params.h = params.t; updatePanel(); save(); };
  $('h').oninput = (ev) => { params.h = Math.min(+ev.target.value, params.t); updatePanel(); save(); };

  // ---------- persistence (per file, this browser only) ----------
  const storeKey = () => 'ifsmb-ornament-editor:' + S.name + ':' + S.segs.length;
  function save() { if (!S) return; try { localStorage.setItem(storeKey(), JSON.stringify({ conns, params })); } catch (e) { /* storage unavailable */ } }
  function restore() {
    try { const d = JSON.parse(localStorage.getItem(storeKey()) || 'null'); if (d && Array.isArray(d.conns)) { conns = d.conns; Object.assign(params, d.params || {}); return true; } } catch (e) { /* ignore */ }
    return false;
  }

  // ---------- 3MF export ----------
  function prism(verts, tris, rings, z0, z1) {
    // rings: outer + holes in model coordinates (y up); outer CCW, holes CW
    // ringArea() > 0 means counter-clockwise in y-up coordinates
    rings = rings.map((r, i) => { const ccw = ringArea(r) > 0; return (i === 0) === ccw ? r : [...r].reverse(); });
    const flat = [], holes = [];
    rings.forEach((r, i) => { if (i) holes.push(flat.length / 2); for (const p of r) flat.push(p[0], p[1]); });
    const tri = earcut(flat, holes, 2);
    let signed = 0;                                 // orient all triangles together (degenerate ones included)
    for (let k = 0; k < tri.length; k += 3) {
      const [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]];
      signed += (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * b + 1] - flat[2 * a + 1]) * (flat[2 * c] - flat[2 * a]);
    }
    const o = verts.length, n = flat.length / 2;
    for (let i = 0; i < n; i++) verts.push([flat[2 * i], flat[2 * i + 1], z0]);
    for (let i = 0; i < n; i++) verts.push([flat[2 * i], flat[2 * i + 1], z1]);
    for (let k = 0; k < tri.length; k += 3) {
      let [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]];
      if (signed < 0) [b, c] = [c, b];               // counter-clockwise seen from +z
      tris.push([o + a, o + c, o + b], [o + n + a, o + n + b, o + n + c]);
    }
    let start = 0;
    for (const r of rings) {
      for (let k = 0; k < r.length; k++) {
        const i = start + k, j = start + (k + 1) % r.length;
        tris.push([o + i, o + j, o + n + j], [o + i, o + n + j, o + n + i]);
      }
      start += r.length;
    }
  }
  function nonManifold(tris) {
    const e = new Map(), key = (u, v) => u + ',' + v;
    for (const [a, b, c] of tris) for (const [u, v] of [[a, b], [b, c], [c, a]]) e.set(key(u, v), (e.get(key(u, v)) || 0) + 1);
    let bad = 0; for (const [k, n] of e) { const [u, v] = k.split(','); if (n !== 1 || e.get(key(v, u)) !== 1) bad++; }
    return bad;
  }
  function meshXml(id, name, polys, z0, z1, pindex, toModelXY) {
    const verts = [], tris = [];
    for (const rings of polys) {
      const rs = rings.map(r => { let q = r.map(toModelXY); if (q.length > 1 && q[0][0] === q.at(-1)[0] && q[0][1] === q.at(-1)[1]) q = q.slice(0, -1); return q; }).filter(r => r.length >= 3);
      if (rs.length) prism(verts, tris, rs, z0, z1);
    }
    const f = (x) => x.toFixed(4);
    const xml = `  <object id="${id}" name="${name}" type="model" pid="1" pindex="${pindex}"><mesh><vertices>` +
      verts.map(v => `<vertex x="${f(v[0])}" y="${f(v[1])}" z="${f(v[2])}"/>`).join('') + '</vertices><triangles>' +
      tris.map(t => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('') + '</triangles></mesh></object>';
    return { xml, bad: nonManifold(tris), n: tris.length };
  }
  async function thumbnail() {
    const [x, y, w, h] = S.vb, size = 512, s = size / Math.max(w, h) * 0.9;
    const svg = `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="${x + w / 2 - size / s / 2} ${y + h / 2 - size / s / 2} ${size / s} ${size / s}">` +
      '<rect x="-1e4" y="-1e4" width="2e4" height="2e4" fill="#fff"/>' +
      `<path fill="#1d3b2f" fill-rule="evenodd" d="${S.islands.map(is => ringsD(is.rings)).join('')}"/>` +
      exact.map(e => `<path fill="#a52345" fill-rule="evenodd" d="${e.poly.map(ringsD).join('')}"/>`).join('') + '</svg>';
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d').drawImage(img, 0, 0);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }
  const xmlEscape = (s) => s.replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[ch]));
  async function export3mf() {
    recompute();
    const pts = S.islands.flatMap(is => is.rings[0]).concat(exact.flatMap(e => e.poly.flatMap(p => p[0])));
    const bb = bboxOf(pts);
    const toM = ([x, y]) => [x - bb[0], bb[3] - y];  // origin bottom-left, y up
    const connPolys = exact.length ? pc.union(...exact.map(e => e.poly)) : [];
    const body = meshXml(1, 'body', S.islands.map(is => is.rings), 0, params.t, 0, toM);
    const conn = meshXml(2, 'connectors', connPolys, 0, params.h, 1, toM);
    const name = S.name.replace(/\.svg$/i, '') + '_connectors';
    const xname = xmlEscape(name);
    const model = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
      ` <metadata name="Title">${xname}</metadata>`, ' <resources>',
      '  <basematerials id="1"><base name="body" displaycolor="#1d3b2f"/><base name="connectors" displaycolor="#a52345"/></basematerials>',
      body.xml, conn.xml,
      `  <object id="3" name="${xname}" type="model"><components><component objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0"/><component objectid="2" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></components></object>`,
      ' </resources>', ' <build><item objectid="3" transform="1 0 0 0 1 0 0 0 1 100 100 0"/></build>', '</model>'].join('\n');
    const settings = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="3">
    <metadata key="name" value="${xname}"/>
    <metadata key="extruder" value="1"/>
    <part id="1" subtype="normal_part"><metadata key="name" value="body"/><metadata key="extruder" value="1"/></part>
    <part id="2" subtype="normal_part"><metadata key="name" value="connectors"/><metadata key="extruder" value="2"/></part>
  </object>
</config>
`;
    // no Metadata/project_settings.config: a partial one crashes Snapmaker Orca 2.4.1 (see CLAUDE.md of falkorichter/2d)
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="png" ContentType="image/png"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/><Relationship Target="/Metadata/thumbnail.png" Id="rel1" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail"/></Relationships>');
    zip.file('3D/3dmodel.model', model);
    zip.file('Metadata/model_settings.config', settings);
    try { zip.file('Metadata/thumbnail.png', await thumbnail()); } catch (e) { /* thumbnail is optional */ }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.3mf';
    root.dispatchEvent(new CustomEvent('ornament-export', { detail: { blob, name: a.download } }));   // hook for tests
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    const bad = body.bad + conn.bad;
    const box = $('export-status'); box.replaceChildren(msg('saved', { name: a.download, t: num(params.t), h: num(params.h) }) + ' ');
    const note = document.createElement('strong');
    note.className = bad ? 'oe-bad' : 'oe-ok';
    note.textContent = bad ? msg('meshWarning', { n: bad }) : msg('watertight');
    box.append(note);
  }
  $('export').onclick = () => S && export3mf().catch(e => { $('export-status').textContent = msg('exportFailed', { error: e.message }); });

  // ---------- loading ----------
  function load(text, name) {
    try {
      S = parseSvg(text); S.name = name;
    } catch (e) { setStatus([[msg('loadFailed', { name, error: e.message }), 'oe-bad']]); return; }
    sel = -1; setAdding(false); buildScene(); lastWidth = stage.clientWidth; fitView();
    if (restore()) refresh(); else suggest();
  }
  $('file').onchange = async (ev) => { const f = ev.target.files[0]; if (f) load(await f.text(), f.name); ev.target.value = ''; };
  $('pick').onclick = () => $('file').click();
  root.addEventListener('dragover', (ev) => { ev.preventDefault(); root.classList.add('oe-dragging'); });
  root.addEventListener('dragleave', (ev) => { if (!root.contains(ev.relatedTarget)) root.classList.remove('oe-dragging'); });
  root.addEventListener('drop', async (ev) => {
    ev.preventDefault(); root.classList.remove('oe-dragging');
    const f = ev.dataTransfer.files[0]; if (f) load(await f.text(), f.name);
  });
  $('demo').onclick = loadDemo;
  async function loadDemo() {
    const url = root.dataset.demo;
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status);
      load(await r.text(), url.split('/').pop());
    } catch (e) {
      setStatus([[msg('pick')]]);
    }
  }
  updatePanel();
  loadDemo();
})();
