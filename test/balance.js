// Bot gardeners (bots.js): node test/balance.js [gardens]   asserts that the theme matters, that following it pays, and that money has a use.
'use strict';
const S = require('../sim.js'), garden = require('./bots.js'), N = +process.argv[2] || 30, PLANS = ['careless', 'single', 'tidy', 'theme'];
const pc = v => Math.round(v * 100 / N) + '%'; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const R = {};
for (const rules of [1, 2, 3]) for (const d of rules === 1 ? ['normal'] : ['relaxed', 'normal', 'hard']) for (const plan of PLANS) {
  const o = { first: [0, 0, 0, 0], top3: [0, 0, 0, 0], points: [0, 0, 0, 0], coins: [0, 0, 0, 0], off: 0, score: 0 };
  for (let k = 1; k <= N; k++) {
    const g = garden(S, plan, { seed: k * 977, difficulty: d, rules, look: h => { if (h.tick % S.WEEK === S.WEEK - 1 && h.tick < S.WEEK * 4) o.coins[Math.floor(h.tick / S.WEEK)] += h.coins / N; } });
    o.score += S.score(g) / N; g.res.slice(0, 4).forEach((r, i) => { o.first[i] += r.rank === 1; o.top3[i] += r.rank <= 3; o.points[i] += r.total / N; if (r.rank === 1 && r.crit.theme < 30) o.off++; });
  }
  R[rules + d + plan] = o; console.log(('rules ' + rules + ' ' + d).padEnd(16), plan.padEnd(9), 'first place', o.first.map(v => pc(v).padStart(5)).join(''), ' top 3', o.top3.map(v => pc(v).padStart(5)).join(''), ' points', o.points.map(v => String(Math.round(v)).padStart(3)).join(''), ' coins left', o.coins.map(v => String(Math.round(v)).padStart(4)).join(''), ' score', Math.round(o.score));
}
const n = R['3normaltheme'];
ok(R['3normalsingle'].first[0] <= N / 4, 'one kind of flower wins at most a quarter of the first contests');
ok(Object.keys(R).filter(k => k[0] !== '1').every(k => R[k].off === 0), 'nobody wins with a theme under 30');
ok(n.first[0] >= N * .8 && n.top3[1] >= N * .9, 'a simple gardener who follows the theme does well from the start');
ok(n.score > R['3normaltidy'].score + 40 && R['3normaltidy'].score > R['3normalcareless'].score + 40, 'theme beats tidy, tidy beats careless');
ok(n.coins[3] < 200, 'money is used up at the end of the month (' + Math.round(n.coins[3]) + ' coins)');
process.exit(fail ? 1 : 0);
