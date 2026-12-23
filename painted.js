/* "Painted" art style for the garden: clay-model plants and buildings on painted ground. A skin for art.js; it only reads the game state. */
(function (root) {
  const P = root.Paint, TAU = Math.PI * 2;
  const PLANTS = ['poppy', 'marigold', 'daisy', 'tulip', 'bluebell', 'sunflower', 'lavender', 'boxwood', 'rose', 'hydrangea', 'lilac', 'forsythia', 'azalea', 'birch', 'maple', 'cherry', 'oak', 'orchid', 'bluerose', 'lotus'];
  const names = [...PLANTS, 'sprout', 'weed', 'leaves', 'jungle', 'pond', 'pavilion', 'greenhouse', 'dog', 'sign', 'villa', 'hedge', 'lawn', 'soil', 'cobble'];
  const STRUCT = [null, 'pond', 'pavilion', 'greenhouse'];
  const cache = new Map();
  let loading = false;
  const load = () => { if (!loading) { loading = true; P.load('assets/painted/', names); } };
  const ready = () => { load(); return names.every(n => P.get(n)); };

  function fit(c, name, x, y, maxW, maxH, o) { return P.stand(c, name, x, y, maxW, maxH, o); }

  function ground(c, g, V, S, H) {
    const { T, TH, OY, MX, HH, CW, CH } = V, W = S.W, Hh = S.H, wk = S.week(g), sea = S.season(wk);
    const X = x => MX + x * T, Y = y => OY + y * TH;
    const pat = (name, px) => { const p = c.createPattern(P.get(name), 'repeat'); if (p.setTransform && root.DOMMatrix) { const k = px / P.get(name).width; p.setTransform(new DOMMatrix([k, 0, 0, k * TH / T, MX, OY])); } return p; };
    const tint = [null, 'rgba(255,215,60,.10)', 'rgba(215,115,20,.30)', 'rgba(232,242,255,.60)'][sea];
    const lawn = pat('lawn', T * 4.5);
    c.fillStyle = lawn; c.fillRect(0, 0, CW, CH);
    if (tint) { c.fillStyle = tint; c.fillRect(0, 0, CW, CH); }
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, gd = g.ground[i]; if (gd === 0) continue;
      const px = X(x), py = Y(y);
      if ((x + y) & 1) { c.fillStyle = 'rgba(0,40,0,.07)'; c.fillRect(px, py, T, TH); }     // a quiet chequer keeps the tiles readable
      if (gd === 2) {
        P.shadow(c, px + T / 2, py + TH * .56, T * .5, TH * .5, .4);
        c.save(); c.beginPath(); c.roundRect ? c.roundRect(px + 1, py + 1, T - 2, TH - 2, T * .18) : c.rect(px + 1, py + 1, T - 2, TH - 2); c.clip(); c.fillStyle = pat('cobble', T * 3); c.fillRect(px, py, T, TH); c.restore();
      } else if (g.at[i] >= 0) {
        const bed = () => { c.beginPath(); c.ellipse(px + T / 2, py + TH * .62, T * .47, TH * .36, 0, 0, TAU); };
        bed(); c.fillStyle = pat('soil', T * 3); c.fill();
        c.strokeStyle = 'rgba(40,22,8,.55)'; c.lineWidth = 1.5; bed(); c.stroke();
        if (sea === 3) { c.fillStyle = 'rgba(235,245,255,.25)'; bed(); c.fill(); }
      }
    }
    // overgrown ground
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (g.ground[y * W + x] === 0) { c.fillStyle = sea === 3 ? '#8fa8a4' : sea === 2 ? '#5d5420' : '#1f4a22'; c.fillRect(X(x), Y(y), T + .5, TH + .5); }
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (g.ground[y * W + x] === 0)
      for (let k = 0; k < 2; k++) fit(c, 'jungle', X(x) + T * (.2 + H(x, y, k) * .6), Y(y) + TH * (.75 + k * .4 + H(x, y, k + 9) * .15), T * (1.05 + H(x, y, k + 18) * .35), T * 1.2, { flip: H(x, y, k + 5) < .5 });
    // hedge around the garden
    const hedge = pat('hedge', T * 3);
    for (const [x0, y0, w, h] of [[0, 0, MX, CH - HH], [CW - MX, 0, MX, CH - HH], [0, 0, CW, OY]]) { c.fillStyle = hedge; c.fillRect(x0, y0, w, h); c.fillStyle = 'rgba(0,30,0,.25)'; c.fillRect(x0, y0, w, h); }
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(MX, OY, T * W, 3); c.fillRect(MX, OY, 3, CH - HH - OY); c.fillRect(CW - MX - 3, OY, 3, CH - HH - OY);
    // fences and zones that open later
    for (let zw = 3; zw >= 2; zw--) {
      const y1 = Y((zw === 3 ? 3 : 6) + 1), top = zw === 3 ? OY : Y(4);
      if (wk < zw) { const gr = c.createLinearGradient(0, top, 0, y1); gr.addColorStop(0, 'rgba(6,18,14,.62)'); gr.addColorStop(1, 'rgba(6,18,14,.36)'); c.fillStyle = gr; c.fillRect(MX, top, T * W, y1 - top); }
      const fy = y1 - 1; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(MX, fy + 2, T * W, 3);
      for (let k = 0; k < W * 3; k++) {
        const fx = MX + k * T / 3 + T * .06, gr = c.createLinearGradient(fx, 0, fx + T * .2, 0); gr.addColorStop(0, '#f1ddb0'); gr.addColorStop(1, '#a8834f');
        c.fillStyle = gr; c.beginPath(); c.moveTo(fx, fy + 2); c.lineTo(fx, fy - TH * .24); c.lineTo(fx + T * .1, fy - TH * .34); c.lineTo(fx + T * .2, fy - TH * .24); c.lineTo(fx + T * .2, fy + 2); c.fill();
      }
      c.fillStyle = '#b8945c'; c.fillRect(MX, fy - TH * .14, T * W, 2.5);
      if (wk < zw) {
        const cx = MX + T * W / 2, cy = top + (y1 - top) / 2;
        fit(c, 'sign', cx, cy + T * 1.05, T * 4.4, T * 2.1);
        c.fillStyle = '#3b2008'; c.font = '800 ' + Math.floor(T * .34) + 'px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,238,200,.95)'; c.strokeText('Opens in week ' + zw, cx, cy - T * .14); c.fillText('Opens in week ' + zw, cx, cy - T * .14); c.textBaseline = 'alphabetic';
      }
    }
    // weeds and other marks on cleared ground
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = g.deco[i]; if (!d || g.ground[i] === 0) continue;
      const cx = X(x) + T / 2, cy = Y(y) + TH * .68;
      if (d === 1) { P.shadow(c, cx, cy + TH * .14, T * .3, TH * .14, .5); for (let k = 0; k < 3; k++) fit(c, 'weed', cx + (k - 1) * T * .22, cy + TH * (.16 + (k === 1 ? .08 : 0)), T * .62, T * (.62 + H(x, y, k) * .2), { flip: k === 2 }); }
      else if (d === 2) for (let k = 0; k < 6; k++) fit(c, 'leaves', cx + (H(x, y, k) - .5) * T * .65, cy + (H(x, y, k + 8) - .5) * TH * .6 + T * .1, T * .28, T * .2, { angle: (H(x, y, k + 16) - .5) * 4, squash: .85 });
      else if (d === 3) { P.shadow(c, cx, cy + TH * .08, T * .36, TH * .22, .5); c.save(); c.beginPath(); c.ellipse(cx, cy, T * .3, TH * .24, 0, 0, TAU); c.fillStyle = pat('soil', T * 2); c.fill(); c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.ellipse(cx, cy - TH * .03, T * .1, TH * .07, 0, 0, TAU); c.fill(); c.restore(); }
      else if (d === 4) { for (const [dx, dy, r] of [[-.18, .06, .3], [.14, -.12, -.3], [-.05, -.3, .2]]) { c.fillStyle = 'rgba(60,40,20,.7)'; c.beginPath(); c.ellipse(cx + dx * T, cy + dy * TH, T * .11, T * .06, r, 0, TAU); c.fill(); } c.fillStyle = '#ff8a80'; c.font = '800 ' + Math.floor(T * .42) + 'px system-ui'; c.textAlign = 'center'; c.fillText('!', cx + T * .26, cy - TH * .25); }
    }
    // the villa, with a border of shrubs
    const top = OY + Hh * TH, hh = CH - top;
    c.fillStyle = lawn; c.fillRect(0, top, CW, hh); if (tint) { c.fillStyle = tint; c.fillRect(0, top, CW, hh); }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, top, CW, 3);
    const flank = [['boxwood', .07], ['rose', .17], ['hydrangea', .83], ['boxwood', .93]];
    for (const [n, f] of flank) fit(c, n, CW * f, CH - 2, T * 1.3, Math.min(hh * .9, T * 1.4));
    P.shadow(c, CW / 2, CH - hh * .18, CW * .3, hh * .22, .6);
    fit(c, 'villa', CW / 2, CH + 2, CW * .74, hh * 1.28);
  }

  function sprite(d, f8, wl, v, V) {
    const { T, dpr } = V, key = d.i + '|' + f8 + '|' + (wl ? 1 : 0) + '|' + v + '|' + T + '|' + dpr;
    let s = cache.get(key); if (s) return s;
    if (cache.size > 160) cache.clear();
    const f = f8 / 8, tree = d.k === 't', bush = d.k === 'b';
    const mw = T * (tree ? 1.85 : bush ? 1.35 : 1.15), mh = T * (tree ? 2.35 : bush ? 1.35 : 1.3);
    const w = Math.ceil(mw + 6), h = Math.ceil(mh + 6), cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr); c.imageSmoothingQuality = 'high';
    const ox = w / 2, oy = h - T * .08;
    P.shadow(c, ox + T * .08, oy - T * .1, mw * .36 * (.5 + .5 * f), T * .14, .6);
    const young = f < .3, k = young ? 1 : .45 + .55 * f, size = 1 - (v & 2 ? .06 : 0);
    if (young) fit(c, 'sprout', ox, oy, T * .7, T * (.3 + f), { flip: v & 1 });
    else fit(c, PLANTS[d.i], ox, oy, mw * k * size, mh * k * size, { flip: v & 1, squash: wl ? .9 : 1, angle: wl ? (v & 1 ? .12 : -.12) : 0 });
    if (wl) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,118,56,.62)'; c.fillRect(0, 0, w, h); }
    s = { cv, ox, oy, w, h }; cache.set(key, s); return s;
  }
  function struct(c, k, cx, fy, T) {
    P.shadow(c, cx + T * .1, fy - T * .1, T * .55, T * .18, .6);
    fit(c, STRUCT[k], cx, fy + T * .06, T * (k === 1 ? 1.2 : 1.3), T * (k === 1 ? 1.0 : k === 2 ? 1.55 : 1.4));
  }
  function dog(c, x, y, s, time, dir) {
    P.shadow(c, x, y - s * .04, s * .35, s * .1, .6);
    fit(c, 'dog', x, y - Math.abs(Math.sin(time * 7)) * s * .09, s * 1.05, s, { flip: dir < 0, angle: Math.sin(time * 7) * .05 });
  }
  const icon = (kind, i) => { const n = kind === 'plant' ? PLANTS[i] : i === 'path' ? 'cobble' : i === 'dog' ? 'dog' : STRUCT[i]; return n ? 'assets/painted/' + n + '.webp' : null; };

  root.Painted = { load, ready, ground, sprite, struct, dog, icon, clear: () => cache.clear(), names };
})(window);
