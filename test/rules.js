// Rule checks: node test/rules.js
'use strict';
const S = require('../sim.js'), fs = require('fs'), path = require('path');
const { W, H, PL, PI, WEEK, DAY } = S;
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL ' + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const run = (g, k) => { for (let i = 0; i < k; i++) S.tick(g); };
const A = (g, a) => S.act(g, a);
const fresh = (o) => S.newGame(Object.assign({ seed: 42 }, o));
function put(g, id, x, y) { const e = S.apply(g, { t: 'plant', p: PI[id], x, y }); if (e) throw new Error('put ' + id + ' ' + x + ',' + y + ': ' + e); }
function clean(g) { g.deco.fill(0); }
function mature(g) { for (const p of g.pl) { p.g = PL[p.t].gt; p.w = 0; } }
function cash(g) { g.coins = 99999; }

// --- exports and constants
for (const k of ['VERSION', 'CODE', 'DT', 'newGame', 'tick', 'act', 'apply', 'score', 'encodeReplay', 'decodeReplay', 'newReplay', 'replayTick', 'hash', 'mulberry32']) ok(k in S, 'export ' + k);
ok(/^[A-Z]{2,3}\d+$/.test(S.CODE) && S.CODE !== 'CS8' && S.CODE !== 'SC6' && S.CODE !== 'ST2', 'replay code prefix is unique');
ok(!/Math\.(random|pow|hypot|sin|cos|tan|atan2?|exp|log)\b|Date\.now|performance\.now/.test(fs.readFileSync(path.join(__dirname, '../sim.js'), 'utf8').replace(/^.*seed.*$/gm, '')), 'no forbidden calls in sim.js');

// --- start state
{
  const g = fresh();
  eq([g.coins, g.pours, g.tick, g.pl.length, g.over, g.finished], [S.TUNE.startCoins, S.TUNE.startPours, 0, 0, false, false], 'start state');
  let soil = 0, jungle = 0; for (let i = 0; i < S.N; i++) g.ground[i] === 1 ? soil++ : jungle++;
  eq([soil, jungle], [36, 63], 'front garden is soil, the rest is jungle');
  ok(g.deco.some(d => d === 1), 'a few weeds at the start');
  eq(g.themes[3], 'aunt', 'week 4 is the aunt contest');
  eq(S.score(g), 0, 'no score at the start');
}

// --- actions: validation, no change on errors
{
  const g = fresh(); clean(g); const h0 = S.hash(g);
  for (const a of [{ t: 'plant', p: 0, x: 0, y: 0 }, { t: 'plant', p: 999, x: 0, y: 9 }, { t: 'plant', p: PI.boxwood, x: 0, y: 9 }, { t: 'clear', x: 0, y: 9 }, { t: 'clear', x: 0, y: 5 }, { t: 'weed', x: 0, y: 9 }, { t: 'water', x: 0, y: 9 }, { t: 'harvestall' }, { t: 'remove', x: 0, y: 9 }, { t: 'build', b: 1, x: 0, y: 9 }, { t: 'dog' }, { t: 'zap' }, null, { t: 'plant', p: 0, x: -1, y: 99 }])
    ok(S.apply(g, a, 0) !== '', 'rejected: ' + JSON.stringify(a));
  eq(S.hash(g), h0, 'rejected actions change nothing');
  eq(g.log.length, 0, 'rejected actions are not logged');
  g.coins = 3; ok(/Costs/.test(S.apply(g, { t: 'plant', p: PI.tulip, x: 0, y: 9 })), 'cannot afford');
  g.coins = 100; ok(S.apply(g, { t: 'plant', p: PI.poppy, x: 0, y: 9 }) === '', 'plant a poppy'); eq(g.coins, 96, 'poppy costs 4');
  ok(S.apply(g, { t: 'plant', p: PI.poppy, x: 0, y: 9 }) === 'Occupied', 'tile taken');
  ok(S.apply(g, { t: 'move', fx: 0, fy: 9, x: 1, y: 9 }) === '' && g.at[9 * W + 1] >= 0 && g.at[9 * W] < 0, 'moving is free');
  eq(g.coins, 96, 'move costs nothing');
  ok(S.apply(g, { t: 'remove', x: 1, y: 9 }) === '' && g.pl.length === 0 && g.coins === 98, 'removing refunds half');
  ok(S.apply(g, { t: 'path', x: 2, y: 9 }) === '' && g.ground[9 * W + 2] === 2, 'path'); ok(/path/i.test(S.apply(g, { t: 'plant', p: 0, x: 2, y: 9 })), 'no planting on a path');
  ok(S.apply(g, { t: 'path', x: 2, y: 9 }) === '' && g.ground[9 * W + 2] === 1, 'path can be taken up');
  g.deco[9 * W + 3] = 1; ok(/Clear/.test(S.apply(g, { t: 'plant', p: 0, x: 3, y: 9 })), 'weeds block planting'); ok(S.apply(g, { t: 'weed', x: 3, y: 9 }) === '' && g.deco[9 * W + 3] === 0, 'weed pulled');
}

