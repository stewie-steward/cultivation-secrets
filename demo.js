/* The asset sheet (?demo) and the demo scene (?demo=scene). Both only look: they read and write no save, leaderboard or setting.
   scene(S) builds one composed garden; sheet(env) shows every picture, plant, building, icon, effect and light of the chosen theme. */
(function (root) {
  'use strict';

  // one composed garden in its sixth week (summer, every zone open, a corner still wild), Monday 15:00; the same on every load
  function scene(S) {
    const g = S.newGame({ seed: 12345, difficulty: 'normal', pace: 'quick', name: 'Gardener' }), W = S.W;
    g.tick = 5 * S.WEEK + 15 * 60; g.ev = [];
    for (let i = 0; i < S.N; i++) { g.ground[i] = 1; g.deco[i] = 0; g.at[i] = -1; g.sv[i] = 0; }
    g.pl.length = 0;
    const put = (x, y, id, f, o) => { const d = S.PL[S.PI[id]]; g.pl.push(Object.assign({ t: d.i, x, y, i: g.pl.length, g: Math.ceil(d.gt * (f === undefined ? 1 : f)), wet: d.wet, w: 0, ye: 0, yd: 0 }, o || {})); };
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]]) g.ground[y * W + x] = 0;
    for (let x = 3; x < W; x++) put(x, 0, 'boxwood');
    put(6, 1, 'bluebell'); put(4, 1, 'azalea');
    put(1, 2, 'maple'); put(3, 2, 'cherry'); put(5, 2, 'oak'); put(7, 2, 'birch');
    put(0, 3, 'hydrangea'); put(2, 3, 'rose', 1, { yd: 2 }); put(8, 3, 'forsythia');
    put(0, 4, 'azalea'); put(1, 4, 'lilac'); put(8, 4, 'hydrangea');
    put(0, 5, 'lavender'); put(1, 5, 'lavender'); put(7, 5, 'lotus'); put(8, 6, 'boxwood');
    for (let y = 3; y < S.H; y++) g.ground[y * W + 4] = 2;
    g.sv[4 * W + 6] = 2; g.sv[5 * W + 6] = 1; g.sv[9 * W] = 3;
    put(0, 7, 'sunflower'); put(1, 7, 'sunflower'); put(2, 7, 'marigold'); put(6, 7, 'marigold'); put(7, 7, 'sunflower'); put(8, 7, 'sunflower');
    put(0, 8, 'tulip', .7, { wet: 0 }); put(1, 8, 'daisy'); put(2, 8, 'poppy'); put(6, 8, 'daisy'); put(7, 8, 'tulip'); put(8, 8, 'poppy');
    put(1, 9, 'orchid'); put(2, 9, 'bluerose'); put(6, 9, 'bluebell'); put(7, 9, 'lavender'); put(8, 9, 'rose');
    put(0, 10, 'daisy'); put(2, 10, 'daisy', .15); put(7, 10, 'marigold'); put(8, 10, 'daisy');
    g.deco[9 * W + 3] = 1; g.dog = true; g.coins = 640; g.pours = 24;
    S.reindex(g);
    return g;
  }

  // a board that shows every state the ground and a plant can be in
  function specimen(S, week) {
    const g = scene(S), W = S.W, at = (x, y) => y * W + x;
    g.tick = (week - 1) * S.WEEK + 13 * 60;
    if (week === 1) for (let y = 0; y < 7; y++) for (let x = 0; x < W; x++) { const i = at(x, y); g.ground[i] = 0; g.sv[i] = 0; g.deco[i] = 0; }
    g.pl = g.pl.filter(p => g.ground[at(p.x, p.y)] === 1); g.pl.forEach((p, k) => { p.i = k; }); S.reindex(g);
    for (const [x, d] of [[0, 1], [1, 2], [2, 3], [3, 4]]) { const i = at(x, 9); if (g.at[i] >= 0) g.pl.splice(g.at[i], 1); g.pl.forEach((p, k) => { p.i = k; }); S.reindex(g); g.deco[i] = d; }
    const a = g.pl[g.at[at(6, 8)]], b = g.pl[g.at[at(7, 8)]], c = g.pl[g.at[at(8, 8)]];
    if (a) a.w = 1; if (b) { b.g = 10; b.wet = 0; } if (c) { c.yd = 3; c.pz = week; }
    g.dog = true;
    return g;
  }

  const LIGHTS = [['Day', 6, 13 * 60], ['Dusk', 6, 20 * 60], ['Night', 6, 23 * 60], ['Storm', 6, 13 * 60, 'storm'], ['Frost', 8, 9 * 60, 'frost'], ['Drought', 6, 13 * 60, 'drought'],
    ['Spring', 5, 13 * 60], ['Summer', 6, 13 * 60], ['Autumn', 7, 13 * 60], ['Winter', 8, 13 * 60]];
  function lit(S, l) {
    const g = scene(S); g.tick = (l[1] - 1) * S.WEEK + l[2];
    if (l[3] === 'storm' || l[3] === 'frost') g.ev = [{ k: l[3], at: g.tick, w: l[1] }];
    if (l[3] === 'drought') { g.droughtUntil = g.tick + 600; for (let i = 0; i < S.N; i++) if (g.sv[i] === 1) g.sv[i] = 0; }
    return g;
  }

  // real size = the size on the garden board of this device, in tiles [width, height]
  const SIZE = { weed: [.6, .7], leaves: [.9, .7], jungle: [1.3, 1.3], sprout: [.6, .6], fence: [1.06, .5], sign: [4.2, 2.1], lantern: [1.25, 1.35], stone: [.74, .62], villa: [6, 2.2] };
  const FX = ['drop', 'coin', 'leaf', 'dust', 'pop', 'spark'];

  function sheet(env) {
    const { S, Art, Paint, Painted, themes, setTheme, theme, view, icons } = env;
    let look = theme, playing = true, clock = 0, fxT = 0, drawn = false;
    const host = document.createElement('div'); host.id = 'demo'; document.body.appendChild(host);
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (to) to.appendChild(e); return e; };
    const head = el('div', 'dhead', undefined, host), body = el('div', 'dbody', undefined, host);
    let cells = [];                                                     // { cv, draw(ctx), anim }

    const bar = el('div', 'drow', undefined, head);
    el('b', '', 'Asset sheet', bar);
    const playB = el('button', 'dbtn', 'Pause', bar), close = el('button', 'dbtn', 'Close', bar);
    playB.onclick = () => { playing = !playing; playB.textContent = playing ? 'Pause' : 'Play'; };
    close.onclick = () => { location.href = location.pathname; };
    const row = el('div', 'drow', undefined, head);
    for (const t of themes) { const b = el('button', 'dbtn' + (t.v === look ? ' on' : ''), t.l, row); b.onclick = () => { look = t.v; setTheme(look); for (const o of row.children) o.classList.toggle('on', o === b); build(); }; }

    function canvas(box, w, h, draw, anim, label) {
      const fig = el('figure', '', undefined, box), cv = el('canvas', '', undefined, fig), dpr = view().dpr;
      cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
      if (label) el('figcaption', '', label, fig);
      cells.push({ cv, fig, draw, anim, seen: true });
      return fig;
    }
    function group(title) { el('h2', '', title, body); return el('div', 'dgrid', undefined, body); }

    // the lawn of the game under single things: a piece of a real board with nothing on it
    const lawn = document.createElement('canvas');
    function makeLawn() {
      const V = view(), g = scene(S); g.pl = []; g.dog = false; g.tick = 5 * S.WEEK + 13 * 60;
      for (let i = 0; i < S.N; i++) { g.ground[i] = 1; g.sv[i] = 0; g.deco[i] = 0; g.at[i] = -1; }
      lawn.width = Math.ceil(V.CW * V.dpr); lawn.height = Math.ceil(V.CH * V.dpr);
      Art.fxOff = true; Art.drawScene(lawn.getContext('2d'), g, { time: 0 }); Art.fxOff = false;
    }
    function ground(c, w, h) {
      const V = view();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(lawn, Math.max(0, Math.min((V.MX + V.T) * V.dpr, lawn.width - w * V.dpr)), (V.OY + V.TH * 7 + 3) * V.dpr, w * V.dpr, h * V.dpr, 0, 0, w * V.dpr, h * V.dpr);
      c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    }
    function missing(c, w, h, name) {
      c.setLineDash([4, 3]); c.lineWidth = 2; c.strokeStyle = '#ff6a6a'; c.strokeRect(2, 2, w - 4, h - 4); c.setLineDash([]);
      c.fillStyle = '#ff6a6a'; c.font = '11px system-ui'; c.textAlign = 'center'; c.fillText('missing', w / 2, h / 2 - 4); c.fillText(name, w / 2, h / 2 + 10);
    }

    function board(box, label, g, anim) {
      const V = view();
      canvas(box, V.CW, V.CH, c => { Art.fxOff = true; Art.drawScene(c, g, { time: clock }); Art.fxOff = false; }, anim, label);
    }

    function build() {
      body.textContent = ''; cells = []; drawn = Painted.ready();
      makeLawn();
      const V = view(), T = V.T;
      let box = group('Plants: sprout, growing, grown, wilted');
      for (const d of S.PL) {
        const w = T * (d.k === 't' ? 2.2 : 1.6), h = T * (d.k === 't' ? 2.9 : 2);
        const set = el('div', 'dset', undefined, box); el('h3', '', d.n, set);
        const line = el('div', 'dline', undefined, set);
        for (const [f8, wl] of [[1, false], [4, false], [8, false], [8, true]]) canvas(line, w, h, c => { ground(c, w, h); const s = Art.sprite(d.i, f8, wl, 1); if (s) c.drawImage(s.cv, w / 2 - s.ox, h - T * .25 - s.oy, s.w, s.h); else missing(c, w, h, d.id); });
      }
      box = group('Buildings and the dog');
      for (const k of [1, 2, 3]) canvas(box, T * 2.2, T * 2.3, c => { ground(c, T * 2.2, T * 2.3); Art.struct(c, k, T * 1.1, T * 2.05, T, clock); }, true, S.STRUCT[k].n);
      canvas(box, T * 3, T * 1.5, c => { ground(c, T * 3, T * 1.5); Art.dog(c, T * 1.5, T * 1.25, T * .8, clock); }, true, 'Dog');
      box = group('Icons');
      for (const [name, src] of icons()) {
        const fig = el('figure', '', undefined, box);
        if (src instanceof Node) fig.appendChild(src); else { const im = el('img', '', undefined, fig); im.alt = name; im.width = im.height = 44; im.onerror = () => { im.replaceWith(el('span', 'dmiss', 'missing')); }; im.src = src; }
        el('figcaption', '', name, fig);
      }
      if (look !== 'classic') {
        box = group('Pictures of this theme');
        for (const n of Painted.names) {
          const tex = n.indexOf('t_') === 0, plant = S.PL.some(p => p.id === n), [mw, mh] = tex ? [2, 2] : SIZE[n] || (plant ? [1.4, 1.6] : [1.6, 1.6]);
          const w = Math.min(T * mw, V.CW), h = T * mh;
          canvas(box, Math.max(w, 64), Math.max(h, 44), c => {
            const cw = Math.max(w, 64), ch = Math.max(h, 44), im = Paint.get(Painted.key() + n); ground(c, cw, ch);
            if (!im) { missing(c, cw, ch, n); return; }
            const s = Math.min(w / im.width, h / im.height); c.drawImage(im, (cw - im.width * s) / 2, (ch - im.height * s) / 2, im.width * s, im.height * s);
          }, false, n);
        }
      }
      box = group('Effects');
      canvas(box, V.CW, T * 4, c => {
        ground(c, V.CW, T * 4); Art.drawFx(c);
        c.fillStyle = '#fff'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 3;
        FX.forEach((f, i) => { const x = V.CW * (i + .5) / FX.length; c.strokeText(f, x, T * 3.7); c.fillText(f, x, T * 3.7); });
      }, true, 'tap effects');
      box = group('In the garden: ground, marks, badges, locked zones');
      board(box, 'week 1', specimen(S, 1), true);
      board(box, 'week 6', specimen(S, 6), true);
      box = group('Light, weather and seasons');
      for (const l of LIGHTS) board(box, l[0], lit(S, l), true);
      watch(); paint();
    }

    let io = null;
    function watch() {
      if (!root.IntersectionObserver) return;
      if (io) io.disconnect();
      io = new IntersectionObserver(list => { for (const e of list) { const q = cells.find(c => c.cv === e.target); if (q) q.seen = e.isIntersecting; } }, { root: host, rootMargin: '100px' });
      for (const q of cells) io.observe(q.cv);
    }
    const draw1 = q => { const c = q.cv.getContext('2d'), d = view().dpr; c.setTransform(d, 0, 0, d, 0, 0); q.draw(c); };
    const paint = () => { for (const q of cells) draw1(q); };
    let due = 0;
    // once all pictures of the theme are there, the sheet is built again: icons and sprites then use them
    Paint.onLoad(() => { if (!due) due = setTimeout(() => { due = 0; if (!drawn && look !== 'classic' && Painted.ready()) build(); else { makeLawn(); paint(); } }, 200); });

    let last = 0;
    function frame(ts) {
      root.GameUI.raf(frame);
      const dt = Math.min(.1, (ts - last) / 1000 || 0); last = ts;
      if (!playing) return;
      clock += dt; Art.fxStep(dt); fxT -= dt;
      if (fxT <= 0) { fxT = .8; const V = view(); FX.forEach((f, i) => Art.fx(f, V.CW * (i + .5) / FX.length, V.T * 2.2, '+5')); }
      for (const q of cells) if (q.anim && q.seen) draw1(q);
    }
    build();
    root.GameUI.raf(frame);
  }

  const api = { scene, specimen, lit, sheet, LIGHTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Demo = api;
})(typeof self !== 'undefined' ? self : this);
