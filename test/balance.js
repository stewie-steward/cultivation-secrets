// Bot players: a casual one (checks in 3 times a day) and a keen one (6 times). Prints the contest results; asserts the month is finishable and that effort pays.
'use strict';
const S = require('../sim.js'), { W, H, PL, PI } = S;
function bot(seed, perDay, diff, pal) {
  const g = S.newGame({ seed, difficulty: diff || 'normal' }), every = Math.floor(S.DAY / perDay);
  const rows = y => y <= 3 ? ['t', 'b'] : y <= 6 ? ['b', 'f'] : ['f'];
  const prefer = pal || ['poppy', 'marigold', 'sunflower', 'tulip', 'forsythia', 'rose', 'azalea', 'maple', 'cherry', 'birch', 'boxwood', 'daisy'];
  for (let t = 0; t < S.WEEK * 4 + 3; t++) {
    if (t % every === 0) {
      for (let i = 0; i < S.N; i++) if (g.deco[i]) S.act(g, { t: 'weed', x: i % W, y: Math.floor(i / W) });
      S.act(g, { t: 'harvestall' }); S.act(g, { t: 'waterall' });
      if (g.pours < 1) {}
      if (S.week(g) >= 2 && !S.hasStruct(g, 1) && g.coins > 140) S.act(g, { t: 'build', b: 1, x: 8, y: 10 });
      // plant in free soil, back rows first; clear jungle when affordable and the zone is open
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (g.ground[i] === 0 && S.week(g) >= S.ZONE_WEEK(y) && g.coins > 60 + S.clearCost(g)) { if (!S.act(g, { t: 'clear', x, y })) {} }
        if (g.ground[i] === 1 && g.at[i] < 0 && !g.sv[i] && !g.deco[i]) {
          const kinds = rows(y);
          const opts = prefer.map(id => PL[PI[id]]).filter(p => kinds.indexOf(p.k) >= 0 && !S.unlocked(g, p) && p.cost <= g.coins - 10);
          if (opts.length) { const p = opts[(x * 7 + y * 3 + g.tick) % opts.length]; S.act(g, { t: 'plant', p: p.i, x, y }); }
        }
      }
    }
    S.tick(g);
  }
  return g;
}
const out = [];
for (const [name, pd, d] of [['casual', 3, 'normal'], ['keen', 6, 'normal'], ['casual relaxed', 3, 'relaxed'], ['keen hard', 6, 'hard']]) {
  const rs = [], sc = [], cn = [];
  for (let s = 1; s <= 5; s++) { const g = bot(s * 977, pd, d); rs.push(g.res.map(r => r.total + '#' + r.rank).join(' ')); sc.push(S.score(g)); cn.push(g.coins + '/' + g.pl.length + 'pl/' + g.pages + 'pg'); }
  out.push({ name, avg: Math.round(sc.reduce((a, b) => a + b, 0) / sc.length), sc, rs, cn });
  console.log(name.padEnd(16), 'avg score', out[out.length - 1].avg, 'scores', sc.join(','), '\n   ', rs.join('\n    '), '\n   coins/plants', cn.join(' | '));
}
const [cas, keen] = out;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
ok(cas.avg > 60, 'a casual player scores something (' + cas.avg + ')');
ok(out[1].avg >= out[0].avg, 'checking in more often does not score less');
process.exit(fail ? 1 : 0);