// --- time gates: weeks, zones, pages, buildings
{
  const g = fresh(); clean(g); cash(g);
  ok(/week 2/.test(S.apply(g, { t: 'clear', x: 0, y: 5 })), 'middle zone opens in week 2'); ok(/week 2/.test(S.apply(g, { t: 'plant', p: PI.rose, x: 0, y: 9 })) || /Opens in week/.test(S.unlocked(g, PL[PI.rose])), 'bushes open later');
  ok(S.unlocked(g, PL[PI.lavender]) !== '', 'lavender needs notebook page 2');
  ok(/week 2/.test(S.apply(g, { t: 'build', b: 1, x: 0, y: 9 })), 'pond opens in week 2');
  run(g, WEEK); clean(g);
  eq(S.week(g), 2, 'week 2 after 7 days');
  ok(S.apply(g, { t: 'clear', x: 0, y: 5 }) === '' && g.ground[5 * W] === 1, 'zone 2 clearable in week 2'); ok(/week 3/.test(S.apply(g, { t: 'clear', x: 0, y: 1 })), 'zone 3 not yet');
  ok(S.apply(g, { t: 'build', b: 1, x: 0, y: 9 }) === '', 'pond built'); ok(/already/.test(S.apply(g, { t: 'build', b: 1, x: 1, y: 9 })), 'only one pond');
  ok(S.apply(g, { t: 'plant', p: PI.lotus, x: 5, y: 9 }) !== '', 'lotus not before week 4'); 
  // cost of clearing rises
  const c0 = S.clearCost(g); A(g, { t: 'clear', x: 1, y: 5 }); ok(S.clearCost(g) > c0, 'clearing gets dearer');
  // pages
  const q = fresh(); q.deco[7 * W] = 1; q.weeded = 13; A(q, { t: 'weed', x: 0, y: 7 }); eq(q.pages, 2, 'second page found after 14 weeds'); ok(S.unlocked(q, PL[PI.lavender]) === '', 'lavender unlocked by page 2');
}

// --- growth, water, harvest
{
  const g = fresh(); clean(g); cash(g); put(g, 'poppy', 0, 9); const p = g.pl[0];
  run(g, 500); eq(p.g, 0, 'a dry plant does not grow');
  g.pours = 10; ok(A(g, { t: 'water', x: 0, y: 9 }) === '', 'pour'); eq(g.pours, 9, 'a pour costs one charge');
  run(g, 100); eq(p.g, 100, 'wet plant grows one per minute');
  ok(/Still wet/.test(A(g, { t: 'water', x: 0, y: 9 })), 'no double watering'); run(g, 140); ok(p.wet === 0 && p.g === 240 - 0 || p.g <= 240, 'water runs out');
  p.g = PL[p.t].gt; run(g, PL[p.t].ye); ok(p.yd >= 1, 'a mature plant produces'); const c = g.coins; eq(A(g, { t: 'harvest', x: 0, y: 9 }), '', 'harvest'); ok(g.coins > c && p.yd === 0, 'harvest pays');
  run(g, PL[p.t].ye * 10); eq(p.yd, S.TUNE.yieldCap, 'yield is capped, so check-ins matter');
  clean(g); g.pours = 0; put(g, 'daisy', 1, 9); ok(/empty/.test(A(g, { t: 'waterall' })), 'empty can'); 
  const g2 = fresh(); g2.pours = 0; run(g2, 20); eq(g2.pours, 1, 'the can refills'); const g3 = fresh(); run(g3, 20 * 100); eq(g3.pours, S.POURCAP, 'the can holds up to 12 hours of refills');
}

