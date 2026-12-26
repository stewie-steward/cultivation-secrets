/* Cultivation Secrets: drawing. Everything is drawn in code (no assets). No rules in here: it only reads the game state.
   Static things (lawn, jungle, paths, weeds, hedge, villa) are drawn once into an offscreen canvas and redrawn only when the
   ground, weeds, season or size change. Plants are drawn once per (plant, growth step, wilted, variant) into small sprites.
   Animation (sway, ripples, weather, particles) is a pure function of the clock, it never touches the simulation. */
(function (root) {
  'use strict';
  const Art = {}, TAU = Math.PI * 2;
  let S = null, skin = null;      // skin: an optional picture set that replaces the drawn ground, plants and buildings
  Art.skin = null;
  Art.setSkin = k => { Art.skin = k; iconCache.clear(); cache.clear(); gkey = ''; };
  const V = { T: 36, TH: 30, OY: 14, MX: 12, HH: 58, CW: 0, CH: 0, dpr: 1 };   // view, set by the page on every resize
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // deterministic noise 0..1, so nothing flickers
  function H(a, b, c) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const hex2 = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const toHex = a => '#' + a.map(v => ('0' + clamp(Math.round(v), 0, 255).toString(16)).slice(-2)).join('');
  function mix(a, b, t) { const A = hex2(a), B = hex2(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); }
  const dk = (c, t) => mix(c, '#000000', t), lt = (c, t) => mix(c, '#ffffff', t);
  const wilted = c => mix(c, '#8b7a45', .55);
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(.4, r), 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, col, rot) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(.4, rx), Math.max(.4, ry), rot || 0, 0, TAU); c.fill(); }
  // a leafy ball: dark rim, body, highlight
  function blob(c, x, y, r, col) { circ(c, x, y, r, dk(col, .34)); circ(c, x - r * .04, y - r * .07, r * .92, col); circ(c, x - r * .3, y - r * .34, r * .4, lt(col, .22)); }
  function leaf(c, x, y, len, ang, col) { c.save(); c.translate(x, y); c.rotate(ang); ell(c, len / 2, 0, len / 2, len * .2, col); c.strokeStyle = dk(col, .25); c.lineWidth = Math.max(.5, len * .04); c.beginPath(); c.moveTo(len * .08, 0); c.lineTo(len * .9, 0); c.stroke(); c.restore(); }
  function stem(c, x0, y0, x1, y1, bend, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + bend, (y0 + y1) / 2, x1, y1); c.stroke(); }

  // ---------- flower heads (origin = centre of the bloom, r = radius) ----------
  function head(c, id, r, col, wl) {
    const centre = wl ? '#9a8a45' : '#f2b705';
    switch (id) {
      case 'daisy': for (let k = 0; k < 11; k++) { const a = k * TAU / 11; ell(c, Math.cos(a) * r * .78, Math.sin(a) * r * .78, r * .55, r * .2, wl ? '#cfcab0' : '#fbfbf5', a); } circ(c, 0, 0, r * .4, centre); circ(c, -r * .1, -r * .1, r * .16, lt(centre, .35)); break;
      case 'marigold': for (let k = 0; k < 13; k++) { const a = k * TAU / 13; circ(c, Math.cos(a) * r * .68, Math.sin(a) * r * .68, r * .36, k % 2 ? col : dk(col, .12)); } for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + .3; circ(c, Math.cos(a) * r * .38, Math.sin(a) * r * .38, r * .3, lt(col, .12)); } circ(c, 0, 0, r * .22, dk(col, .35)); break;
      case 'poppy': for (const [dx, dy] of [[-.45, -.2], [.45, -.2], [-.38, .38], [.38, .38]]) { circ(c, dx * r, dy * r, r * .68, dk(col, .22)); circ(c, dx * r * .95, dy * r * .95 - r * .04, r * .6, col); } circ(c, 0, 0, r * .28, '#2b1a1a'); for (let k = 0; k < 6; k++) circ(c, Math.cos(k * 1.05) * r * .4, Math.sin(k * 1.05) * r * .4, r * .06, '#2b1a1a'); break;
      case 'tulip': ell(c, 0, r * .15, r * .75, r * 1.05, dk(col, .3)); ell(c, -r * .42, 0, r * .46, r * 1.0, col, -.18); ell(c, r * .42, 0, r * .46, r * 1.0, col, .18); ell(c, 0, -r * .1, r * .5, r * 1.12, lt(col, .1)); ell(c, -r * .1, -r * .3, r * .12, r * .45, lt(col, .4)); break;
      case 'bluebell': for (const [dx, dy, s] of [[-.5, .5, .9], [.45, -.1, 1], [-.05, -.75, .85]]) { ell(c, dx * r, dy * r, r * .5 * s, r * .72 * s, dk(col, .25)); ell(c, dx * r - r * .03, dy * r - r * .04, r * .44 * s, r * .66 * s, col); ell(c, dx * r, dy * r + r * .66 * s, r * .55 * s, r * .16 * s, lt(col, .3)); } break;
      case 'sunflower': for (let k = 0; k < 15; k++) { const a = k * TAU / 15; ell(c, Math.cos(a) * r * .95, Math.sin(a) * r * .95, r * .55, r * .2, k % 2 ? col : dk(col, .1), a); } circ(c, 0, 0, r * .68, wl ? '#5e5238' : '#4a2c12'); for (let k = 0; k < 14; k++) { const a = k * 2.4, d = r * .5 * Math.sqrt(k / 14); circ(c, Math.cos(a) * d, Math.sin(a) * d, r * .05, wl ? '#80704a' : '#7a4a1c'); } break;
      case 'lavender': for (let k = 0; k < 7; k++) { const y = -k * r * .5 + r; ell(c, -r * .22, y, r * .22, r * .34, k % 2 ? col : lt(col, .15)); ell(c, r * .22, y - r * .15, r * .22, r * .34, k % 2 ? lt(col, .15) : col); } break;
      case 'orchid': for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - 1.57; ell(c, Math.cos(a) * r * .7, Math.sin(a) * r * .7, r * .6, r * .36, k === 0 || k > 2 ? col : lt(col, .15), a); } ell(c, 0, r * .25, r * .32, r * .42, '#fff2fb'); circ(c, 0, -r * .05, r * .14, '#ffd23f'); break;
      case 'lotus': for (let k = -2; k <= 2; k++) ell(c, k * r * .42, -Math.abs(k) * r * .12, r * .34, r * .95, k % 2 ? lt(col, .2) : col, k * .3); circ(c, 0, 0, r * .2, '#fff3a0'); break;
      default: for (let k = 0; k < 5; k++) { const a = k * TAU / 5; circ(c, Math.cos(a) * r * .75, Math.sin(a) * r * .75, r * .55, col); } circ(c, 0, 0, r * .42, '#ffd23f');
    }
  }

  // ---------- plant sprites (origin = foot of the plant, size unit T) ----------
  function drawFlower(c, d, f, wl, v, T) {
    const green = wl ? '#8a8a55' : '#3f9a3a', lg = wl ? '#a0a066' : '#6bc455', col = wl ? wilted(d.col) : d.col;
    const maxN = d.id === 'sunflower' ? 3 : d.id === 'lotus' ? 3 : 5, n = Math.max(1, Math.round(1 + f * (maxN - 1))), grow = .3 + .7 * f;
    const slots = [[-.2, -.1], [.22, -.12], [0, -.04], [-.26, .08], [.24, .08]];
    const chosen = [2, 0, 1, 4, 3].slice(0, n).map(k => slots[k]).sort((a, b) => a[1] - b[1]);
    if (d.id === 'lotus') { ell(c, 0, -T * .04, T * .42 * grow, T * .16 * grow, '#2f8a49'); ell(c, -T * .02, -T * .06, T * .38 * grow, T * .13 * grow, '#47ad5e'); }
    for (let k = 0; k < 5; k++) { const a = (k - 2) * .5; leaf(c, (k - 2) * T * .05, 0, T * .26 * (.55 + .45 * grow) * (.8 + H(v, k, 9) * .4), -1.57 + a, k % 2 ? green : lg); }
    chosen.forEach((s, k) => {
      const sx = s[0] * T * (v & 1 ? -1 : 1) + (H(v, k, 1) - .5) * T * .06, sy = s[1] * T * .55;
      const hh = (d.h === 2 ? 1.05 : d.id === 'lavender' ? .5 : .64) * T * grow * (.82 + H(v, k, 2) * .3);
      const side = H(v, k, 4) < .5 ? -1 : 1, bend = wl ? .3 * T * side : (H(v, k, 3) - .5) * .14 * T, tx = sx + bend * .8, ty = sy - hh * (wl ? .8 : 1);
      stem(c, sx, sy, tx, ty, bend * .4, Math.max(1.5, T * .055), green);
      const lh = H(v, k, 5); leaf(c, sx + bend * .15, sy - hh * .3, T * .17 * grow, -.5 - lh * .3, lg); leaf(c, sx + bend * .2, sy - hh * .45, T * .17 * grow, -2.6 + lh * .3, green);
      if (f >= .42) {
        const r = T * (d.h === 2 ? .26 : d.id === 'lavender' ? .08 : .165) * (.65 + .35 * f) * (.92 + H(v, k, 6) * .16);
        c.save(); c.translate(tx, ty - (d.id === 'lavender' ? r * 2.6 : 0)); c.rotate(wl ? side * 1.0 : (H(v, k, 7) - .5) * .25); head(c, d.id, r, col, wl); c.restore();
      } else circ(c, tx, ty, T * .03, lg);
    });
  }
  function drawBush(c, d, f, wl, v, T) {
    const R = T * .36 * (.5 + .5 * f) * (wl ? .86 : 1), g0 = wl ? '#8a8a55' : '#3a8a3a', g1 = wl ? '#99995f' : '#4aa244', g2 = wl ? '#a8a86c' : '#5cb653';
    if (d.id === 'boxwood') { const gb = wl ? '#8f8f5a' : '#2f7d3a'; blob(c, 0, -R * .62, R * 1.05, gb); c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(0, -R * .62, R * 1.0, .3, 2.9); c.fill(); for (let k = 0; k < 14; k++) circ(c, (H(v, k, 1) - .5) * R * 1.5, -R * .62 + (H(v, k, 2) - .5) * R * 1.4, R * .07, lt(gb, .25)); return; }
    const pos = [[-.62, -.3, .62, g0], [.62, -.3, .62, g0], [0, -.2, .75, g1], [-.38, -.85, .6, g1], [.4, -.85, .6, g1], [0, -1.18, .55, g2]];
    pos.forEach((p, k) => blob(c, p[0] * R * 1.15, p[1] * R * 1.0, p[2] * R * 1.05, k > 2 && H(v, k, 3) < .4 ? mix(p[3], '#7cd16a', .4) : p[3]));
    if (f < .45) return;
    const col = wl ? wilted(d.col) : d.col, cnt = Math.round(5 + f * 9);
    for (let k = 0; k < cnt; k++) {
      const a = H(v, k, 4) * TAU, rr = Math.sqrt(H(v, k, 5)) * R * 1.05, x = Math.cos(a) * rr * 1.1, y = -R * .85 + Math.sin(a) * rr * .85, s = R * (d.id === 'hydrangea' ? .2 : .13);
      switch (d.id) {
        case 'hydrangea': circ(c, x, y, s * 1.5, dk(col, .2)); circ(c, x, y - s * .1, s * 1.35, lt(col, .1 + H(v, k, 6) * .25)); break;
        case 'lilac': ell(c, x, y, s * .8, s * 1.5, k % 2 ? col : lt(col, .25)); break;
        case 'forsythia': circ(c, x, y, s * .8, col); circ(c, x, y, s * .35, dk(col, .3)); break;
        case 'azalea': circ(c, x, y, s * 1.2, lt(col, .15)); circ(c, x, y, s * .5, dk(col, .2)); break;
        default: circ(c, x, y, s * 1.15, dk(col, .3)); circ(c, x, y, s * .9, col); circ(c, x, y, s * .45, dk(col, .22)); circ(c, x - s * .2, y - s * .25, s * .2, lt(col, .4));
      }
    }
  }
  function drawTree(c, d, f, wl, v, T) {
    const th = T * .8 * (.3 + .7 * f), tw = T * .11 * (.5 + .5 * f), cr = T * .55 * (.32 + .68 * f);
    const trunk = d.id === 'birch' ? '#efeee8' : wl ? '#6b5a3a' : d.id === 'oak' ? '#5a3d22' : '#6b4a2a';
    c.fillStyle = dk(trunk, .28); c.beginPath(); c.moveTo(-tw * 1.0, 0); c.quadraticCurveTo(-tw * .5, -th * .4, -tw * .5, -th); c.lineTo(tw * .5, -th); c.quadraticCurveTo(tw * .5, -th * .4, tw * 1.0, 0); c.closePath(); c.fill();
    c.fillStyle = trunk; c.beginPath(); c.moveTo(-tw * .9, 0); c.quadraticCurveTo(-tw * .4, -th * .4, -tw * .4, -th); c.lineTo(tw * .1, -th); c.quadraticCurveTo(tw * .2, -th * .4, tw * .3, 0); c.closePath(); c.fill();
    if (d.id === 'birch') { c.fillStyle = '#333'; for (let k = 1; k < 6; k++) c.fillRect(-tw * .5 + (k % 2) * tw * .2, -th * k / 6, tw * (.5 + (k % 3) * .15), Math.max(1, T * .022)); }
    const base = wl ? wilted(d.col) : d.id === 'birch' ? '#79c25e' : d.id === 'oak' ? '#3c7a35' : d.id === 'maple' ? '#e0661c' : '#f6a6c9';
    const cy = -th - cr * .45, droop = wl ? cr * .18 : 0;
    const bl = [[-.75, .35, .66, -.1], [.75, .35, .66, -.1], [0, .55, .62, -.14], [-.5, -.25, .68, .05], [.52, -.2, .66, .05], [0, -.55, .62, .12], [0, 0, .8, .0]];
    bl.forEach((p, k) => blob(c, p[0] * cr, cy + p[1] * cr + droop, p[2] * cr, mix(base, p[3] >= 0 ? '#ffffff' : '#000000', Math.abs(p[3]) + (H(v, k, 1) - .5) * .06)));
    for (let k = 0; k < 16; k++) { const a = H(v, k, 2) * TAU, rr = Math.sqrt(H(v, k, 3)) * cr * .95; circ(c, Math.cos(a) * rr, cy + Math.sin(a) * rr * .85 + droop, cr * .06, lt(base, .3)); }
    if (d.id === 'cherry' && !wl) for (let k = 0; k < 14; k++) { const a = H(v, k, 4) * TAU, rr = Math.sqrt(H(v, k, 5)) * cr * .9; circ(c, Math.cos(a) * rr, cy + Math.sin(a) * rr * .85, cr * .08, '#ffffff'); }
    if (d.id === 'maple' && !wl) for (let k = 0; k < 9; k++) { const a = H(v, k, 6) * TAU, rr = Math.sqrt(H(v, k, 7)) * cr * .9; circ(c, Math.cos(a) * rr, cy + Math.sin(a) * rr * .85, cr * .08, '#c1121f'); }
  }
  // draws a whole plant at the origin, shadow included. f in 0..1, wl wilted, v variant 0..3
  function drawPlantAt(c, d, f, wl, v, T) {
    const sh = d.k === 't' ? .34 : d.k === 'b' ? .32 : .22;
    ell(c, 0, 0, T * sh * (.45 + .55 * f), T * sh * .3 * (.45 + .55 * f), 'rgba(0,0,0,.24)');
    if (d.k === 'f') drawFlower(c, d, f, wl, v, T); else if (d.k === 'b') drawBush(c, d, f, wl, v, T); else drawTree(c, d, f, wl, v, T);
  }
  const DIM = { f: [1.5, 1.7], b: [1.6, 1.4], t: [2.1, 2.7] };
  function sprite(d, f8, wl, v) {
    if (skin) return skin.sprite(d, f8, wl, v, V);
    const T = V.T, dpr = V.dpr, key = d.i + '|' + f8 + '|' + (wl ? 1 : 0) + '|' + v + '|' + T + '|' + dpr;
    let s = cache.get(key); if (s) return s;
    if (cache.size > 140) cache.clear();
    const dm = DIM[d.k], w = Math.ceil(dm[0] * T * dpr), h = Math.ceil(dm[1] * T * dpr), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); c.scale(dpr, dpr); const ox = dm[0] * T / 2, oy = (dm[1] - .16) * T; c.translate(ox, oy);
    drawPlantAt(c, d, f8 / 8, wl, v, T);
    s = { cv, ox, oy, w: w / dpr, h: h / dpr }; cache.set(key, s); return s;
  }
  const cache = new Map(), iconCache = new Map();
  // single things as the board draws them (asset sheet)
  Art.sprite = (i, f8, wl, v) => { skin = Art.skin && Art.skin.ready() ? Art.skin : null; return sprite(S.PL[i], f8, wl, v); };
  Art.struct = (c, k, cx, fy, T, time) => { skin = Art.skin && Art.skin.ready() ? Art.skin : null; drawStruct(c, k, cx, fy, T, time); };
  Art.dog = (c, x, y, s, time) => { skin = Art.skin && Art.skin.ready() ? Art.skin : null; if (skin) skin.dog(c, x - s * .7, x + s * .7, y, s, time); else drawDog(c, x, y, s, time, 1); };
  // small picture of a plant for the plant tray (data url)
  Art.icon = function (i, px) {
    if (Art.skin && Art.skin.ready()) return Art.skin.icon('plant', i);
    const key = i + '|' + px; let u = iconCache.get(key); if (u) return u;
    const d = S.PL[i], cv = document.createElement('canvas'), q = 2; cv.width = px * q; cv.height = px * q; const c = cv.getContext('2d'); c.scale(q, q);
    const T = px * (d.k === 't' ? .5 : d.k === 'b' ? .9 : .86); c.translate(px / 2, px * (d.k === 't' ? .94 : .9)); c.globalAlpha = 1;
    drawPlantAt(c, d, 1, false, 1, T);
    u = cv.toDataURL(); iconCache.set(key, u); return u;
  };
  Art.structIcon = function (k, px) {
    if (Art.skin && Art.skin.ready()) { const u = Art.skin.icon('struct', k); if (u) return u; }
    const key = 's' + k + '|' + px; let u = iconCache.get(key); if (u) return u;
    const cv = document.createElement('canvas'), q = 2; cv.width = px * q; cv.height = px * q; const c = cv.getContext('2d'); c.scale(q, q);
    if (k === 'dog') drawDog(c, px / 2, px * .8, px * .9, 0, 1);
    else if (k === 'path') { drawCobble(c, px * .1, px * .25, px * .8, px * .55, 7); }
    else drawStruct(c, k, px / 2, px * .92, px * .9, 0);
    u = cv.toDataURL(); iconCache.set(key, u); return u;
  };

  // ---------- structures ----------
  function drawStruct(c, k, cx, fy, T, time) {
    if (skin) return skin.struct(c, k, cx, fy, T, time);
    if (k === 1) {   // pond
      const rx = T * .5, ry = T * .3, cy = fy - ry * 1.05;
      ell(c, cx, cy + T * .04, rx * 1.06, ry * 1.1, 'rgba(0,0,0,.25)');
      for (let a = 0; a < 18; a++) { const t = a * TAU / 18; circ(c, cx + Math.cos(t) * rx * 1.02, cy + Math.sin(t) * ry * 1.04, T * .05, a % 3 ? '#9a8a72' : '#b8a98f'); }
      ell(c, cx, cy, rx * .93, ry * .93, '#2f7fc4'); ell(c, cx, cy + ry * .1, rx * .8, ry * .72, '#3f93d8'); ell(c, cx - rx * .15, cy - ry * .15, rx * .5, ry * .4, '#59abe6');
      for (let r = 0; r < 2; r++) { const ph = ((time * .5 + r * .5) % 1); c.strokeStyle = 'rgba(255,255,255,' + (.5 * (1 - ph)).toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx + rx * .1, cy, rx * (.15 + ph * .55), ry * (.15 + ph * .55), 0, 0, TAU); c.stroke(); }
      ell(c, cx + rx * .35, cy - ry * .2, T * .1, T * .05, '#3f9a52'); ell(c, cx - rx * .4, cy + ry * .2, T * .09, T * .045, '#3f9a52'); circ(c, cx + rx * .35, cy - ry * .25, T * .025, '#ffd1e8');
      ell(c, cx - rx * .3, cy - ry * .45, T * .12, T * .025, 'rgba(255,255,255,.55)');
    } else if (k === 2) {   // pavilion
      ell(c, cx, fy - T * .02, T * .5, T * .13, 'rgba(0,0,0,.25)'); c.fillStyle = '#cdbf9c'; c.beginPath(); c.ellipse(cx, fy - T * .06, T * .46, T * .13, 0, 0, TAU); c.fill(); c.fillStyle = '#e4d8b8'; c.beginPath(); c.ellipse(cx, fy - T * .09, T * .44, T * .12, 0, 0, TAU); c.fill();
      for (const sx of [-.34, .34]) { c.fillStyle = '#efe6cc'; c.fillRect(cx + sx * T - T * .035, fy - T * .78, T * .07, T * .72); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(cx + sx * T, fy - T * .78, T * .035, T * .72); }
      ell(c, cx, fy - T * .22, T * .2, T * .05, '#8a5a30'); c.fillStyle = '#8a5a30'; c.fillRect(cx - T * .2, fy - T * .22, T * .4, T * .05);
      c.fillStyle = '#7a2e22'; c.beginPath(); c.moveTo(cx - T * .56, fy - T * .7); c.lineTo(cx, fy - T * 1.18); c.lineTo(cx + T * .56, fy - T * .7); c.quadraticCurveTo(cx, fy - T * .62, cx - T * .56, fy - T * .7); c.fill();
      c.fillStyle = '#a23c2c'; c.beginPath(); c.moveTo(cx - T * .5, fy - T * .72); c.lineTo(cx, fy - T * 1.15); c.lineTo(cx + T * .1, fy - T * .7); c.closePath(); c.fill();
      for (let r = 0; r < 3; r++) { c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - T * (.5 - r * .12), fy - T * (.72 + r * .13)); c.lineTo(cx + T * (.5 - r * .12), fy - T * (.72 + r * .13)); c.stroke(); }
      circ(c, cx, fy - T * 1.2, T * .04, '#e6c25a');
    } else if (k === 3) {   // greenhouse
      ell(c, cx, fy - T * .02, T * .5, T * .12, 'rgba(0,0,0,.22)');
      const x0 = cx - T * .44, x1 = cx + T * .44, yb = fy - T * .05, yt = fy - T * .5, yr = fy - T * .86;
      circ(c, cx - T * .15, yb - T * .12, T * .1, '#4aa244'); circ(c, cx + T * .12, yb - T * .15, T * .09, '#d65a8a'); circ(c, cx + T * .25, yb - T * .1, T * .08, '#5cb653');
      c.fillStyle = 'rgba(200,238,248,.5)'; c.fillRect(x0, yt, x1 - x0, yb - yt); c.beginPath(); c.moveTo(x0, yt); c.lineTo(cx, yr); c.lineTo(x1, yt); c.closePath(); c.fillStyle = 'rgba(215,243,252,.6)'; c.fill();
      c.strokeStyle = '#f2fafc'; c.lineWidth = 1.5; c.strokeRect(x0, yt, x1 - x0, yb - yt); c.beginPath(); c.moveTo(x0, yt); c.lineTo(cx, yr); c.lineTo(x1, yt); c.stroke();
      c.lineWidth = 1; c.beginPath(); for (const f of [.33, .66]) { c.moveTo(x0 + (x1 - x0) * f, yt); c.lineTo(x0 + (x1 - x0) * f, yb); } c.moveTo(cx, yr); c.lineTo(cx, yt); c.moveTo(x0, (yt + yb) / 2); c.lineTo(x1, (yt + yb) / 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + T * .1, yt + T * .12); c.lineTo(x0 + T * .22, yt + T * .02); c.stroke();
    }
  }
  function drawDog(c, x, y, s, time, dir) {
    if (skin) return skin.dog(c, x, y, s, time, dir);
    c.save(); c.translate(x, y); c.scale(dir || 1, 1); const L = s * .3, bob = Math.sin(time * 9) * s * .02, leg = Math.sin(time * 9);
    ell(c, 0, s * .04, s * .3, s * .07, 'rgba(0,0,0,.22)');
    for (const [lx, ph] of [[-.2, 0], [-.1, Math.PI], [.14, Math.PI], [.24, 0]]) { c.strokeStyle = '#8a5a28'; c.lineWidth = s * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(lx * s, -s * .12 + bob); c.lineTo(lx * s + Math.sin(time * 9 + ph) * s * .05, 0); c.stroke(); }
    ell(c, 0, -s * .2 + bob, L, s * .15, '#c68642'); ell(c, -s * .03, -s * .14 + bob, L * .8, s * .08, '#e8b074');
    c.strokeStyle = '#a8692c'; c.lineWidth = s * .06; c.beginPath(); c.moveTo(-L * .95, -s * .24 + bob); c.quadraticCurveTo(-L * 1.3, -s * .34 + leg * s * .06, -L * 1.2, -s * .42 + bob); c.stroke();
    circ(c, L * .9, -s * .3 + bob, s * .13, '#c68642'); ell(c, L * 1.2, -s * .26 + bob, s * .09, s * .06, '#e8b074'); circ(c, L * 1.3, -s * .27 + bob, s * .025, '#222'); ell(c, L * .75, -s * .4 + bob, s * .05, s * .09, '#8a5a28', -.3); circ(c, L * 1.0, -s * .33 + bob, s * .02, '#222');
    c.restore();
  }

  // ---------- ground ----------
  const LAWN = [['#80d25a', '#76c653'], ['#92cb4c', '#86bf45'], ['#b9a64a', '#ad9b43'], ['#e6eef0', '#dbe6e9']];
  const LAWN_TUFT = ['#5aa43c', '#6a9a30', '#8b7a30', '#b9c8cf'];
  function drawCobble(c, x, y, w, h, seed) {
    c.fillStyle = '#9d9179'; c.fillRect(x, y, w, h);
    const cols = 3, rows = 2;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const off = r % 2 ? .5 : 0, sw = w / cols, sh = h / rows, px = x + (k + off) * sw - (r % 2 ? sw * .0 : 0), py = y + r * sh;
      const cc = mix('#d6cdb6', H(seed, k, r) < .5 ? '#b9ae96' : '#e6dec8', .5 + H(seed, r, k) * .4);
      if (px + sw > x + w + 1) continue;
      c.fillStyle = cc; c.beginPath(); c.roundRect ? c.roundRect(px + 1, py + 1, sw - 2, sh - 2, Math.min(sw, sh) * .3) : c.rect(px + 1, py + 1, sw - 2, sh - 2); c.fill();
    }
  }
  let gcv = null, gkey = '';
  function groundKey(g) {
    let s = '', n = g.ground.length; for (let i = 0; i < n; i++) s += g.ground[i] + '' + g.deco[i] + (g.at[i] >= 0 ? 'p' : '') + (g.sv[i] ? 's' : '');
    return s + '|' + S.season(S.week(g)) + '|' + S.week(g) + '|' + V.T + '|' + V.CW + 'x' + V.CH + '|' + V.dpr;
  }
  function renderGround(g) {
    const T = V.T, TH = V.TH, OY = V.OY, MX = V.MX, HH = V.HH, CW = V.CW, CH = V.CH, W = S.W, Hh = S.H, sea = S.season(S.week(g)), wk = S.week(g);
    if (!gcv) gcv = document.createElement('canvas'); gcv.width = Math.ceil(CW * V.dpr); gcv.height = Math.ceil(CH * V.dpr);
    const c = gcv.getContext('2d'); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    if (skin) return skin.ground(c, g, V, S, H);
    const bg = sea === 3 ? '#cfdde2' : sea === 2 ? '#8e8a3c' : '#4f9a3d'; c.fillStyle = bg; c.fillRect(0, 0, CW, CH);
    const X = x => MX + x * T, Y = y => OY + y * TH;
    // lawn pass (cleared tiles and paths)
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, gd = g.ground[i]; if (gd === 0) continue;
      const px = X(x), py = Y(y), base = LAWN[sea][(y & 1)], nz = (H(x, y, 1) - .5) * .08;
      c.fillStyle = nz > 0 ? lt(base, nz) : dk(base, -nz); c.fillRect(px, py, T + .5, TH + .5);
      if (gd === 2) { drawCobble(c, px + T * .04, py + TH * .06, T * .92, TH * .88, x * 31 + y * 17); continue; }
      c.strokeStyle = LAWN_TUFT[sea]; c.lineWidth = Math.max(1, T * .04); c.lineCap = 'round';
      for (let k = 0; k < 4; k++) { const tx = px + T * (.12 + H(x, y, 10 + k) * .76), ty = py + TH * (.25 + H(x, y, 20 + k) * .65), hh = T * (.07 + H(x, y, 30 + k) * .07); c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - hh * .4, ty - hh); c.moveTo(tx, ty); c.lineTo(tx + hh * .4, ty - hh * .9); c.moveTo(tx, ty); c.lineTo(tx, ty - hh * 1.15); c.stroke(); }
      if (sea === 0 && H(x, y, 40) < .22) { const fx = px + T * (.2 + H(x, y, 41) * .6), fy = py + TH * (.3 + H(x, y, 42) * .5); circ(c, fx, fy, T * .035, '#fff'); circ(c, fx, fy, T * .014, '#f2c500'); }
      if (sea === 3 && H(x, y, 43) < .35) ell(c, px + T * (.2 + H(x, y, 44) * .6), py + TH * (.3 + H(x, y, 45) * .5), T * .16, T * .06, '#fbfeff');
      if (sea === 2 && H(x, y, 46) < .3) ell(c, px + T * (.2 + H(x, y, 47) * .6), py + TH * (.3 + H(x, y, 48) * .5), T * .06, T * .035, H(x, y, 49) < .5 ? '#d9822b' : '#b5651d', H(x, y, 50) * 3);
      if (g.at[i] >= 0) {   // flowerbed under a plant
        ell(c, px + T / 2, py + TH * .62, T * .44, TH * .3, 'rgba(60,35,15,.55)'); ell(c, px + T / 2, py + TH * .6, T * .4, TH * .26, sea === 3 ? '#6b5b52' : '#6b4a2e'); ell(c, px + T / 2 - T * .08, py + TH * .55, T * .24, TH * .12, sea === 3 ? '#7d6c62' : '#7e5a3a');
        for (let k = 0; k < 5; k++) circ(c, px + T * (.2 + H(x, y, 60 + k) * .6), py + TH * (.45 + H(x, y, 70 + k) * .3), T * .015, '#4a3320');
      }
    }
    // hedge frame (left, right, top)
    const hedge = (x0, y0, w, h, vert) => {
      c.fillStyle = '#2d6a34'; c.fillRect(x0, y0, w, h);
      const n = Math.ceil((vert ? h : w) / (T * .3));
      for (let k = 0; k < n; k++) { const u = k * T * .3 + T * .15, hx = vert ? x0 + w / 2 + (H(k, 1, 1) - .5) * w * .3 : x0 + u, hy = vert ? y0 + u : y0 + h / 2 + (H(k, 2, 2) - .5) * h * .3; blob(c, hx, hy, Math.max(w, h) * .55 > T * .3 ? T * .3 : Math.max(w, h) * .6, mix('#3d8f3f', '#2a7a3a', H(k, 3, 3))); }
    };
    // jungle pass (blobs overlap the neighbours a little, that is the look)
    const jungleCols = ['#2a6234', '#2f6f3d', '#397f47', '#265a31'];
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (g.ground[i] !== 0) continue;
      const px = X(x), py = Y(y);
      c.fillStyle = '#1d4a26'; c.fillRect(px, py, T + .5, TH + .5);
      for (let k = 0; k < 6; k++) { const bx = px + T * (.1 + H(x, y, k) * .8), by = py + TH * (.25 + H(x, y, k + 9) * .65); blob(c, bx, by, T * (.2 + H(x, y, k + 18) * .14), mix(jungleCols[(k + x + y) % 4], sea === 2 ? '#8a6a20' : sea === 3 ? '#c9d8d8' : '#3fa04a', sea === 3 ? .35 : sea === 2 ? .25 : H(x, y, k + 27) * .2)); }
      c.strokeStyle = 'rgba(14,50,22,.55)'; c.lineWidth = Math.max(1, T * .03); c.lineCap = 'round';
      for (let k = 0; k < 1; k++) { c.beginPath(); c.moveTo(px + T * H(x, y, 50 + k), py + TH * .2); c.bezierCurveTo(px + T * .3, py + TH * .5, px + T * .7, py + TH * .4, px + T * H(x, y, 55 + k), py + TH * .95); c.stroke(); }
      if (H(x, y, 60) < .3) for (let k = 0; k < 3; k++) circ(c, px + T * (.2 + H(x, y, 61 + k) * .6), py + TH * (.3 + H(x, y, 65 + k) * .5), T * .035, sea === 2 ? '#e0701c' : '#d1344a');
    }
    // frame hedge and top wall
    hedge(0, 0, MX, CH - HH, true); hedge(CW - MX, 0, MX, CH - HH, true); hedge(0, 0, CW, OY, false);
    // zone fences and locked zones
    for (let zw = 3; zw >= 2; zw--) {
      const lastRow = zw === 3 ? 3 : 6, y1 = Y(lastRow + 1);
      if (wk < zw) {
        const top = zw === 3 ? OY : Y(4), bot = y1, grad = c.createLinearGradient(0, top, 0, bot); grad.addColorStop(0, 'rgba(8,20,24,.58)'); grad.addColorStop(1, 'rgba(8,20,24,.38)');
        c.fillStyle = grad; c.fillRect(MX, top, T * W, bot - top);
      }
      // picket fence between the zones
      const fy = y1 - 1; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(MX, fy + 2, T * W, 3);
      for (let k = 0; k < W * 3; k++) { const fx = MX + k * T / 3 + T * .05; c.fillStyle = wk < zw ? '#b99a68' : '#d8c397'; c.fillRect(fx, fy - TH * .22, T * .2, TH * .26); c.beginPath(); c.moveTo(fx, fy - TH * .22); c.lineTo(fx + T * .1, fy - TH * .32); c.lineTo(fx + T * .2, fy - TH * .22); c.fill(); }
      c.fillStyle = wk < zw ? '#9d7f50' : '#bba070'; c.fillRect(MX, fy - TH * .13, T * W, 2.5);
      if (wk < zw) {   // sign
        const cx = MX + T * W / 2, cy = (zw === 3 ? OY + (y1 - OY) / 2 : Y(4) + (y1 - Y(4)) / 2) - 2, tw = T * 3.4, th = T * .62;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(cx - tw / 2 + 2, cy - th / 2 + 3, tw, th); c.fillStyle = '#8a6238'; c.fillRect(cx - tw / 2, cy - th / 2, tw, th); c.fillStyle = '#a97a47'; c.fillRect(cx - tw / 2 + 2, cy - th / 2 + 2, tw - 4, th - 4);
        c.fillStyle = '#3b2412'; c.font = '700 ' + Math.floor(T * .3) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Opens in week ' + zw, cx, cy + 1); c.textBaseline = 'alphabetic';
        circ(c, cx - tw / 2 + 5, cy, 1.8, '#dcd0b0'); circ(c, cx + tw / 2 - 5, cy, 1.8, '#dcd0b0');
      }
    }
    // weeds and other marks on cleared ground
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = g.deco[i]; if (!d || g.ground[i] === 0) continue;
      const px = X(x), py = Y(y), cx = px + T / 2, cy = py + TH * .68;
      if (d === 1) { for (let k = 0; k < 7; k++) { const bx = cx + (k - 3) * T * .075, hh = T * (.2 + H(x, y, k) * .17), lean = (k - 3) * T * .05; c.strokeStyle = k % 2 ? '#3f8a2a' : '#2f6e22'; c.lineWidth = Math.max(1.5, T * .05); c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, cy + TH * .1); c.quadraticCurveTo(bx + lean * .3, cy - hh * .5, bx + lean, cy - hh); c.stroke(); } leaf(c, cx - T * .05, cy - T * .05, T * .22, -2.5, '#58a83a'); leaf(c, cx + T * .05, cy - T * .02, T * .22, -.6, '#4a9a32'); if (H(x, y, 80) < .5) circ(c, cx + T * .1, cy - T * .3, T * .04, '#ffe14d'); }
      else if (d === 2) for (let k = 0; k < 6; k++) { const lx = cx + (H(x, y, k) - .5) * T * .6, ly = cy + (H(x, y, k + 8) - .5) * TH * .5; leaf(c, lx, ly, T * .2, H(x, y, k + 16) * TAU, ['#d9822b', '#b5651d', '#c9a227', '#a0391e'][k % 4]); }
      else if (d === 3) { ell(c, cx, cy + TH * .06, T * .28, TH * .22, 'rgba(0,0,0,.25)'); ell(c, cx, cy, T * .26, TH * .2, '#6a4a2c'); ell(c, cx - T * .03, cy - 1, T * .18, TH * .12, '#2c1d10'); ell(c, cx - T * .1, cy - TH * .08, T * .08, TH * .04, '#8a6540'); }
      else if (d === 4) { for (const [dx, dy, r] of [[-.18, .06, .3], [.14, -.12, -.3], [-.05, -.3, .2]]) { ell(c, cx + dx * T, cy + dy * TH, T * .1, T * .055, '#5a4630', r); } c.fillStyle = '#ff8a80'; c.font = '700 ' + Math.floor(T * .34) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('?', cx, cy - TH * .35); }
    }
    drawHouse(c, g, sea);
  }
  function drawHouse(c, g, sea) {
    const T = V.T, TH = V.TH, top = V.OY + S.H * TH, CW = V.CW, CH = V.CH, hh = CH - top;
    c.fillStyle = LAWN[sea][0]; c.fillRect(0, top, CW, hh);
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, top, CW, 3);
    // wall
    const wx = CW * .08, ww = CW * .84, wy = top + hh * .36, wh = hh * .64;
    c.fillStyle = '#efe3c8'; c.fillRect(wx, wy, ww, wh); c.fillStyle = 'rgba(120,90,50,.1)'; for (let k = 0; k < 7; k++) c.fillRect(wx, wy + k * wh / 7, ww, 1);
    c.fillStyle = '#d4c5a4'; c.fillRect(wx, wy + wh - wh * .12, ww, wh * .12);
    // roof
    const ry = top + hh * .02; c.fillStyle = '#7a2e22'; c.beginPath(); c.moveTo(wx - T * .25, wy + 2); c.lineTo(wx + T * .55, ry); c.lineTo(wx + ww - T * .55, ry); c.lineTo(wx + ww + T * .25, wy + 2); c.closePath(); c.fill();
    c.save(); c.clip(); const rows = 4; for (let r = 0; r < rows; r++) { const yy = ry + (wy - ry) * (r / rows); c.fillStyle = r % 2 ? '#a8402f' : '#b64a37'; c.fillRect(wx - T * .3, yy, ww + T * .6, (wy - ry) / rows + 1); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; for (let k = 0; k < 24; k++) { const xx = wx - T * .3 + (k + (r % 2 ? .5 : 0)) * T * .45; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + (wy - ry) / rows); c.stroke(); } c.beginPath(); c.moveTo(wx - T * .3, yy); c.lineTo(wx + ww + T * .3, yy); c.stroke(); } c.restore();
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(wx - T * .25, wy, ww + T * .5, 3);
    c.fillStyle = '#8c8272'; c.fillRect(wx + ww * .78, ry - hh * .14, T * .34, hh * .2); c.fillStyle = '#6e6558'; c.fillRect(wx + ww * .78 - 2, ry - hh * .16, T * .34 + 4, 3);
    // windows
    for (const f of [.16, .3, .62, .76]) { const x0 = CW * f, w0 = CW * .07; if (f === .3 && false) continue; c.fillStyle = '#fff7e6'; c.fillRect(x0 - 2, wy + wh * .16 - 2, w0 + 4, wh * .46 + 4); const gr = c.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#bfe3f2'); gr.addColorStop(1, '#7fb4cf'); c.fillStyle = gr; c.fillRect(x0, wy + wh * .16, w0, wh * .46); c.fillStyle = '#fff7e6'; c.fillRect(x0 + w0 / 2 - 1, wy + wh * .16, 2, wh * .46); c.fillRect(x0, wy + wh * .38, w0, 2); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(x0 + 2, wy + wh * .16 + 2); c.lineTo(x0 + w0 * .4, wy + wh * .16 + 2); c.lineTo(x0 + 2, wy + wh * .16 + wh * .22); c.fill(); c.fillStyle = '#4a7a8c'; c.fillRect(x0 - 5, wy + wh * .16, 4, wh * .46); c.fillRect(x0 + w0 + 1, wy + wh * .16, 4, wh * .46); c.fillStyle = '#7b4a2a'; c.fillRect(x0 - 3, wy + wh * .66, w0 + 6, wh * .12); for (let k = 0; k < 4; k++) circ(c, x0 + w0 * (.1 + k * .27), wy + wh * .64, T * .07, ['#e63946', '#ffd23f', '#ff7eb6', '#fff'][k]); }
    // door
    const dx = CW * .5 - T * .35, dw = T * .7, dy = wy + wh * .12;
    c.fillStyle = '#d9cdb0'; c.fillRect(dx - 4, dy - 4, dw + 8, wh - wh * .12 + 4); c.fillStyle = '#6b3f1d'; c.beginPath(); c.moveTo(dx, wy + wh); c.lineTo(dx, dy + dw / 2); c.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); c.lineTo(dx + dw, wy + wh); c.closePath(); c.fill(); c.fillStyle = '#85542a'; c.fillRect(dx + 3, dy + dw * .6, dw / 2 - 4, wh - wh * .12 - dw * .45); c.fillRect(dx + dw / 2 + 1, dy + dw * .6, dw / 2 - 4, wh - wh * .12 - dw * .45); circ(c, dx + dw * .8, wy + wh * .58, 2, '#e6c25a');
    c.fillStyle = '#b9ae96'; c.fillRect(dx - T * .12, wy + wh - 4, dw + T * .24, 4); c.fillRect(dx - T * .2, wy + wh - 1, dw + T * .4, 3);
    circ(c, dx - T * .2, dy + T * .1, T * .06, '#ffe08a'); circ(c, dx + dw + T * .2, dy + T * .1, T * .06, '#ffe08a');
    // ivy
    for (let k = 0; k < 18; k++) { const iy = wy + (H(k, 1, 5) * wh * .9), ix = wx + (k % 2 ? T * .1 : ww - T * .1) + (H(k, 2, 5) - .5) * T * .2; leaf(c, ix, iy, T * .2, H(k, 3, 5) * TAU, k % 3 ? '#3f8a3a' : '#2f6e30'); }
    // front path to the door
    for (let k = 0; k < 3; k++) { ell(c, CW / 2, top + 2 + k * 3, T * .3, 2, 'rgba(0,0,0,0)'); }
  }
  // ---------- scene ----------
  function weatherAt(g) { let storm = false, frost = false; for (const e of g.ev) { if (e.k === 'storm' && g.tick >= e.at - 180 && g.tick < e.at + 180) storm = true; if (e.k === 'frost' && g.tick >= e.at && g.tick < e.at + 720) frost = true; } return { storm, frost }; }
  function ambient(c, g, time, sea, wx) {
    const CW = V.CW, CH = V.CH, T = V.T;
    if (wx.storm) { c.strokeStyle = 'rgba(190,210,235,.5)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 46; k++) { const u = (H(k, 1, 7) + time * (1.1 + H(k, 2, 7) * .5)) % 1; const x = H(k, 3, 7) * CW - u * 20, y = u * CH; c.moveTo(x, y); c.lineTo(x - 4, y + 12); } c.stroke(); }
    const N = sea === 3 ? 26 : sea === 0 ? 12 : sea === 2 ? 12 : 10;
    for (let k = 0; k < N; k++) {
      const sp = .04 + H(k, 1, 8) * .05, u = (H(k, 2, 8) + time * sp) % 1, ph = H(k, 3, 8) * TAU;
      if (sea === 3) { const x = (H(k, 4, 8) * CW + Math.sin(time * .8 + ph) * T * .3) % CW, y = u * CH; circ(c, x, y, Math.max(1, T * .025 * (1 + H(k, 5, 8))), 'rgba(255,255,255,.9)'); }
      else if (sea === 2) { const x = (H(k, 4, 8) * CW + u * T * 2 + Math.sin(time + ph) * T * .4) % CW, y = u * CH; c.save(); c.translate(x, y); c.rotate(time * (.6 + H(k, 6, 8)) + ph); leaf(c, 0, 0, T * .16, 0, ['#d9822b', '#b5651d', '#c9a227', '#a0391e'][k % 4]); c.restore(); }
      else if (sea === 0) { const x = (H(k, 4, 8) * CW + u * T * 2 + Math.sin(time * 1.2 + ph) * T * .3) % CW, y = u * CH; c.save(); c.translate(x, y); c.rotate(time + ph); ell(c, 0, 0, T * .05, T * .03, k % 2 ? 'rgba(255,214,230,.95)' : 'rgba(255,255,255,.9)'); c.restore(); }
      else { const x = H(k, 4, 8) * CW + Math.sin(time * .7 + ph) * T * .5, y = CH * (.3 + .6 * ((H(k, 5, 8) + time * .01) % 1)); const a = .35 + .35 * Math.sin(time * 2 + ph); circ(c, x, y, T * .03, 'rgba(255,240,170,' + a.toFixed(2) + ')'); }
    }
    if (sea === 1) for (let k = 0; k < 2; k++) {   // butterflies
      const t = time * .35 + k * 3.1, x = V.CW * (.5 + .38 * Math.sin(t * 1.3 + k)), y = V.OY + V.TH * S.H * (.45 + .3 * Math.sin(t * .9 + k * 2)), fl = Math.abs(Math.sin(time * 12 + k));
      c.save(); c.translate(x, y); ell(c, -T * .05 * fl - 1, 0, T * .07 * (.3 + fl), T * .06, k ? '#ff9ec4' : '#ffd23f', -.4); ell(c, T * .05 * fl + 1, 0, T * .07 * (.3 + fl), T * .06, k ? '#ff9ec4' : '#ffd23f', .4); c.fillStyle = '#333'; c.fillRect(-.7, -T * .05, 1.4, T * .1); c.restore();
    }
  }
  function tintFor(g) {
    const hr = Art.hour(g), sea = S.season(S.week(g));
    let a = 0, col = '20,30,80';
    if (hr < 5) a = .2; else if (hr < 7) { a = .2 * (7 - hr) / 2; col = '60,40,90'; } else if (hr > 21) a = .2; else if (hr > 19) { a = .2 * (hr - 19) / 2; col = '90,50,60'; }
    return { a, col, sea };
  }
  // opts: {time, sel, moveFrom, drag:{from,x,y,to,ok}, ghost:{i, kind, id}}
  Art.drawScene = function (c, g, o) {
    o = o || {}; const time = o.time || 0, T = V.T, TH = V.TH, OY = V.OY, MX = V.MX, W = S.W, Hh = S.H, CW = V.CW, CH = V.CH, sea = S.season(S.week(g));
    skin = Art.skin && Art.skin.ready() ? Art.skin : null;
    const key = groundKey(g) + (skin ? 'P' + (skin.key ? skin.key() : '') : 'C'); if (key !== gkey || !gcv) { renderGround(g); gkey = key; }
    c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); c.clearRect(0, 0, CW, CH);
    if (skin && skin.scene) { skin.scene(c, g, o, { V, S, gcv, weatherAt, tintFor, drawFx }); return; }   // the painted looks draw the whole scene themselves
    c.drawImage(gcv, 0, 0, CW, CH);
    const sel = o.sel, wx = weatherAt(g);
    // selection ring under the plants
    const ring = (i, col, pulse) => { const x = i % W, y = Math.floor(i / W), px = MX + x * T, py = OY + y * TH, a = pulse ? .55 + .35 * Math.sin(time * 5) : .95; c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = 2.5; c.beginPath(); c.roundRect ? c.roundRect(px + 2, py + 2, T - 4, TH - 4, 6) : c.rect(px + 2, py + 2, T - 4, TH - 4); c.stroke(); c.fillStyle = col; c.globalAlpha = a * .15; c.fill(); c.globalAlpha = 1; };
    if (sel != null && sel >= 0) ring(sel, '#ffffff', true);
    if (o.moveFrom != null) ring(o.moveFrom, '#fbbf24', true);
    if (o.drag && o.drag.to >= 0) ring(o.drag.to, o.drag.ok ? '#7dffcf' : '#ff6a6a', false);
    // plants and buildings sorted by their foot row
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, fx = MX + x * T + T / 2, fy = OY + y * TH + TH * .9;
      if (g.sv[i]) drawStruct(c, g.sv[i], fx, OY + y * TH + TH * .96, T, time);
      const p = S.plantAt(g, i); if (!p) continue;
      const d = S.PL[p.t], f8 = Math.min(8, Math.floor(8 * Math.min(1, p.g / d.gt))), wl = !!p.w, v = (x * 3 + y * 5 + p.t) & 3, s = sprite(d, f8, wl, v);
      const carried = o.drag && o.drag.from === i && o.drag.active;
      c.save(); c.translate(fx, fy); if (carried) c.globalAlpha = .3;
      const swK = (wl ? .02 : d.k === 't' ? .012 : d.k === 'b' ? .008 : .035) * Math.sin(time * (d.k === 't' ? 1.1 : 1.7) + x * .8 + y * .5 + (wx.storm ? time * 3 : 0)) * (wx.storm ? 2.6 : 1);
      c.transform(1, 0, swK, 1, 0, 0); c.drawImage(s.cv, -s.ox, -s.oy, s.w, s.h); c.restore();
      if (carried) continue;
      if (p.pz === S.week(g)) Art.rosette(c, fx - T * .3, fy - T * .22, T * .15);
      // status badge: one per plant, small
      const bx = fx + T * .27, by = fy - T * (d.k === 't' ? 1.25 : d.k === 'b' ? .75 : .7), r = T * .1;
      if (wl) { circ(c, bx, by, r * 1.25, '#fff'); circ(c, bx, by, r, '#e05a4f'); c.fillStyle = '#fff'; c.font = '800 ' + Math.floor(T * .2) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', bx, by + .5); c.textBaseline = 'alphabetic'; }
      else if (p.g < d.gt && p.wet <= d.wet / 2) { circ(c, bx, by, r * 1.3, 'rgba(255,255,255,.9)'); c.fillStyle = '#2f8ee0'; c.beginPath(); c.moveTo(bx, by - r * 1.05); c.quadraticCurveTo(bx + r * .95, by + r * .1, bx, by + r * .85); c.quadraticCurveTo(bx - r * .95, by + r * .1, bx, by - r * 1.05); c.fill(); }
      else if (p.yd > 0) { const pulse = 1 + .08 * Math.sin(time * 4 + x); circ(c, bx, by, r * 1.3 * pulse, '#fff6d0'); circ(c, bx, by, r * 1.05 * pulse, '#f5b400'); c.fillStyle = '#6a4200'; c.font = '800 ' + Math.floor(T * .17) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.yd, bx, by + .5); c.textBaseline = 'alphabetic'; }
    }
    // ghost (mouse hover with a brush)
    if (o.ghost && o.ghost.i >= 0) {
      const gi = o.ghost.i, x = gi % W, y = Math.floor(gi / W), fx = MX + x * T + T / 2, fy = OY + y * TH + TH * .9;
      c.globalAlpha = .55; if (o.ghost.plant != null) { const d = S.PL[o.ghost.plant], s = sprite(d, 8, false, 1); c.drawImage(s.cv, fx - s.ox, fy - s.oy, s.w, s.h); } else if (o.ghost.struct) drawStruct(c, o.ghost.struct, fx, OY + y * TH + TH * .96, T, time); c.globalAlpha = 1;
    }
    // carried plant follows the finger
    if (o.drag && o.drag.active) { const p = g.pl[g.at[o.drag.from]]; if (p) { const d = S.PL[p.t], s = sprite(d, Math.min(8, Math.floor(8 * Math.min(1, p.g / d.gt))), !!p.w, 1); c.globalAlpha = .9; c.drawImage(s.cv, o.drag.x - s.ox, o.drag.y - s.oy * .9, s.w, s.h); c.globalAlpha = 1; } }
    if (g.dog) { const u = (g.tick % 900) / 900, a = u < .5 ? u * 2 : 2 - u * 2, px = CW * (.12 + .76 * a), dir = u < .5 ? 1 : -1; drawDog(c, px, CH - T * .12, T * .8, time, dir); }
    ambient(c, g, time, sea, wx);
    // season, daylight, weather tints
    const tn = tintFor(g);
    c.fillStyle = ['rgba(120,255,140,.04)', 'rgba(255,230,90,.05)', 'rgba(255,140,40,.1)', 'rgba(190,225,255,.14)'][sea]; c.fillRect(0, 0, CW, CH);
    if (tn.a > 0) { c.fillStyle = 'rgba(' + tn.col + ',' + tn.a.toFixed(3) + ')'; c.fillRect(0, 0, CW, CH); }
    if (g.droughtUntil > g.tick && !S.hasStruct(g, 1)) { c.fillStyle = 'rgba(255,200,60,.12)'; c.fillRect(0, 0, CW, CH); }
    if (wx.storm) { c.fillStyle = 'rgba(30,40,70,.28)'; c.fillRect(0, 0, CW, CH); }
    if (wx.frost) { const gr = c.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * .35, CW / 2, CH / 2, Math.max(CW, CH) * .75); gr.addColorStop(0, 'rgba(220,240,255,0)'); gr.addColorStop(1, 'rgba(220,240,255,.4)'); c.fillStyle = gr; c.fillRect(0, 0, CW, CH); }
    const vg = c.createRadialGradient(CW / 2, CH * .45, Math.min(CW, CH) * .45, CW / 2, CH * .45, Math.max(CW, CH) * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = vg; c.fillRect(0, 0, CW, CH);
    drawFx(c);
  };

  // ---------- particles (screen effects for taps) ----------
  const fxs = [];
  Art.fx = function (type, x, y, text) {
    const T = V.T, add = o => fxs.push(Object.assign({ x, y, vx: 0, vy: 0, t: 0, life: 1, g: 0, type, r: T * .05, col: '#fff' }, o));
    if (type === 'coin') add({ text, vy: -T * 1.1, life: 1.1, col: '#ffd23f' });
    for (let k = 0; k < (type === 'drop' ? 8 : type === 'dust' ? 9 : type === 'spark' ? 10 : type === 'leaf' ? 7 : type === 'pop' ? 12 : 0); k++) {
      const a = Math.random() * TAU, sp = T * (.4 + Math.random() * .9);
      if (type === 'drop') add({ x: x + (Math.random() - .5) * T * .5, y: y - T * .5, vx: (Math.random() - .5) * T * .3, vy: T * (.6 + Math.random() * .8), g: T * 2.5, life: .45 + Math.random() * .2, col: '#6ec1ff', r: T * .04 });
      else if (type === 'dust') add({ vx: Math.cos(a) * sp * .6, vy: Math.sin(a) * sp * .4 - T * .3, g: T * 1.2, life: .5 + Math.random() * .3, col: k % 2 ? '#8a6a44' : '#4c8a35', r: T * (.04 + Math.random() * .04) });
      else if (type === 'spark') add({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - T * .4, g: T * 1.5, life: .55 + Math.random() * .3, col: k % 2 ? '#fff6a0' : '#ffd23f', r: T * .04 });
      else if (type === 'leaf') add({ vx: Math.cos(a) * sp * .8, vy: -Math.abs(Math.sin(a)) * sp, g: T * 2, life: .6 + Math.random() * .3, col: k % 2 ? '#4aa244' : '#6dc65a', r: T * .06 });
      else if (type === 'pop') add({ vx: Math.cos(a) * sp * 1.2, vy: Math.sin(a) * sp * 1.2 - T * .5, g: T * 1.6, life: .7 + Math.random() * .4, col: ['#ff7eb6', '#ffd23f', '#7dffcf', '#5ff3ff'][k % 4], r: T * .05 });
    }
    if (fxs.length > 160) fxs.splice(0, fxs.length - 160);
  };
  Art.fxStep = function (dt) { for (let i = fxs.length - 1; i >= 0; i--) { const p = fxs[i]; p.t += dt; if (p.t >= p.life) { fxs.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.type === 'coin') p.vy *= .94; } };
  Art.drawFx = drawFx;
  Art.fxOff = false;                               // the asset sheet draws boards without the tap effects
  function drawFx(c) {
    if (Art.fxOff) return;
    for (const p of fxs) {
      const a = clamp(1 - p.t / p.life, 0, 1);
      if (p.type === 'coin') { c.globalAlpha = Math.min(1, a * 1.6); c.font = '800 ' + Math.floor(V.T * .38) + 'px system-ui'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(80,45,0,.85)'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.col; c.fillText(p.text, p.x, p.y); }
      else { c.globalAlpha = Math.min(1, a * 1.5); circ(c, p.x, p.y, p.r, p.col); }
    }
    c.globalAlpha = 1;
  }

  // the rosette of a prize plant
  Art.rosette = function (c, x, y, r) {
    c.fillStyle = '#2f7fd0'; c.beginPath(); c.moveTo(x - r * .55, y + r * .4); c.lineTo(x - r * .85, y + r * 1.9); c.lineTo(x, y + r * 1.4); c.lineTo(x + r * .85, y + r * 1.9); c.lineTo(x + r * .55, y + r * .4); c.fill();
    circ(c, x, y, r * 1.12, '#0b2b50'); circ(c, x, y, r, '#4aa6ff'); circ(c, x, y, r * .68, '#fff'); circ(c, x, y, r * .36, '#f5b400');
  };
  Art.weather = g => weatherAt(g);
  Art.shift = 0;                                    // minutes added to the garden clock for the light only
  Art.hour = g => ((g.tick + Art.shift) % 1440) / 60;
  Art.init = function (sim) { S = sim; };
  Art.setView = function (v) { const k = V.T + '|' + V.dpr; Object.assign(V, v); if (k !== V.T + '|' + V.dpr) { cache.clear(); } gkey = ''; };
  Art.view = V;
  Art.pick = (x, y) => (skin && skin.pick ? skin.pick(x, y) : -1);   // a tap on a tree crown or building picture (painted looks)
  root.Art = Art;
})(window);
