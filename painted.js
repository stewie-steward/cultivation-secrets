/* The painted art styles of the garden: Painted (cottage garden, default), Samurai (a garden in Sengoku Japan) and Future samurai.
   One renderer, three looks: each look is a picture set in assets/<look>/ plus the colours and atmosphere in THEMES.
   The ground is painted once into a cached layer (blended textures: lawn, soil beds, paths, wild ground, the frame and the house);
   plants, buildings and overgrowth are pictures without bases, sorted by row, with cast shadows; light, weather and particles
   are drawn on top. Render-only: it reads the game state and never changes it. */
(function (root) {
  const P = root.Paint, TAU = Math.PI * 2;
  const PLANTS = ['poppy', 'marigold', 'daisy', 'tulip', 'bluebell', 'sunflower', 'lavender', 'boxwood', 'rose', 'hydrangea', 'lilac', 'forsythia', 'azalea', 'birch', 'maple', 'cherry', 'oak', 'orchid', 'bluerose', 'lotus'];
  const SPR = [...PLANTS, 'sprout', 'weed', 'jungle', 'leaves', 'pond', 'pavilion', 'greenhouse', 'dog', 'dog_walk1', 'dog_walk2', 'dog_sit', 'villa', 'fence', 'sign', 'lantern', 'stone'];
  const TEX = ['lawn', 'soil', 'path', 'wild', 'frame'];
  const names = [...SPR, ...TEX.map(t => 't_' + t)];
  const STRUCT = [null, 'pond', 'pavilion', 'greenhouse'];
  const BASE = {
    lawnPx: 4.2, soilPx: 2.4, pathPx: 2.6, wildPx: 3, framePx: 2.4,
    sun: 'rgba(255,214,130,.16)', cool: 'rgba(40,46,120,.12)', vignette: 'rgba(12,16,6,.42)', cast: [8, 20, 6], castA: .3,
    stripes: .055, grid: null, stones: false, bedLip: 'rgba(42,24,8,.55)', bedRim: null, bedGlow: null, frame: 'hedge',
    lock: [6, 18, 14], signInk: '#3b2008', signHalo: 'rgba(255,238,200,.95)', signFont: '800 {s}px Georgia,serif', holo: false,
    badge: { rim: '#ffffff', disc: 'rgba(255,255,255,.92)', water: '#2f8ee0', wilt: '#e05a4f', ripe: '#f5b400', ripeIn: '#fff6d0', ink: '#6a4200' },
    clouds: .17, mist: 0, glow: [['#ffe2a0', .2, 0, 0], ['#203070', 0, 1, 1]], motes: null, drone: false, petals: ['#ffd6e6', '#ffffff', '#ffc0d8'], leaves: ['#d9822b', '#b5651d', '#c9a227', '#a0391e'],
    fly: ['#ffd23f', '#ff9ec4', '#ffffff'], firefly: '#ffe9a0', snow: '#ffffff', lamp: null, window: '#ffcf7a', panes: [[.335, .36], [.715, .36], [.335, .56], [.525, .56], [.715, .56], [.335, .77], [.715, .77]], pane: [.05, .08], flank: [['lantern', .075, .9], ['boxwood', .19, 1.1], ['rose', .81, 1.05], ['hydrangea', .925, 1.05]],
    night: '20,30,80', season: ['rgba(255,240,200,0)', 'rgba(255,226,120,.05)', 'rgba(255,150,50,.10)', 'rgba(200,228,255,.16)']
  };
  const THEMES = {
    painted: Object.assign({}, BASE, { dir: 'painted/', weedEdge: 'rgba(244,255,150,.8)' }),
    samurai: Object.assign({}, BASE, {
      dir: 'samurai/', weedEdge: 'rgba(244,255,150,.8)', stripes: 0, stones: true, pathPx: 3, frame: 'wall', sun: 'rgba(255,196,110,.2)', cool: 'rgba(70,30,90,.14)', vignette: 'rgba(22,8,10,.48)', cast: [20, 10, 8],
      lock: [16, 10, 8], signInk: '#2a1408', signHalo: 'rgba(255,240,214,.9)', signFont: '700 {s}px "Shippori Mincho B1","Hiragino Mincho ProN","Yu Mincho",Georgia,serif',
      badge: { rim: '#e8c070', disc: 'rgba(28,10,10,.88)', water: '#5fb2ff', wilt: '#ff5a48', ripe: '#ffc640', ripeIn: '#3a1a08', ink: '#ffe6a0' },
      mist: .07, glow: [['#ffc070', .22, 0, 0]], petals: ['#ffd1dc', '#ffc0cf', '#fbe3e8', '#ff9fb6'], leaves: ['#e0582a', '#c93a1e', '#f0a03a', '#b8281a'], lamp: '#ffb54a', window: '#ffc874', panes: [[.2, .65], [.33, .66], [.5, .67], [.68, .66], [.8, .65]], pane: [.07, .13],
      flank: [['lantern', .07, 1], ['azalea', .185, 1.05], ['boxwood', .815, 1.05], ['lantern', .93, 1]], night: '30,24,70'
    }),
    future: Object.assign({}, BASE, {
      dir: 'future/', weedEdge: '#d6ff6a', plantEdge: 'rgba(200,236,255,.55)', stripes: 0, grid: 'rgba(95,243,255,.07)', sun: 'rgba(110,170,255,.13)', cool: 'rgba(130,20,110,.15)', vignette: 'rgba(2,4,18,.55)', cast: [0, 4, 20], castA: .36,
      bedLip: 'rgba(0,0,0,.6)', bedRim: 'rgba(95,243,255,.30)', frame: 'panel', lock: [2, 8, 22], holo: true, signInk: '#c8fbff', signHalo: 'rgba(0,30,40,.9)', signFont: '700 {s}px ui-monospace,Menlo,monospace',
      badge: { rim: '#5ff3ff', disc: 'rgba(4,20,30,.86)', water: '#5fd0ff', wilt: '#ff4a6a', ripe: '#ffd23f', ripeIn: '#062430', ink: '#fff3b0' },
      clouds: 0, mist: .05, glow: [['#6ab8ff', .16, 0, 0], ['#ff3aa0', .1, 1, 1]], motes: ['#5ff3ff', '#a8fbff', '#7cffd4'], drone: true, petals: ['#ffb8d8', '#ff9ccc', '#f7d6ff'], leaves: ['#ff8a3a', '#ff5a5a', '#ffc23a'],
      fly: ['#5ff3ff', '#ff9ccc', '#a8fbff'], firefly: '#7ff8ff', snow: '#d8fbff', lamp: '#5ff3ff', window: '#ffd59a', panes: [[.3, .47], [.52, .47], [.73, .47], [.3, .79], [.5, .79], [.73, .79]], pane: [.09, .1],
      flank: [['lantern', .07, 1], ['boxwood', .19, 1.05], ['azalea', .81, 1.05], ['lantern', .93, 1]], night: '10,16,60',
      season: ['rgba(120,255,220,.03)', 'rgba(80,200,255,.04)', 'rgba(255,120,80,.07)', 'rgba(170,220,255,.14)']
    })
  };
  let TH = THEMES.painted;
  const loaded = new Set(), scaledC = new Map(), sprC = new Map(), patC = new Map();
  const img = n => P.get(TH.dir + n);
  function use(k) { TH = THEMES[k] || THEMES.painted; if (!loaded.has(TH.dir)) { loaded.add(TH.dir); P.load('assets/', names.map(n => TH.dir + n)); } }
  const load = () => use(Object.keys(THEMES).find(k => THEMES[k] === TH));
  const ready = () => names.every(n => img(n));
  const H = (a, b, c) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  // a picture scaled once to its drawn size (sharper and cheaper than scaling every frame)
  function scaled(name, maxW, maxH, dpr) {
    const im = img(name); if (!im) return null;
    const s = Math.min(maxW / im.width, maxH / im.height), w = Math.max(1, Math.round(im.width * s * dpr)), h = Math.max(1, Math.round(im.height * s * dpr)), key = TH.dir + name + ':' + w + 'x' + h;
    let e = scaledC.get(key);
    if (!e) { if (scaledC.size > 400) scaledC.clear(); const c = cnv(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); e = { cv: c, w: w / dpr, h: h / dpr }; scaledC.set(key, e); }
    return e;
  }
  // the same picture with a thin light edge, for dark plants and weeds on dark ground (made once, costs nothing per frame)
  function edged(e, col, key, dpr) {
    if (!e || !col) return e; const k = 'edge' + col + key; let q = scaledC.get(k); if (q) return q;
    const b = e.cv, p = Math.max(1, Math.round(dpr)), c = cnv(b.width + 2 * p, b.height + 2 * p), x = c.getContext('2d');
    for (let a = 0; a < 8; a++) x.drawImage(b, p + Math.round(Math.cos(a * .7854) * p), p + Math.round(Math.sin(a * .7854) * p));
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; x.drawImage(b, p, p);
    q = { cv: c, w: c.width / dpr, h: c.height / dpr }; scaledC.set(k, q); return q;
  }
  // soft round stamp: solid core, feathered rim (used for masks: beds, paths, wild ground)
  const mkDot = core => { const c = cnv(64, 64), x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(core, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; };
  const dot = mkDot(.62), hard = mkDot(.84);
  const stamp = (c, x, y, rx, ry, d) => c.drawImage(d || dot, x - rx, y - ry, rx * 2, ry * 2);
  // a texture as a repeating pattern, px CSS pixels per repeat, squashed to the board's tilt
  function pat(c, tex, px, V) {
    const k = TH.dir + tex + ':' + Math.round(px * V.dpr);
    let src = patC.get(k);
    if (!src) { const n = Math.round(px * V.dpr), s = cnv(n, n), x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img('t_' + tex), 0, 0, n, n); patC.set(k, src = s); }
    const p = c.createPattern(src, 'repeat');
    if (p.setTransform && root.DOMMatrix) p.setTransform(new DOMMatrix([1 / V.dpr, 0, 0, V.TH / V.T / V.dpr, V.MX, V.OY]));
    return p;
  }
  let maskCv = null;
  // fills a texture through soft stamps (shapes) onto c; lip = a darker copy a little lower first, rim = a glowing halo behind
  function blend(c, V, tex, px, shapes, o) {
    o = o || {};
    if (!maskCv || maskCv.width !== c.canvas.width || maskCv.height !== c.canvas.height) maskCv = cnv(c.canvas.width, c.canvas.height);
    const m = maskCv.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, maskCv.width, maskCv.height); m.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    shapes(m);
    const tint = (col) => { const t = cnv(maskCv.width, maskCv.height), x = t.getContext('2d'); x.drawImage(maskCv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); return t; };
    if (o.rim) { const t = tint(o.rim); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) c.drawImage(t, dx, dy, V.CW, V.CH); }
    if (o.lip) c.drawImage(tint(o.lip), 0, V.T * .05, V.CW, V.CH);
    m.globalCompositeOperation = 'source-in'; m.fillStyle = pat(m, tex, px, V); m.fillRect(0, 0, V.CW, V.CH);
    if (o.shade) { m.fillStyle = o.shade; m.fillRect(0, 0, V.CW, V.CH); }
    m.globalCompositeOperation = 'source-over';
    c.drawImage(maskCv, 0, 0, V.CW, V.CH);
  }

  // ---------- the cached ground ----------
  function ground(c, g, V, S) {
    const { T, TH: th, OY, MX, HH, CW, CH } = V, W = S.W, Hh = S.H, wk = S.week(g), sea = S.season(wk), X = x => MX + x * T, Y = y => OY + y * th;
    const each = f => { for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) f(x, y, y * W + x); };
    // lawn everywhere, mown stripes along the rows
    c.fillStyle = pat(c, 'lawn', T * TH.lawnPx, V); c.fillRect(0, 0, CW, CH);
    if (TH.stripes) for (let y = 0; y < Hh; y++) { c.fillStyle = y & 1 ? 'rgba(0,30,0,' + TH.stripes + ')' : 'rgba(255,255,210,' + TH.stripes * .8 + ')'; c.fillRect(MX, Y(y), T * W, th); }
    if (TH.grid) { c.strokeStyle = TH.grid; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x++) { c.moveTo(X(x), OY); c.lineTo(X(x), Y(Hh)); } for (let y = 0; y <= Hh; y++) { c.moveTo(MX, Y(y)); c.lineTo(X(W), Y(y)); } c.stroke(); }
    // wild ground under the overgrowth
    blend(c, V, 'wild', T * TH.wildPx, m => each((x, y, i) => { if (g.ground[i] === 0) { stamp(m, X(x) + T / 2, Y(y) + th / 2, T * .82, th * .82); } }), { shade: 'rgba(0,0,0,.18)' });
    // paths: one continuous strip, a darker edge under it
    blend(c, V, 'path', T * TH.pathPx, m => each((x, y, i) => { if (g.ground[i] === 2) { m.fillStyle = '#fff'; m.fillRect(X(x) + T * .1, Y(y) - .5, T * .8, th + 1); } }), { lip: 'rgba(30,24,14,.38)' });
    if (TH.stones) each((x, y, i) => { if (g.ground[i] === 2) { const s = scaled('stone', T * .74, th * .62, V.dpr); if (s) c.drawImage(s.cv, X(x) + T * (.5 + (H(x, y, 3) - .5) * .12) - s.w / 2, Y(y) + th * (.5 + (H(x, y, 4) - .5) * .1) - s.h / 2, s.w, s.h); } });
    // soil beds under plants (neighbouring beds merge into one) and under holes and trampled soil
    blend(c, V, 'soil', T * TH.soilPx, m => each((x, y, i) => { if (g.ground[i] === 1 && (g.at[i] >= 0 || g.deco[i] >= 3)) { stamp(m, X(x) + T / 2, Y(y) + th * .64, T * .5, th * .4, hard); stamp(m, X(x) + T * (.42 + H(x, y, 7) * .16), Y(y) + th * .6, T * .4, th * .32, hard); } }),
      { lip: TH.bedLip, rim: TH.bedRim, shade: sea === 3 ? 'rgba(230,240,255,.22)' : null });
    // the season on the lawn
    each((x, y, i) => {
      if (g.ground[i] !== 1 || g.at[i] >= 0) return;
      const px = X(x), py = Y(y);
      if (sea === 0 && H(x, y, 40) < .25) { for (let k = 0; k < 3; k++) { const fx = px + T * (.15 + H(x, y, 41 + k) * .7), fy = py + th * (.2 + H(x, y, 44 + k) * .7); c.fillStyle = TH.petals[k % TH.petals.length]; c.beginPath(); c.arc(fx, fy, T * .028, 0, TAU); c.fill(); } }
      if (sea === 2 && H(x, y, 46) < .4) for (let k = 0; k < 3; k++) { c.save(); c.translate(px + T * (.15 + H(x, y, 47 + k) * .7), py + th * (.2 + H(x, y, 50 + k) * .7)); c.rotate(H(x, y, 53 + k) * 6); c.fillStyle = TH.leaves[k % TH.leaves.length]; c.beginPath(); c.ellipse(0, 0, T * .06, T * .03, 0, 0, TAU); c.fill(); c.restore(); }
      if (sea === 3 && H(x, y, 43) < .5) { c.fillStyle = 'rgba(250,253,255,.75)'; c.beginPath(); c.ellipse(px + T * (.2 + H(x, y, 44) * .6), py + th * (.3 + H(x, y, 45) * .5), T * .2, T * .07, 0, 0, TAU); c.fill(); }
    });
    if (sea === 3) { c.fillStyle = 'rgba(235,245,255,.2)'; c.fillRect(0, 0, CW, CH); }
    // weeds, fallen leaves, holes, trampled soil
    each((x, y, i) => {
      const d = g.deco[i]; if (!d || g.ground[i] === 0) return;
      const cx = X(x) + T / 2, cy = Y(y) + th * .68;
      if (d === 1) { P.shadow(c, cx + T * .05, cy + th * .1, T * .34, th * .14, .45); for (let k = 0; k < 3; k++) { const hh = T * (.55 + H(x, y, k) * .18), s = edged(scaled('weed', T * .6, hh, V.dpr), TH.weedEdge, 'weed' + hh.toFixed(2) + V.dpr, V.dpr); if (s) { c.save(); c.translate(cx + (k - 1) * T * .22, cy + th * (.14 + (k === 1 ? .06 : 0))); if (k === 2) c.scale(-1, 1); c.drawImage(s.cv, -s.w / 2, -s.h, s.w, s.h); c.restore(); } } }
      else if (d === 2) { const s = scaled('leaves', T * .9, th * .7, V.dpr); if (s) c.drawImage(s.cv, cx - s.w / 2, cy - s.h * .6, s.w, s.h); }
      else if (d === 3) { c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(cx, cy - th * .04, T * .14, th * .09, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(90,60,30,.8)'; c.beginPath(); c.ellipse(cx + T * .1, cy + th * .06, T * .12, th * .05, 0, 0, TAU); c.fill(); }
      else if (d === 4) { for (const [dx, dy, r] of [[-.18, .06, .3], [.14, -.12, -.3], [-.05, -.3, .2]]) { c.fillStyle = 'rgba(40,26,12,.7)'; c.beginPath(); c.ellipse(cx + dx * T, cy + dy * th, T * .1, T * .055, r, 0, TAU); c.fill(); } c.fillStyle = '#ff8a80'; c.font = '800 ' + Math.floor(T * .4) + 'px system-ui'; c.textAlign = 'center'; c.fillText('!', cx + T * .26, cy - th * .25); }
    });
    // shadows of the overgrowth (the clumps themselves are drawn row by row with the plants)
    each((x, y, i) => { if (g.ground[i] === 0) P.shadow(c, X(x) + T * .62, Y(y) + th * .78, T * .55, th * .3, .5); });
    // light: warm from the upper left, cooler to the lower right (baked, costs nothing per frame)
    const gr = c.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, TH.sun); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, TH.cool); c.fillStyle = gr; c.fillRect(0, 0, CW, CH);
    for (const [col, a, fx, fy] of TH.glow) if (a) P.light(c, col, CW * fx, CH * fy * .8, CW * .75, CH * .45, a);
    frame(c, V, S);
    house(c, V, S, g);
  }
  // the garden's frame: hedge (Painted), plaster wall with a tiled coping and hedges (Samurai), armoured panels with a light strip (Future)
  function frame(c, V, S) {
    const { T, TH: th, OY, MX, HH, CW, CH } = V, top = OY + S.H * th, fp = pat(c, 'frame', T * TH.framePx, V);
    const box = (x, y, w, h) => { c.fillStyle = fp; c.fillRect(x, y, w, h); };
    box(0, 0, MX, top); box(CW - MX, 0, MX, top); box(0, 0, CW, OY);
    if (TH.frame === 'wall') {   // white plaster wall along the top, a dark tiled coping on it
      const wy = OY * .38; c.fillStyle = '#e7dfca'; c.fillRect(0, wy, CW, OY - wy); c.fillStyle = 'rgba(120,96,60,.18)'; for (let k = 0; k < CW; k += T * .9) c.fillRect(k, wy, 1.5, OY - wy);
      const cg = c.createLinearGradient(0, 0, 0, wy + 2); cg.addColorStop(0, '#5a5c63'); cg.addColorStop(1, '#2c2d33'); c.fillStyle = cg; c.fillRect(0, 0, CW, wy + 2);
      c.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < CW; k += T * .24) c.fillRect(k, 0, 1.2, wy);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, wy + 2, CW, 2);
    } else if (TH.frame === 'panel') {
      c.fillStyle = 'rgba(0,6,16,.35)'; c.fillRect(0, 0, CW, OY); c.fillRect(0, 0, MX, top); c.fillRect(CW - MX, 0, MX, top);
    } else {   // hedge: lit top, shaded front face
      const hg = c.createLinearGradient(0, 0, 0, OY); hg.addColorStop(0, 'rgba(255,255,200,.12)'); hg.addColorStop(1, 'rgba(0,20,0,.42)'); c.fillStyle = hg; c.fillRect(0, 0, CW, OY);
      c.fillStyle = 'rgba(0,25,0,.28)'; c.fillRect(0, OY, MX, top - OY); c.fillRect(CW - MX, OY, MX, top - OY);
    }
    // the garden sinks a little into its frame: soft shade along the inner edges
    const sh = (x0, y0, x1, y1, w, h) => { const gg = c.createLinearGradient(x0, y0, x1, y1); gg.addColorStop(0, 'rgba(0,0,0,.32)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, h); };
    sh(0, OY, 0, OY + T * .45, CW, T * .45); sh(MX, 0, MX + T * .3, 0, T * .3, top); sh(CW - MX, 0, CW - MX - T * .3, 0, T * .3, top);
    if (TH.frame === 'panel') { P.light(c, '#5ff3ff', CW / 2, OY, CW * .55, 3, .5); c.fillStyle = 'rgba(95,243,255,.75)'; c.fillRect(MX, OY - 1.5, CW - 2 * MX, 1.5); c.fillRect(MX - 1.5, OY, 1.5, top - OY); c.fillRect(CW - MX, OY, 1.5, top - OY); }
  }
  // the house at the bottom with plants and lanterns on both sides
  function house(c, V, S) {
    const { T, TH: th, CW, CH } = V, top = V.OY + S.H * th, hh = CH - top;
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, top, CW, 2);
    const gg = c.createLinearGradient(0, top, 0, top + hh * .35); gg.addColorStop(0, 'rgba(0,0,0,.18)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gg; c.fillRect(0, top, CW, hh * .35);
    for (const [n, f, k] of TH.flank) {
      const s = scaled(n, T * 1.25 * k, Math.min(hh * .92, T * 1.35) * k, V.dpr); if (!s) continue;
      P.shadow(c, CW * f + s.w * .18, CH - 3, s.w * .42, T * .12, .55); c.drawImage(s.cv, CW * f - s.w / 2, CH - 2 - s.h, s.w, s.h);
    }
    const v = scaled('villa', CW * .62, hh * 1.04, V.dpr);
    if (v) { P.shadow(c, CW / 2 + v.w * .06, CH - 2, v.w * .52, T * .16, .6); c.drawImage(v.cv, CW / 2 - v.w / 2, CH + 1 - v.h, v.w, v.h); houseBox = [CW / 2 - v.w / 2, CH + 1 - v.h, v.w, v.h]; }
  }
  let houseBox = [0, 0, 0, 0];

  // ---------- sprites ----------
  // one plant at one growth step: picture, contact shadow and its cast shadow (a squashed, sheared silhouette, drawn softly)
  function sprite(d, f8, wl, v, V) {
    const { T, dpr } = V, key = TH.dir + d.i + '|' + f8 + '|' + (wl ? 1 : 0) + '|' + v + '|' + T + '|' + dpr;
    let s = sprC.get(key); if (s) return s;
    if (sprC.size > 220) sprC.clear();
    const f = f8 / 8, tree = d.k === 't', bush = d.k === 'b', young = f < .3;
    const mw = T * (tree ? 1.95 : bush ? (d.id === 'boxwood' ? 1.1 : 1.38) : d.id === 'lotus' ? 1.2 : 1.12), mh = T * (tree ? 2.55 : bush ? (d.id === 'boxwood' ? 1.05 : 1.4) : d.h === 2 ? 1.75 : 1.22);
    const k = young ? 1 : .5 + .5 * f, size = 1 - (v & 2 ? .07 : 0), name = young ? 'sprout' : PLANTS[d.i];
    const pic0 = young ? scaled(name, T * .55 * (.7 + f), T * .5 * (.7 + f), dpr) : scaled(name, mw * k * size, mh * k * size * (wl ? .88 : 1), dpr);
    if (!pic0) return null;
    const pic = edged(pic0, TH.plantEdge, key, dpr);
    const pad = 4, w = pic.w + pad * 2, h = pic.h + pad, cv = cnv(w * dpr, h * dpr), c = cv.getContext('2d'); c.scale(dpr, dpr);
    const ox = w / 2, oy = h - T * .06;
    P.shadow(c, ox + T * .03, oy, pic.w * .34, T * .1, .55);
    c.save(); c.translate(ox, oy + T * .06); if (v & 1) c.scale(-1, 1); if (wl) c.rotate(v & 1 ? .1 : -.1);
    c.drawImage(pic.cv, -pic.w / 2, -pic.h, pic.w, pic.h); c.restore();
    if (wl) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,118,56,.6)'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    s = { cv, ox, oy, w, h, top: pic.h, cast: castOf(cv, ox, oy, w, h, dpr) };
    sprC.set(key, s); return s;
  }
  const K1 = .62, K2 = .34;   // shadow direction: light from the upper left, shadows fall to the lower right
  function castOf(src, ox, oy, w, h, dpr) {
    const q = .34, sw = (w + h * K1) * q, sh = (h * K2 + 4) * q, c = cnv(sw, sh), x = c.getContext('2d');
    x.setTransform(q / dpr, 0, -K1 * q / dpr, -K2 * q / dpr, ox * q, 1.5 * q); x.drawImage(src, -ox * dpr, -oy * dpr);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(' + TH.cast.join(',') + ')'; x.fillRect(0, 0, c.width, c.height);
    return { cv: c, ox, oy: 1.5, w: w + h * K1, h: h * K2 + 4 };
  }
  const STR = { 1: [1.75, 1.25, .16], 2: [1.5, 1.8, .06], 3: [1.5, 1.62, .06] };   // structure: max width, max height (tiles), foot lift
  function structSprite(k, V) {
    const key = TH.dir + 's' + k + '|' + V.T + '|' + V.dpr; let s = sprC.get(key); if (s) return s;
    const [a, b] = STR[k], pic = scaled(STRUCT[k], V.T * a, V.T * b, V.dpr); if (!pic) return null;
    const w = pic.w + 8, h = pic.h + 4, cv = cnv(w * V.dpr, h * V.dpr), c = cv.getContext('2d'); c.scale(V.dpr, V.dpr);
    const ox = w / 2, oy = h - 2; P.shadow(c, ox + V.T * .08, oy - V.T * .04, pic.w * .44, V.T * .14, .55);
    c.drawImage(pic.cv, ox - pic.w / 2, oy - pic.h + V.T * STR[k][2], pic.w, pic.h);
    s = { cv, ox, oy, w, h, top: pic.h, cast: k === 1 ? null : castOf(cv, ox, oy, w, h, V.dpr) }; sprC.set(key, s); return s;
  }
  function struct(c, k, cx, fy, T) { const s = structSprite(k, Object.assign({}, Vref, { T })); if (s) c.drawImage(s.cv, cx - s.ox, fy - s.oy, s.w, s.h); }
  // the dog strolls through the front garden, sits down for a while and strolls back. pose pictures: foot line at the bottom, 1.25 x the height of the standing dog
  function dog(c, x0, x1, y, s, time) {
    const WALK = 13, SIT = 6, t = time % (2 * (WALK + SIT)), back = t >= WALK + SIT, q = back ? t - WALK - SIT : t, u = Math.min(1, q / WALK), dir = back ? -1 : 1, sits = q > WALK, x = back ? x1 + (x0 - x1) * u : x0 + (x1 - x0) * u;
    const p = scaled('dog', s * 1.15, s * .9, Vref.dpr); if (!p) return;
    const step = Math.floor(u * (x1 - x0) / (s * .3)) % 2, pose = scaled(sits ? 'dog_sit' : step ? 'dog_walk2' : 'dog_walk1', s * 4, p.h * 1.25, Vref.dpr), d = pose || p;
    P.shadow(c, x + s * .1, y - s * .04, s * .42, s * .13, .6);
    c.save(); c.translate(x, y - (!sits && step ? s * .02 : 0)); if (dir < 0) c.scale(-1, 1); c.drawImage(d.cv, -d.w / 2, -d.h, d.w, d.h); c.restore();
  }
  let Vref = { dpr: 1, T: 36 };
  const icon = (kind, i) => { const n = kind === 'plant' ? PLANTS[i] : i === 'path' ? (TH.stones ? 'stone' : 't_path') : i === 'dog' ? 'dog' : STRUCT[i]; return n ? 'assets/' + TH.dir + n + '.webp' : null; };

  // ---------- the scene, every frame ----------
  let cloudCv = null, overlay = null, okey = '', boxes = [];
  function clouds() {
    if (cloudCv) return cloudCv;
    const n = 256, c = cnv(n, n), x = c.getContext('2d');
    for (let k = 0; k < 9; k++) { const cx = H(k, 1, 77) * n, cy = H(k, 2, 77) * n, r = n * (.12 + H(k, 3, 77) * .16); for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) P.blob(x, '#000000', cx + dx, cy + dy, r * 1.6, r); }
    return (cloudCv = c);
  }
  function lightOverlay(V, tn, sea, wx, drought) {
    const key = [V.CW, V.CH, V.dpr, TH.dir, tn.a.toFixed(2), tn.col, sea, wx.storm, wx.frost, drought].join('|');
    if (key === okey && overlay) return overlay;
    okey = key; if (!overlay) overlay = document.createElement('canvas');
    overlay.width = Math.ceil(V.CW * V.dpr); overlay.height = Math.ceil(V.CH * V.dpr);
    const c = overlay.getContext('2d'), CW = V.CW, CH = V.CH; c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    c.fillStyle = TH.season[sea]; c.fillRect(0, 0, CW, CH);
    if (tn.a > 0) { c.fillStyle = 'rgba(' + (tn.col === '20,30,80' ? TH.night : tn.col) + ',' + (tn.a * 1.6).toFixed(3) + ')'; c.fillRect(0, 0, CW, CH); }
    if (drought) { c.fillStyle = 'rgba(255,200,60,.12)'; c.fillRect(0, 0, CW, CH); }
    if (wx.storm) { c.fillStyle = 'rgba(30,40,70,.3)'; c.fillRect(0, 0, CW, CH); }
    if (wx.frost) { const gr = c.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * .3, CW / 2, CH / 2, Math.max(CW, CH) * .75); gr.addColorStop(0, 'rgba(220,240,255,0)'); gr.addColorStop(1, 'rgba(220,240,255,.45)'); c.fillStyle = gr; c.fillRect(0, 0, CW, CH); }
    const vg = c.createRadialGradient(CW / 2, CH * .45, Math.min(CW, CH) * .42, CW / 2, CH * .45, Math.max(CW, CH) * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, TH.vignette); c.fillStyle = vg; c.fillRect(0, 0, CW, CH);
    return overlay;
  }
  function badge(c, kind, bx, by, r, n, time) {
    const B = TH.badge;
    if (kind === 'wilt') { circle(c, bx, by, r * 1.3, B.rim); circle(c, bx, by, r * 1.05, B.wilt); c.fillStyle = '#fff'; c.font = '800 ' + Math.floor(r * 2) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', bx, by + .5); c.textBaseline = 'alphabetic'; }
    else if (kind === 'water') { circle(c, bx, by, r * 1.35, B.rim); circle(c, bx, by, r * 1.15, B.disc); c.fillStyle = B.water; c.beginPath(); c.moveTo(bx, by - r * 1.0); c.quadraticCurveTo(bx + r * .9, by + r * .1, bx, by + r * .8); c.quadraticCurveTo(bx - r * .9, by + r * .1, bx, by - r * 1.0); c.fill(); }
    else { const k = 1 + .08 * Math.sin(time * 4 + bx); circle(c, bx, by, r * 1.35 * k, B.rim); circle(c, bx, by, r * 1.12 * k, B.ripe); circle(c, bx, by, r * .82 * k, B.ripeIn); c.fillStyle = B.ink; c.font = '800 ' + Math.floor(r * 1.6) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, bx, by + .5); c.textBaseline = 'alphabetic'; }
    if (TH.holo) P.light(c, kind === 'wilt' ? '#ff3a5a' : kind === 'water' ? '#3ab0ff' : '#ffd23f', bx, by, r * 2.6, r * 2.6, .35);
  }
  function circle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(.5, r), 0, TAU); c.fill(); }
  function fence(c, V, S, g, row) {
    const { T, MX } = V, W = S.W, y1 = V.OY + (row + 1) * V.TH, s = scaled('fence', T * 1.06, V.TH * .5, V.dpr); if (!s) return;
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(MX, y1 - 1, T * W, 3);
    for (let x = 0; x < W; x++) {
      const gate = g.ground[row * W + x] === 2 || g.ground[(row + 1) * W + x] === 2; if (gate) continue;   // a gap where a path goes through
      c.drawImage(s.cv, MX + x * T + T / 2 - s.w / 2, y1 + 1 - s.h, s.w, s.h);
    }
    if (TH.holo) { c.fillStyle = 'rgba(95,243,255,.5)'; c.fillRect(MX, y1 - s.h * .55, T * W, 1); }
  }
  function lockShade(c, V, S, zw) {
    const { T, MX } = V, top = zw === 3 ? V.OY : V.OY + 4 * V.TH, y1 = V.OY + (zw === 3 ? 4 : 7) * V.TH, L = TH.lock;
    const gr = c.createLinearGradient(0, top, 0, y1); gr.addColorStop(0, 'rgba(' + L + ',.6)'); gr.addColorStop(1, 'rgba(' + L + ',.34)'); c.fillStyle = gr; c.fillRect(MX, top, T * S.W, y1 - top);
    const cx = MX + T * S.W / 2, cy = top + (y1 - top) / 2, txt = 'Opens in week ' + zw;
    if (TH.holo) {   // a hologram panel
      const w = T * 3.8, h = T * .7; P.light(c, '#5ff3ff', cx, cy, w * .7, h * 1.4, .25);
      c.fillStyle = 'rgba(4,30,40,.72)'; c.strokeStyle = 'rgba(95,243,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.rect(cx - w / 2, cy - h / 2, w, h); c.fill(); c.stroke();
      const s = scaled('sign', T * 1.2, T * 1.1, V.dpr); if (s) { c.globalAlpha = .9; c.drawImage(s.cv, cx - s.w / 2, cy + h / 2, s.w, s.h); c.globalAlpha = 1; }
    } else { const s = scaled('sign', T * 4.2, T * 2.1, V.dpr); if (s) { P.shadow(c, cx + T * .2, cy + T * 1.0, s.w * .4, T * .16, .5); c.drawImage(s.cv, cx - s.w / 2, cy + T * 1.05 - s.h, s.w, s.h); } }
    c.font = TH.signFont.replace('{s}', Math.floor(T * .33)); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = TH.signHalo; c.fillStyle = TH.signInk;
    const ty = TH.holo ? cy : cy - T * .14; c.strokeText(txt, cx, ty); c.fillText(txt, cx, ty); c.textBaseline = 'alphabetic';
  }
  function jungleRow(c, g, V, S, y, time) {
    const { T, TH: th, MX, OY } = V, W = S.W;
    for (let x = 0; x < W; x++) {
      if (g.ground[y * W + x] !== 0) continue;
      for (let k = 0; k < 2; k++) {
        const s = scaled('jungle', T * (1.1 + H(x, y, k + 18) * .35), T * (1.05 + H(x, y, k + 21) * .3), V.dpr); if (!s) continue;
        const px = MX + x * T + T * (.22 + H(x, y, k) * .56), py = OY + y * th + th * (.62 + k * .34 + H(x, y, k + 9) * .1), sw = Math.sin(time * 1.3 + x + y * .7 + k) * .015;
        c.save(); c.translate(px, py); c.transform(1, 0, sw, 1, 0, 0); if (H(x, y, k + 5) < .5) c.scale(-1, 1); c.drawImage(s.cv, -s.w / 2, -s.h, s.w, s.h); c.restore();
      }
    }
  }

  function scene(c, g, o, A) {
    const V = A.V, S = A.S, T = V.T, th = V.TH, OY = V.OY, MX = V.MX, W = S.W, Hh = S.H, CW = V.CW, CH = V.CH, time = o.time || 0, wk = S.week(g), sea = S.season(wk), wx = A.weatherAt(g);
    Vref = V;
    c.drawImage(A.gcv, 0, 0, CW, CH);
    // drifting cloud shadows over the ground
    if (TH.clouds && !wx.storm) { const p = c.createPattern(clouds(), 'repeat'), sc = T * 9 / 256; if (p.setTransform && root.DOMMatrix) { p.setTransform(new DOMMatrix([sc, 0, 0, sc * .8, (time * T * .35) % (256 * sc), (time * T * .12) % (256 * sc * .8)])); c.globalAlpha = TH.clouds; c.fillStyle = p; c.fillRect(0, 0, CW, OY + Hh * th); c.globalAlpha = 1; } }
    // what the player looks at: badges, the selected tile, the dragged and hovered tiles (sprites in front of them turn see-through)
    const focus = new Set(), items = [];
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, p = S.plantAt(g, i); if (!p) continue;
      const d = S.PL[p.t], f8 = Math.min(8, Math.floor(8 * Math.min(1, p.g / d.gt))), wl = !!p.w, s = sprite(d, f8, wl, (x * 3 + y * 5 + p.t) & 3, V); if (!s) continue;
      const b = wl ? 'wilt' : p.g < d.gt && p.wet <= d.wet / 2 ? 'water' : p.yd > 0 ? 'ripe' : null;
      items.push({ i, x, y, d, s, wl, b, p }); if (b) focus.add(i);
    }
    for (const k of [o.sel, o.moveFrom, o.drag && o.drag.to, o.ghost && o.ghost.i]) if (k != null && k >= 0) focus.add(k);
    const covers = (x, y, rows) => { for (let r = 1; r <= rows; r++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y - r; if (xx >= 0 && xx < W && yy >= 0 && focus.has(yy * W + xx)) return true; } return false; };
    // selection rings lie on the ground
    const ring = (i, col, pulse) => { const x = i % W, y = Math.floor(i / W), px = MX + x * T, py = OY + y * th, a = pulse ? .6 + .35 * Math.sin(time * 5) : .95; c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.ellipse(px + T / 2, py + th * .62, T * .46, th * .4, 0, 0, TAU); c.stroke(); c.globalAlpha = a * .18; c.fillStyle = col; c.fill(); c.restore(); };
    if (o.sel != null && o.sel >= 0) ring(o.sel, TH.holo ? '#5ff3ff' : '#ffffff', true);
    if (o.moveFrom != null) ring(o.moveFrom, '#fbbf24', true);
    if (o.drag && o.drag.to >= 0) ring(o.drag.to, o.drag.ok ? '#7dffcf' : '#ff6a6a', false);
    // cast shadows first, so they fall on the ground and never darken another plant
    const swayOf = (it) => { const d = it.d; return (it.wl ? .02 : d.k === 't' ? .012 : d.k === 'b' ? .008 : .03) * Math.sin(time * (d.k === 't' ? 1.1 : 1.7) + it.x * .8 + it.y * .5 + (wx.storm ? time * 3 : 0)) * (wx.storm ? 2.6 : 1); };
    const tn = A.tintFor(g); c.globalAlpha = TH.castA * (1 - Math.min(.6, tn.a * 3));
    for (const it of items) { if (o.drag && o.drag.active && o.drag.from === it.i) continue; const fx = MX + it.x * T + T / 2, fy = OY + it.y * th + th * .9, sh = it.s.cast; c.drawImage(sh.cv, fx - sh.ox, fy - sh.oy, sh.w, sh.h); }
    for (let i = 0; i < W * Hh; i++) if (g.sv[i] > 1) { const s = structSprite(g.sv[i], V); if (s && s.cast) c.drawImage(s.cast.cv, MX + (i % W) * T + T / 2 - s.cast.ox, OY + Math.floor(i / W) * th + th * .96 - s.cast.oy, s.cast.w, s.cast.h); }
    c.globalAlpha = 1;
    // row by row: overgrowth, buildings, plants; the fences between the zones stand at their row line
    boxes = []; let n = 0;
    for (let y = 0; y < Hh; y++) {
      jungleRow(c, g, V, S, y, time);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, sv = g.sv[i];
        if (sv) {
          const s = structSprite(sv, V), fx = MX + x * T + T / 2, fy = OY + y * th + th * .96;
          if (s) { const see = sv > 1 && covers(x, y, 1); c.globalAlpha = see ? .5 : 1; c.drawImage(s.cv, fx - s.ox, fy - s.oy, s.w, s.h); c.globalAlpha = 1; boxes.push([i, fx - s.w * .4, fy - s.top, fx + s.w * .4, fy]); }
          if (sv === 1) pondShine(c, fx, fy - T * .36, T, time);
        }
        while (n < items.length && items[n].i === i) {
          const it = items[n++], s = it.s, fx = MX + x * T + T / 2, fy = OY + y * th + th * .9, carried = o.drag && o.drag.active && o.drag.from === i;
          const tall = it.d.k === 't' ? 2 : it.d.k === 'b' || it.d.h === 2 ? 1 : 0, see = tall && covers(x, y, tall);
          c.save(); c.translate(fx, fy); c.globalAlpha = carried ? .3 : see ? .48 : 1; c.transform(1, 0, swayOf(it), 1, 0, 0); c.drawImage(s.cv, -s.ox, -s.oy, s.w, s.h); c.restore();
          if (it.d.k === 't') boxes.push([i, fx - s.w * .4, fy - s.top, fx + s.w * .4, fy - s.top * .35]);
          it.bx = fx + Math.min(T * .3, s.w * .3); it.by = fy - Math.max(T * .5, s.top * (it.d.k === 't' ? .62 : .82));
        }
      }
      if (y === 3 || y === 6) { const zw = y === 3 ? 3 : 2; if (wk < zw) lockShade(c, V, S, zw); fence(c, V, S, g, y); }
    }
    // ghost of the picked plant or building under the mouse
    if (o.ghost && o.ghost.i >= 0) {
      const gi = o.ghost.i, fx = MX + (gi % W) * T + T / 2, fy = OY + Math.floor(gi / W) * th;
      c.globalAlpha = .55; if (o.ghost.plant != null) { const s = sprite(S.PL[o.ghost.plant], 8, false, 1, V); if (s) c.drawImage(s.cv, fx - s.ox, fy + th * .9 - s.oy, s.w, s.h); } else if (o.ghost.struct) { const s = structSprite(o.ghost.struct, V); if (s) c.drawImage(s.cv, fx - s.ox, fy + th * .96 - s.oy, s.w, s.h); } c.globalAlpha = 1;
    }
    // badges on top of everything in the garden
    for (const it of items) if (it.p.pz === wk && !(o.drag && o.drag.active && o.drag.from === it.i)) root.Art.rosette(c, MX + it.x * T + T * .2, OY + it.y * th + th * .62, T * .15);
    for (const it of items) if (it.b && !(o.drag && o.drag.active && o.drag.from === it.i)) badge(c, it.b, it.bx, it.by, T * .1, it.p.yd, time);
    // a plant carried by the finger
    if (o.drag && o.drag.active) { const p = g.pl[g.at[o.drag.from]]; if (p) { const d = S.PL[p.t], s = sprite(d, Math.min(8, Math.floor(8 * Math.min(1, p.g / d.gt))), !!p.w, 1, V); if (s) { c.globalAlpha = .92; c.drawImage(s.cv, o.drag.x - s.ox, o.drag.y - s.oy * .9, s.w, s.h); c.globalAlpha = 1; } } }
    if (g.dog) dog(c, CW * .1, CW * .66, CH - T * .1, T * .78, time);
    ambient(c, g, V, S, time, sea, wx);
    const drought = g.droughtUntil > g.tick && !S.hasStruct(g, 1);
    c.drawImage(lightOverlay(V, tn, sea, wx, drought), 0, 0, CW, CH);
    glows(c, g, V, S, time, sea, tn);
    A.drawFx(c);
  }
  function pondShine(c, x, y, T, time) {
    for (let k = 0; k < 3; k++) { const ph = (time * .22 + k / 3) % 1, gx = x + Math.sin(time * .7 + k * 2.1) * T * .26, gy = y + Math.cos(time * .5 + k * 1.7) * T * .1; P.light(c, TH.holo ? '#5ff3ff' : '#fff6d8', gx, gy, T * .1, T * .04, .45 * Math.sin(ph * Math.PI)); }
    const ph = (time * .45) % 1; c.strokeStyle = 'rgba(255,255,255,' + (.4 * (1 - ph)).toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(x + T * .12, y + T * .02, T * (.06 + ph * .26), T * (.03 + ph * .1), 0, 0, TAU); c.stroke();
  }
  // weather and seasons: petals, butterflies, leaves, snow, mist, motes, a drone; rain in a storm
  function ambient(c, g, V, S, time, sea, wx) {
    const { T, CW, CH } = V, hr = root.Art.hour(g), night = hr < 6 || hr > 20;
    if (TH.mist) for (let k = 0; k < 4; k++) { const x = ((H(k, 1, 31) + time * (.006 + H(k, 2, 31) * .006)) % 1.4 - .2) * CW, y = CH * (.18 + H(k, 3, 31) * .6); c.globalAlpha = TH.mist; P.blob(c, TH.holo ? '#9fdcff' : '#ffffff', x, y, CW * .32, T * 1.1); }
    c.globalAlpha = 1;
    if (wx.storm) { c.strokeStyle = 'rgba(190,210,235,.5)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 46; k++) { const u = (H(k, 1, 7) + time * (1.1 + H(k, 2, 7) * .5)) % 1, x = H(k, 3, 7) * CW - u * 20, y = u * CH; c.moveTo(x, y); c.lineTo(x - 4, y + 12); } c.stroke(); }
    const N = sea === 3 ? 28 : 14;
    for (let k = 0; k < N; k++) {
      const sp = .04 + H(k, 1, 8) * .05, u = (H(k, 2, 8) + time * sp) % 1, ph = H(k, 3, 8) * TAU;
      if (sea === 3) { const x = (H(k, 4, 8) * CW + Math.sin(time * .8 + ph) * T * .3) % CW; circle(c, x, u * CH, Math.max(1, T * .025 * (1 + H(k, 5, 8))), TH.snow); }
      else if (sea === 2 || sea === 0) {
        const x = (H(k, 4, 8) * CW + u * T * 2 + Math.sin(time * 1.1 + ph) * T * .35) % CW, y = u * CH, col = (sea === 2 ? TH.leaves : TH.petals)[k % (sea === 2 ? TH.leaves : TH.petals).length];
        c.save(); c.translate(x, y); c.rotate(time * (.6 + H(k, 6, 8)) + ph); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, T * (sea === 2 ? .07 : .045), T * (sea === 2 ? .035 : .028), 0, 0, TAU); c.fill(); c.restore();
      }
    }
    if (sea === 1 && !night) for (let k = 0; k < 3; k++) {   // butterflies
      const t = time * .35 + k * 3.1, x = CW * (.5 + .4 * Math.sin(t * 1.3 + k)), y = V.OY + V.TH * S.H * (.4 + .35 * Math.sin(t * .9 + k * 2)), fl = Math.abs(Math.sin(time * 12 + k)), col = TH.fly[k % TH.fly.length];
      c.save(); c.translate(x, y); c.fillStyle = col; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * (T * .05 * fl + 1), 0, T * .07 * (.3 + fl), T * .06, sd * .4, 0, TAU); c.fill(); } c.fillStyle = '#222'; c.fillRect(-.7, -T * .05, 1.4, T * .1); c.restore();
      if (TH.holo) P.light(c, col, x, y, T * .2, T * .2, .4);
    }
    if (TH.drone) {   // a garden drone crosses now and then, its light sweeps the lawn
      const u = (time / 26) % 1; if (u < .45) { const a = u / .45, x = -T + a * (CW + 2 * T), y = V.OY + V.TH * S.H * (.25 + .2 * Math.sin(a * 3)); P.light(c, '#5ff3ff', x + T * .2, y + T * 1.1, T * .7, T * .3, .18); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + T * .25, y + T * 1.05, T * .18, T * .06, 0, 0, TAU); c.fill(); c.fillStyle = '#dfe8ee'; c.beginPath(); c.ellipse(x, y, T * .16, T * .07, 0, 0, TAU); c.fill(); c.fillStyle = '#2a3440'; c.fillRect(x - T * .26, y - T * .05, T * .52, T * .03); circle(c, x, y + T * .02, T * .035, Math.sin(time * 9) > 0 ? '#5ff3ff' : '#1a8fa0'); }
    }
  }
  // lights that shine through the dusk: lanterns, windows, fireflies, motes (drawn after the darkening)
  function glows(c, g, V, S, time, sea, tn) {
    const { T, CW, CH } = V, dark = Math.min(1, tn.a / .2), hr = root.Art.hour(g);
    const lit = TH.lamp ? (TH.holo ? .45 + .55 * dark : dark) : 0;
    if (lit > .02) for (const [n, f, k] of TH.flank) if (n === 'lantern') { const fl = .85 + .15 * Math.sin(time * 6 + f * 40); P.light(c, TH.lamp, CW * f, CH - T * .62 * k, T * .55, T * .45, .55 * lit * fl); }
    if (dark > .05) { const [x0, y0, w, h] = houseBox; for (const [px, py] of TH.panes) P.light(c, TH.window, x0 + w * px, y0 + h * py, w * TH.pane[0], h * TH.pane[1], .5 * dark); }
    if ((sea === 1 && dark > .1) || TH.motes) {
      const cols = TH.motes || [TH.firefly], N = TH.motes ? 16 : 12, a0 = TH.motes ? .35 + .4 * dark : dark;
      for (let k = 0; k < N; k++) { const x = H(k, 4, 9) * CW + Math.sin(time * .5 + k) * T * .6, y = V.OY + (CH - V.OY - V.HH * .5) * ((H(k, 5, 9) + time * .006 * (1 + H(k, 6, 9))) % 1), a = a0 * (.45 + .55 * Math.sin(time * 2 + k * 1.7)); if (a > .03) P.light(c, cols[k % cols.length], x, y, T * .09, T * .09, a); }
    }
  }
  // what a tap on a picture means: the tree crown or building standing over an empty tile picks the tree or building
  function pick(x, y) { for (let k = boxes.length - 1; k >= 0; k--) { const b = boxes[k]; if (x >= b[1] && x <= b[3] && y >= b[2] && y <= b[4]) return b[0]; } return -1; }
  const clear = () => { sprC.clear(); scaledC.clear(); patC.clear(); okey = ''; };

  root.Painted = { THEMES, use, load, ready, ground, sprite, struct, dog, icon, scene, pick, clear, names, key: () => TH.dir, look: () => Object.keys(THEMES).find(k => THEMES[k] === TH) };
})(window);