// --- judging
{
  const g = fresh(); g.tick = WEEK; clean(g); cash(g); g.themes[1] = 'warm'; mature(g);
  eq(S.judge(g).total <= 20, true, 'an empty garden scores very low');
  // formal, warm, layered row: trees north, bushes, flowers south, mirrored
  const lay = [['poppy', 'marigold', 'tulip', 'sunflower', 'tulip', 'sunflower', 'tulip', 'marigold', 'poppy']];
  for (let x = 0; x < W; x++) { put(g, lay[0][x], x, 10); put(g, 'rose', x, 9); }
  mature(g); const a = S.judge(g);
  ok(a.crit.theme >= 70 && a.crit.harmony >= 60, 'warm garden is on theme and harmonious: ' + JSON.stringify(a.crit));
  g.themes[1] = 'cool'; const b = S.judge(g); ok(b.crit.theme < a.crit.theme, 'the same garden fails a cool theme');
  g.themes[1] = 'formal'; ok(S.judge(g).crit.theme >= 70, 'a mirrored garden is formal');
  // layering: tall in front of low is worse than tall behind
  const h1 = fresh(), h2 = fresh(); h1.tick = h2.tick = WEEK; clean(h1); clean(h2); cash(h1); cash(h2);
  for (let x = 0; x < 4; x++) { put(h1, 'sunflower', x, 8); put(h1, 'daisy', x, 9); put(h2, 'daisy', x, 8); put(h2, 'sunflower', x, 9); }
  mature(h1); mature(h2); ok(S.judge(h1).crit.layers > S.judge(h2).crit.layers, 'tall behind, low in front scores higher');
  // harmony: complementary beats a rainbow
  const r1 = fresh(), r2 = fresh(); r1.tick = r2.tick = WEEK; r1.pages = r2.pages = 2; clean(r1); clean(r2); cash(r1); cash(r2);
  ['sunflower', 'lavender', 'sunflower', 'lavender', 'sunflower', 'lavender'].forEach((id, i) => { put(r1, id, i, 9); }); ['poppy', 'sunflower', 'bluebell', 'tulip', 'lavender', 'marigold'].forEach((id, i) => { put(r2, id, i, 9); });
  mature(r1); mature(r2); ok(S.judge(r1).crit.harmony > S.judge(r2).crit.harmony, 'yellow and purple (opposites) beat a rainbow');
  // neighbours
  const n1 = fresh(), n2 = fresh(); n1.tick = n2.tick = WEEK; n1.pages = n2.pages = 2; clean(n1); clean(n2); cash(n1); cash(n2);
  put(n1, 'rose', 0, 9); put(n1, 'lavender', 1, 9); put(n1, 'boxwood', 2, 9); put(n2, 'rose', 0, 9); put(n2, 'marigold', 1, 9); put(n2, 'rose', 2, 9);
  mature(n1); mature(n2); ok(S.judge(n1).crit.nbr > S.judge(n2).crit.nbr, 'friends beat foes');
  // tidiness
  const t1 = fresh(); clean(t1); cash(t1); for (let x = 0; x < W; x++) put(t1, 'daisy', x, 10); mature(t1); const t0 = S.judge(t1).crit.tidy; t1.deco[70] = 1; t1.deco[71] = 1; ok(S.judge(t1).crit.tidy < t0, 'weeds cost tidiness'); ok(t0 >= 60, 'clean garden is tidy');
  // young plants count less than grown ones, wilted ones hurt
  const y = fresh(); clean(y); cash(y); put(y, 'poppy', 0, 9); put(y, 'poppy', 1, 9); const young = S.judge(y).fill; mature(y); ok(S.judge(y).fill > young, 'grown plants fill the garden more'); y.pl[0].w = 1; ok(S.judge(y).crit.tidy < 100, 'a wilted plant hurts tidiness');
  eq(S.judge(g).J.length, 3, 'three judges'); ok(S.judge(g).J.every(v => v >= 0 && v <= 100 && Number.isInteger(v)), 'judge scores are whole numbers 0..100');
}

