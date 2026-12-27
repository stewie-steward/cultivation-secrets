// Bot gardeners for test/balance.js. garden(S, plan, o) plays four weeks with rules o.rules and returns the game.
//   single    one kind of flower everywhere                         careless  every 16 hours, plants anything anywhere, forgets half of the weeds
//   tidy      three visits a day, warm rows from tall to low, never looks at the theme
//   theme     the same visits, but plants what the theme of the week asks for and replaces what does not fit
'use strict';
module.exports = function garden(S, plan, o) {
  const { W, H, PL, PI } = S, g = S.newGame({ seed: o.seed, difficulty: o.difficulty || 'normal', rules: o.rules });
  let q = o.seed % 2147483646 + 1; const rnd = n => (q = q * 48271 % 2147483647) % n;
  const every = plan === 'careless' ? 960 : 480, open = id => !S.unlocked(g, PL[PI[id]]);
  // rows from the back to the front; per theme: trees, bushes, tall flowers, low flowers
  const PAL = {
    warm: [['cherry', 'maple'], ['rose', 'azalea', 'forsythia'], ['sunflower'], ['marigold', 'poppy', 'tulip']], cool: [['birch'], ['hydrangea', 'lilac'], ['daisy'], ['bluebell', 'lavender', 'daisy']],
    formal: [['cherry', 'maple'], ['rose', 'azalea', 'forsythia'], ['sunflower'], ['marigold', 'poppy', 'tulip']], tall: [['cherry', 'maple', 'oak'], ['rose', 'azalea', 'boxwood'], ['azalea', 'rose'], ['marigold', 'poppy', 'tulip']],
    bloom: [['cherry'], ['rose'], ['sunflower'], ['marigold', 'poppy', 'tulip']], cottage: [['cherry', 'birch', 'maple'], ['rose', 'hydrangea', 'boxwood', 'azalea'], ['sunflower', 'daisy'], ['marigold', 'daisy', 'bluebell', 'tulip', 'poppy']]
  }; PAL.aunt = PAL.cottage;
  const want = (x, y) => {
    if (plan === 'single') return 'poppy';
    const th = plan === 'theme' ? S.themeOf(g, S.week(g)) : 'warm', p = PAL[th], mix = th === 'cottage' || th === 'aunt', m = Math.abs(x - 4);
    const list = (y <= 3 ? p[0] : y <= 6 ? p[1] : y === 7 ? p[2] : p[3]).filter(open), l = list.length ? list : p[3].filter(open);
    return l[(mix ? m + y : y) % l.length];
  };
  for (let t = 0; t < S.WEEK * 4 + 3; t++) {
    if (t % every === 0) {
      for (let i = 0; i < S.N; i++) if (g.deco[i] && (plan !== 'careless' || rnd(2))) S.act(g, { t: 'weed', x: i % W, y: Math.floor(i / W) });
      S.act(g, { t: 'harvestall' }); S.act(g, { t: 'waterall' });
      if (plan === 'theme' || plan === 'tidy') { for (const b of [1, 2]) if (S.week(g) >= S.STRUCT[b].wk && !S.hasStruct(g, b) && g.coins > S.STRUCT[b].cost + 60) for (const x of [8, 0]) S.act(g, { t: 'build', b, x, y: 10 }); }
      if (plan === 'careless') {
        for (let k = 0; k < 14; k++) { const l = PL.filter(p => !S.unlocked(g, p) && p.cost <= g.coins); if (l.length) S.act(g, { t: 'plant', p: l[rnd(l.length)].i, x: rnd(W), y: rnd(H) }); S.act(g, { t: 'clear', x: rnd(W), y: rnd(H) }); }
      } else for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
        const i = y * W + x, late = S.day(g) % 7 >= 4;
        if (g.ground[i] === 0 && S.week(g) >= S.ZONE_WEEK(y) && g.coins > 60 + S.clearCost(g) && !late) S.act(g, { t: 'clear', x, y });
        if (g.ground[i] !== 1 || g.sv[i] || g.deco[i]) continue;
        const id = want(x, y), p = PL[PI[id]], now = S.plantAt(g, i);
        if (plan === 'theme' && now && g.wish && now.t === g.wish.p) continue;
        if (now && now.t !== p.i && plan === 'theme' && !late && !S.suits(g, S.themeOf(g, S.week(g)), now) && g.coins >= p.cost + 10) S.act(g, { t: 'remove', x, y });
        if (g.at[i] < 0 && g.coins >= p.cost + 10) S.act(g, { t: 'plant', p: p.i, x, y });
      }
      // rules 3: the judge's wish (grown in its own corner, over whatever stands there) and the offer of the day
      if (plan === 'theme' && g.wish) { for (let y = H - 1, n = g.pl.filter(p => p.t === g.wish.p).length; y >= 4 && n < g.wish.n; y--) for (let x = 0; x < W && n < g.wish.n; x++) { const now = S.plantAt(g, y * W + x); if (now && now.t === g.wish.p) continue; if (now && g.coins >= PL[g.wish.p].cost) S.act(g, { t: 'remove', x, y }); if (!S.act(g, { t: 'plant', p: g.wish.p, x, y })) n++; } }
      if (g.rules >= 3 && S.marketOpen(g) && (plan === 'theme' || plan === 'tidy') && g.coins >= S.stallCost(g) + 40) S.act(g, { t: 'stall' });
      // the market: prize feed on plants that suit the theme
      if (S.MARKET && g.rules >= 2 && S.marketOpen(g) && (plan === 'theme' || plan === 'tidy')) {
        const th = S.themeOf(g, S.week(g)), seen = {}, l = g.pl.filter(p => !p.w && p.g >= PL[p.t].gt && p.pz !== S.week(g)); if (plan === 'theme') l.sort((a, b) => S.suits(g, th, b) - S.suits(g, th, a));
        for (const p of l) { if (g.fed >= S.MARKET.count || g.coins < S.feedCost(g)) break; if (seen[p.t] && th !== 'warm' && th !== 'cool' && Object.keys(seen).length < 5 && l.some(z => !seen[z.t])) continue; seen[p.t] = 1; S.act(g, { t: 'feed', x: p.x, y: p.y }); }
      }
    }
    S.tick(g);
    if (o.look) o.look(g);
  }
  return g;
};