// --- weekly contest, season events, finale
{
  const g = fresh(); clean(g);
  const w1 = S.warnings(g); eq(w1.length, 0, 'no warning on day 1');
  run(g, 2 * DAY + 10 * 60 - 700); eq(S.warnings(g).map(e => e.k), ['snails'], 'snails are announced 12 hours ahead');
  run(g, 700 + 1); eq(S.warnings(g).length, 0, 'warning ends when it hits');
  run(g, WEEK - g.tick); eq(g.res.length, 1, 'contest after week 1'); eq([g.res[0].w, g.res[0].name], [1, 'Village show'], 'contest named'); ok(g.res[0].rank >= 1 && g.res[0].rank <= 5, 'rank 1..5'); ok(g.coins >= S.TUNE.startCoins + S.RANK_COINS[4], 'prize paid');
  run(g, WEEK); eq(g.res.length, 2, 'contest after week 2'); eq(S.week(g), 3, 'week counter');
  run(g, 2 * WEEK); eq(g.res.length, 4, 'four contests'); eq(g.finished, true, 'the aunt contest ends the run'); eq(g.res[3].name, "The aunt's contest", 'finale named');
  const s = S.score(g); ok(s > 0, 'score counts contests'); run(g, WEEK); eq(g.res.length, 5, 'contests go on after the finale'); eq(S.score(g), s, 'but the score does not grow');
  ok(g.finishScore === s, 'finish score is stored');
}
{
  // a storm wilts tall plants, a hedge shelters them, wilted plants recover with water
  const g = fresh(); clean(g); cash(g); run(g, WEEK); clean(g); cash(g);
  put(g, 'rose', 1, 9); put(g, 'rose', 5, 9); put(g, 'boxwood', 6, 9); mature(g);
  const ev = g.ev.find(e => e.k === 'storm'); run(g, ev.at - g.tick - 1); const w0 = g.pl.filter(p => p.w).length; run(g, 2);
  const wilted = g.pl.filter(p => p.w); ok(wilted.length >= 1, 'the storm wilts something'); ok(!g.pl.find(p => p.t === PI.boxwood).w, 'boxwood is not blown over'); ok(!wilted.some(p => p.x === 5), 'a plant next to the hedge is sheltered');
  const p = wilted[0]; eq(A(g, { t: 'water', x: p.x, y: p.y }), '', 'water revives'); eq(p.w, 0, 'revived');
  ok(g.pl.length === 3, 'nothing is lost');
}
{
  // sabotage: trampled tiles give a clue once, a dog gives it for free
  const g = fresh(); cash(g); run(g, 2 * WEEK); clean(g);
  const ev = g.ev.find(e => e.k === 'sabotage'); run(g, ev.at - g.tick + 1);
  const tr = []; for (let i = 0; i < S.N; i++) if (g.deco[i] === 4) tr.push(i); ok(tr.length >= 1, 'trampled soil after the night visit');
  eq(g.clues, 0, 'no clue yet'); A(g, { t: 'weed', x: tr[0] % W, y: Math.floor(tr[0] / W) }); eq(g.clues, 1, 'repairing it finds a clue'); if (tr[1] != null) { A(g, { t: 'weed', x: tr[1] % W, y: Math.floor(tr[1] / W) }); eq(g.clues, 1, 'one clue per night visit'); }
  const d = fresh(); cash(d); run(d, 2 * WEEK); eq(A(d, { t: 'dog' }), '', 'buy a dog in week 3'); const ev2 = d.ev.find(e => e.k === 'sabotage'); run(d, ev2.at - d.tick + 1); eq(d.clues, 1, 'the dog finds the clue'); let any = 0; for (let i = 0; i < S.N; i++) if (d.deco[i] === 4) any++; eq(any, 0, 'the dog keeps the visitor off');
}
{
  // drought: slower can without a pond
  const g = fresh(); cash(g); run(g, WEEK); const ev = g.ev.find(e => e.k === 'drought'); run(g, ev.at - g.tick + 1); ok(g.droughtUntil > g.tick, 'drought active'); g.pours = 0; run(g, 60); eq(g.pours, 1, 'can refills at a third of the speed');
  const p = fresh(); cash(p); run(p, WEEK); clean(p); A(p, { t: 'build', b: 1, x: 8, y: 10 }); run(p, ev.at - p.tick + 1); p.pours = 0; run(p, 60); eq(p.pours, 3, 'a pond ends the drought effect');
}
{
  // finale reveal needs 2 clues
  const g = fresh(); g.clues = 2; run(g, 4 * WEEK); eq(g.solved, true, 'mystery solved with clues'); const h = fresh(); run(h, 4 * WEEK); eq(h.solved, false, 'not solved without clues'); eq(S.score(g) - S.TUNE.solveBonus, g.res.reduce((s, r) => s + r.total + r.bonus, 0), 'score = contests + ranks + mystery bonus');
}

// --- determinism, replay, hash
{
  const bot = seed => { const g = S.newGame({ seed, difficulty: 'hard', name: 'Test' }); for (let t = 0; t < WEEK * 4 + 100; t++) { if (t % 400 === 0) { for (let i = 0; i < S.N; i++) { const x = i % W, y = (i / W) | 0; if (g.deco[i]) A(g, { t: 'weed', x, y }); else if (g.ground[i] === 0 && S.week(g) >= S.ZONE_WEEK(y) && g.coins > 120) A(g, { t: 'clear', x, y }); else if (g.ground[i] === 1 && g.at[i] < 0 && !g.sv[i]) A(g, { t: 'plant', p: (x * 3 + y + t / 400) % 7 | 0, x, y }); } A(g, { t: 'waterall' }); A(g, { t: 'harvestall' }); } S.tick(g); } return g; };
  const g = bot(7), g2 = bot(7); eq(S.hash(g), S.hash(g2), 'same inputs give the same state'); ok(S.hash(bot(8)) !== S.hash(g), 'another seed differs');
  const code = S.encodeReplay(g, 'Test'); ok(/^CU3\.[0-9a-z]+\.\d\d\.[0-9a-z]+\.Test\./.test(code) && !/\s/.test(code), 'replay code looks right (' + code.length + ' chars, ' + g.log.length + ' actions)');
  const rp = S.decodeReplay(code); ok(rp && rp.end === g.tick && rp.acts.length === g.log.length && rp.name === 'Test' && rp.difficulty === 'hard', 'code decodes');
  const r = S.newReplay(rp); let k = 0; while (S.replayTick(r) && k++ < 1e6) {} eq(S.hash(r.g), S.hash(g), 'replay reaches the identical state'); eq(S.score(r.g), S.score(g), 'and the same score');
  eq(S.decodeReplay(' ' + code.slice(0, 40) + '\n' + code.slice(40) + ' ') !== null, true, 'spaces and line breaks from a chat are ignored');
  for (const bad of ['', 'hello', 'CS8.abc.def', 'CU4.1.00.5.x.', 'SC6.1.2.3.4.5', 'CU0.1.00.5.x.', 'CU1.zz.99.1.x.', 'CU1.1.00.5.x.q,0,c.1', 'CU1.1.00.5.x.5,0,z.1.1']) { let e = null; try { e = S.decodeReplayWhy(bad); } catch (x) { e = 'threw'; } ok(e && e.err, 'bad code rejected without throwing: ' + bad.slice(0, 20)); }
  ok(/another game/.test(S.decodeReplayWhy('CS8.x.y.z').err) && /older/.test(S.decodeReplayWhy('CU0.1.00.5.x.').err), 'foreign and old codes are named');
  // a save in the middle: the replay of a code made mid game continues identically
  const m = S.newGame({ seed: 5 }); run(m, 3000); A(m, { t: 'waterall' }); A(m, { t: 'plant', p: 0, x: 0, y: 9 }); run(m, 77);
  const rr = S.newReplay(S.decodeReplay(S.encodeReplay(m, 'X'))); while (S.replayTick(rr)) {} eq(S.hash(rr.g), S.hash(m), 'a mid game save restores the state'); run(m, 5000); run(rr.g, 5000); eq(S.hash(rr.g), S.hash(m), 'and continues in step');
  // hash is sensitive
  clean(m); cash(m); if (!m.pl.length) put(m, 'poppy', 4, 9); const h0 = S.hash(m); m.pl[0].wet += 1; ok(S.hash(m) !== h0, 'hash sees plant water'); const h1 = S.hash(m); m.deco[3] ^= 1; ok(S.hash(m) !== h1, 'hash sees tiles'); const h2 = S.hash(m); m.rs ^= 1; ok(S.hash(m) !== h2, 'hash sees the rng');
}

// --- rules 1 gardens go on for ever: frozen in weeks 1, 2, 3, 4 and 7 with the first version of the game, loaded with this one
{
  const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'gardens/rules1.json'), 'utf8')); eq(all.map(f => f.now.week), [1, 2, 3, 4, 7], 'frozen gardens from different weeks');
  const now = g => ({ hash: S.hash(g), tick: g.tick, week: S.week(g), coins: g.coins, plants: g.pl.length, score: S.score(g), pages: g.pages, judge: S.judge(g).total, theme: S.themeOf(g, S.week(g)), ranks: g.res.map(r => r.total + '#' + r.rank).join(' ') });
  for (const f of all) {
    const rp = S.decodeReplay(f.code), r = S.newReplay(rp); while (S.replayTick(r)) {} const g = r.g; eq([rp.rules, g.rules], [1, 1], 'keeps its rules');
    eq(now(g), f.now, 'same plants, coins, week, score'); eq(S.encodeReplay(g, g.name), f.code, 'and is saved again as the same code');
    ok(/Unknown/.test(S.apply(g, { t: 'feed', x: 0, y: 9 })) && !S.marketOpen(g), 'no market in an old garden');
    for (let t = 0; t < 3 * WEEK; t++) { if (t % 480 === 0) { A(g, { t: 'waterall' }); A(g, { t: 'harvestall' }); } S.tick(g); } eq(now(g), f.later, 'three weeks later it is still the same garden');
  }
}
// --- rules 2: themes that can be met, three kinds, no first place without the theme, the market
{
  const kinds = { warm: p => [0, 1, 2, 7].includes(p.hue), cool: p => [4, 5, 6, -2].includes(p.hue), tall: p => p.k !== 'f', bloom: p => p.k === 'f' }; let low = 0;
  for (let s = 1; s <= 2000; s++) { const g = S.newGame({ seed: s * 31 }); for (let w = 1; w <= 4; w++) { const k = kinds[S.themeOf(g, w)] || (() => true); if (PL.filter(p => p.wk <= w && !p.rare && !p.pg && k(p)).length < 3) low++; } if (new Set(g.themes).size !== 7) low++; }
  eq(low, 0, 'over 2000 gardens every theme has three kinds or more open in its week');
  const g = fresh(); clean(g); cash(g); g.themes[0] = 'warm'; for (let x = 0; x < W; x++) put(g, 'poppy', x, 10); mature(g); const a = S.judge(g).th; for (let x = 0; x < 3; x++) { put(g, 'marigold', x, 9); put(g, 'sunflower', x, 8); } mature(g); eq([a, S.judge(g).th], [40, 100], 'one kind alone is 40 %, three kinds the full theme');
  g.themes[0] = 'cool'; ok(S.judge(g).offTheme, 'far from the theme'); let first = 0, off = 0; for (let k = 0; k < 60; k++) { const h = fresh({ seed: k, difficulty: 'relaxed' }); clean(h); cash(h); h.themes[0] = 'cool'; for (let y = 8; y < 11; y++) for (let x = 0; x < W; x++) put(h, y === 8 ? 'sunflower' : y === 9 ? 'marigold' : 'poppy', x, y); h.tick = WEEK - 1; h.ev = []; mature(h); clean(h); S.tick(h); const r = h.res[0]; if (r.rank === 1) first++; if (r.off) off++; }
  eq(first, 0, 'never first without the theme'); ok(off > 0, 'and the result says why (' + off + ' of 60)');
  const m = fresh(); clean(m); cash(m); m.themes[0] = 'warm'; put(m, 'poppy', 0, 9); put(m, 'daisy', 1, 9); put(m, 'tulip', 2, 9); mature(m); const F = x => S.act(m, { t: 'feed', x, y: 9 });
  ok(/day 4/.test(F(0)), 'no market before day 4'); m.tick = 3 * DAY; m.pl[2].g = 5; ok(/grown/.test(F(2)), 'only grown plants'); const j0 = S.judge(m), c0 = m.coins; eq([F(0), F(1)], ['', ''], 'feed two'); ok(/already/.test(F(0)), 'once a week');
  eq(c0 - m.coins, 10 + 20, 'the second one is dearer'); eq(S.judge(m).prize, 2 + 1, 'two points on theme, one off theme'); ok(S.judge(m).total > j0.total, 'the judges see it');
  const r = S.newReplay(S.decodeReplay(S.encodeReplay(m, 'x'))); ok(r.rp.acts.length === 2 && r.rp.rules === 3, 'market moves are in the code'); m.ev = []; run(m, 4 * DAY); eq([m.fed, S.judge(m).prize], [0, 0], 'a new week starts without prize plants');
}

// --- rules 2 gardens go on as they were
for (const f of JSON.parse(fs.readFileSync(path.join(__dirname, 'gardens/rules2.json'), 'utf8'))) {
  const now = g => ({ hash: S.hash(g), tick: g.tick, week: S.week(g), coins: g.coins, plants: g.pl.length, score: S.score(g), pages: g.pages, judge: S.judge(g).total, theme: S.themeOf(g, S.week(g)), ranks: g.res.map(r => r.total + '#' + r.rank).join(' ') });
  const rp = S.decodeReplay(f.code), r = S.newReplay(rp); while (S.replayTick(r)) {} const g = r.g; eq([rp.rules, g.rules, now(g)], [2, 2, f.now], 'rules 2 garden is the same');
  ok(/Unknown/.test(S.apply(g, { t: 'stall' })), 'no offers of the day in a rules 2 garden');
  for (let t = 0; t < 2 * WEEK; t++) { if (t % 480 === 0) { A(g, { t: 'waterall' }); A(g, { t: 'harvestall' }); } S.tick(g); } eq(now(g), f.later, 'and two weeks later too');
}
// --- rules 3: the wish of a judge, the offer of the day, swapping two plants
{
  const g = fresh({ seed: 8 }); ok(g.wish === null, 'no wish in week 1'); clean(g); cash(g); g.tick = WEEK - 1; g.ev = []; S.tick(g);
  ok(g.wish && PL[g.wish.p].wk <= 2 && PL[g.wish.p].k !== 't' && g.wish.n >= 2, 'week 2 has a wish that can be grown');
  ok(!S.wishMet(g) && S.judge(g).noWish, 'not met in an empty garden'); for (let x = 0; x < g.wish.n; x++) put(g, PL[g.wish.p].id, x, 9); mature(g); ok(S.wishMet(g) && !S.judge(g).noWish, 'met with the plants grown');
  ok(/day 4/.test(S.apply(g, { t: 'stall' })), 'no offer before day 4'); g.tick = WEEK + 3 * DAY; const j = S.judge(g).bonus, c = g.coins; eq([S.act(g, { t: 'stall' }), S.stallOf(g)], ['', 0], 'buy the offer'); eq([c - g.coins, S.judge(g).bonus - j], [100, 2], 'price and points'); ok(/already/.test(S.apply(g, { t: 'stall' })), 'once a day'); g.tick += DAY; ok(S.apply(g, { t: 'stall' }) === '', 'another one next day');
  put(g, 'poppy', 0, 10); put(g, 'daisy', 1, 10); eq(S.act(g, { t: 'swap', fx: 0, fy: 10, x: 1, y: 10 }), '', 'swap'); eq([S.plantAt(g, S.ix(0, 10)).t, S.plantAt(g, S.ix(1, 10)).t], [PI.daisy, PI.poppy], 'places changed'); ok(S.apply(g, { t: 'swap', fx: 0, fy: 10, x: 8, y: 8 }) !== '', 'needs two plants');
  eq(S.decodeReplay(S.encodeReplay(g, 'x')).acts.map(a => a[2].t), ['stall', 'swap'], 'new moves are in the code');
}

// --- the hash sees what a night visit left behind
{
  const g = fresh(); g.sab.push({ tiles: [70], got: false }); const h = S.hash(g); g.sab[0].got = true; ok(S.hash(g) !== h, 'hash sees a used clue');
}
// --- nothing bought and given back ever earns coins or keeps a free thing
{
  const g = fresh(); clean(g); cash(g); g.tick = 3 * WEEK; g.pages = 2; let c = g.coins;
  const loop = (name, make, undo) => { for (let k = 0; k < 20; k++) { ok(!S.apply(g, make), name + ' bought'); ok(!S.apply(g, undo), name + ' given back'); } ok(g.coins < c && g.pl.length === 0 && g.sv.every(v => !v) && !g.ground.includes(2), name + ': no gain, nothing left over'); c = g.coins; };
  for (const p of PL.filter(p => !p.rare)) loop(p.id, { t: 'plant', p: p.i, x: 0, y: 9 }, { t: 'remove', x: 0, y: 9 });
  for (const b of [1, 2, 3]) loop(S.STRUCT[b].id, { t: 'build', b, x: 0, y: 9 }, { t: 'remove', x: 0, y: 9 });
  loop('path', { t: 'path', x: 0, y: 9 }, { t: 'path', x: 0, y: 9 }); loop('path taken up', { t: 'path', x: 0, y: 9 }, { t: 'remove', x: 0, y: 9 });
}
// --- the demo scene of the page builds with these rules and is the same every time
{
  const D = require('../demo.js'); eq(S.hash(D.scene(S)), S.hash(D.scene(S)), 'demo scene is the same every time'); const g = D.scene(S);
  ok(g.pl.length > 40 && g.pl.every(p => g.at[p.y * W + p.x] >= 0 && !g.sv[p.y * W + p.x]), 'demo scene: every plant on its own tile');
  for (const w of [1, 6]) ok(S.judge(D.specimen(S, w)).J.length === 3, 'specimen board ' + w); for (const l of D.LIGHTS) ok(S.judge(D.lit(S, l)).J.length === 3, 'light board ' + l[0]);
}

// --- every difficulty runs the month
for (const d of Object.keys(S.DIFFICULTY)) { const g = S.newGame({ seed: 3, difficulty: d }); run(g, 4 * WEEK + 1); ok(g.finished && g.res.length === 4, d + ': month runs'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'all ' + n + ' checks pass');
process.exit(fail ? 1 : 0);
