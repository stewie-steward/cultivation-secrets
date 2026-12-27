/* Cultivation Secrets: rules. No DOM, no clock: the game is a function of (options, seed, ordered actions with tick numbers).
   One tick = one minute of garden time. The page feeds ticks (real time or quick pace), the rules never look at a clock. */
(function (root) {
  'use strict';
  // Two sets of rules live side by side: every garden keeps the rules it was started with (g.rules), in its save, its replay code and its contests.
  // A garden runs for weeks, so new rules are only for new gardens; everything marked `g.rules >= 2` leaves older gardens untouched, down to the last random number.
  const RULES = 3, VERSION = 'rules 3', CODE = 'CU3';
  const W = 9, H = 11, N = W * H, DT = 1;          // DT: tick length in garden minutes (the page maps it to real time)
  const DAY = 1440, WEEK = 10080, WARN = 720, POURCAP = 36, FINALE = 4;
  const DIFFICULTY = { relaxed: 0, normal: 1, hard: 2 };
  const PACES = { real: 0, quick: 1 };
  // rows 7..10 are the front garden (soil from the start), 4..6 can be cleared from week 2, 0..3 from week 3
  const ZONE_WEEK = y => y >= 7 ? 1 : y >= 4 ? 2 : 3;
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const CONTESTS = ['Village show', 'County show', 'Regional cup', "The aunt's contest"];
  const HUES = ['red', 'orange', 'yellow', 'lime', 'cyan', 'blue', 'purple', 'pink'];   // wheel of 8, opposite = +4
  const WARM = { 0: 1, 1: 1, 2: 1, 7: 1 }, COOL = { 4: 1, 5: 1, 6: 1 };

  // kind f flower (h1/h2), b bush (h2), t tree (h3). hue -1 foliage, -2 white. gt growth minutes, wet minutes one pour keeps it growing,
  // ye minutes per harvest portion, yv coins per portion, wk week it opens, pg notebook page needed, need building needed
  const PL = [
    ['poppy', 'Poppy', 'f', 1, 0, 4, 150, 240, 360, 1, 1, 0, '', '#e63946'],
    ['marigold', 'Marigold', 'f', 1, 1, 4, 180, 240, 360, 1, 1, 0, '', '#f4a41c'],
    ['daisy', 'Daisy', 'f', 1, -2, 3, 120, 240, 300, 1, 1, 0, '', '#f7f7f2'],
    ['tulip', 'Tulip', 'f', 1, 7, 5, 200, 240, 360, 1, 1, 0, '', '#ff7eb6'],
    ['bluebell', 'Bluebell', 'f', 1, 5, 5, 200, 240, 360, 1, 1, 0, '', '#5b7cfa'],
    ['sunflower', 'Sunflower', 'f', 2, 2, 8, 240, 300, 420, 2, 1, 0, '', '#ffd23f'],
    ['lavender', 'Lavender', 'f', 1, 6, 6, 220, 240, 360, 1, 1, 2, '', '#9b6bd6'],
    ['boxwood', 'Boxwood', 'b', 2, -1, 15, 480, 480, 720, 3, 2, 0, '', '#2f7d3a'],
    ['rose', 'Rose', 'b', 2, 0, 20, 600, 480, 720, 5, 2, 0, '', '#c1121f'],
    ['hydrangea', 'Hydrangea', 'b', 2, 5, 22, 600, 480, 720, 5, 2, 0, '', '#4a6cf7'],
    ['lilac', 'Lilac', 'b', 2, 6, 22, 660, 480, 720, 5, 2, 0, '', '#a56bd6'],
    ['forsythia', 'Forsythia', 'b', 2, 2, 18, 540, 480, 720, 4, 2, 0, '', '#f2c500'],
    ['azalea', 'Azalea', 'b', 2, 7, 20, 600, 480, 720, 5, 2, 0, '', '#f06aa8'],
    ['birch', 'Birch', 't', 3, -2, 60, 2400, 720, 1440, 12, 3, 0, '', '#e8e6df'],
    ['maple', 'Maple', 't', 3, 1, 70, 3000, 720, 1440, 14, 3, 0, '', '#e36414'],
    ['cherry', 'Cherry', 't', 3, 7, 80, 3000, 720, 1440, 15, 3, 0, '', '#ff9ec4'],
    ['oak', 'Oak', 't', 3, -1, 60, 3600, 720, 1440, 14, 3, 0, '', '#3c6e2f'],
    ['orchid', 'Orchid', 'f', 1, 6, 40, 360, 480, 720, 10, 4, 0, 'greenhouse', '#c77dff'],
    ['bluerose', 'Blue rose', 'b', 2, 5, 90, 900, 480, 720, 16, 4, 0, 'greenhouse', '#3a86ff'],
    ['lotus', 'Golden lotus', 'f', 1, 2, 70, 480, 480, 720, 14, 4, 0, 'pond', '#ffbe0b']
  ].map((a, i) => ({ i, id: a[0], n: a[1], k: a[2], h: a[3], hue: a[4], cost: a[5], gt: a[6], wet: a[7], ye: Math.floor(a[8] * 5 / 2), yv: a[9], wk: a[10], pg: a[11], need: a[12], col: a[13], rare: a[12] !== '' }));
  const PI = {}; for (const p of PL) PI[p.id] = p.i;
  const NOTSEE = {};   // evergreen: frost does not touch them
  for (const id of ['boxwood', 'oak']) NOTSEE[PI[id]] = 1;
  // neighbours: friends (+1) and foes (-1), symmetric
  const REL = []; for (let i = 0; i < PL.length; i++) REL.push(new Array(PL.length).fill(0));
  const rel = (a, b, v) => { REL[PI[a]][PI[b]] = v; REL[PI[b]][PI[a]] = v; };
  [['rose', 'lavender'], ['rose', 'boxwood'], ['tulip', 'daisy'], ['poppy', 'daisy'], ['bluebell', 'hydrangea'], ['sunflower', 'marigold'], ['lilac', 'birch'], ['cherry', 'tulip'],
   ['oak', 'bluebell'], ['hydrangea', 'boxwood'], ['maple', 'oak'], ['forsythia', 'daisy'], ['azalea', 'cherry'], ['lavender', 'marigold'], ['orchid', 'bluerose'], ['lotus', 'orchid'], ['birch', 'bluebell']].forEach(p => rel(p[0], p[1], 1));
  [['rose', 'marigold'], ['sunflower', 'lavender'], ['poppy', 'tulip'], ['maple', 'cherry'], ['oak', 'hydrangea'], ['sunflower', 'tulip'], ['forsythia', 'lilac'], ['lilac', 'azalea'], ['birch', 'rose'], ['oak', 'sunflower'], ['poppy', 'bluebell']].forEach(p => rel(p[0], p[1], -1));

  const STRUCT = [null, { id: 'pond', n: 'Pond', cost: 60, wk: 2 }, { id: 'pavilion', n: 'Pavilion', cost: 120, wk: 3 }, { id: 'greenhouse', n: 'Greenhouse', cost: 150, wk: 4 }];
  const DOG = { cost: 40, wk: 3 };
  const PATH_COST = 2;
  const THEMES = [
    { id: 'warm', n: 'Warm colours', d: 'Reds, oranges, yellows and pinks only.', d2: 'Red, orange, yellow and pink. Three kinds or more.' },
    { id: 'cool', n: 'Cool and white', d: 'Blues, purples and white blooms.', d2: 'Blue, purple and white. Three kinds or more.' },
    { id: 'formal', n: 'Formal symmetry', d: 'The left half mirrors the right half.', d2: 'Left mirrors right. Three kinds or more.' },
    { id: 'cottage', n: 'Cottage variety', d: 'Many different species.', d2: 'Many different kinds of plants.' },
    { id: 'tall', n: 'Towering heights', d: 'Trees and big bushes.', d2: 'Trees and bushes. Three kinds or more.' },
    { id: 'bloom', n: 'A sea of flowers', d: 'Mostly flowers.', d2: 'Mostly flowers, of three kinds or more.' },
    { id: 'aunt', n: "The aunt's signature", d: 'Variety, but in a symmetrical layout.', d2: 'Many kinds, left mirrors right.' }
  ];
  // notebook pages turn up while weeding (counted in weeds pulled; clearing a jungle tile counts 3)
  const PAGES = [
    [4, 'Page 1', 'The first lines are smudged: "He never understood plants, but he understood me. Keep the key under the third flowerpot."'],
    [14, 'Page 2', 'Lavender seeds are taped to this page. "Lavender loves roses and hates the shade of a sunflower." Lavender is unlocked.'],
    [28, 'Page 3', '"Judges look at height first. Tall at the back, short in front, always. A bed that steps down toward the path wins half the points."'],
    [46, 'Page 4', '"Colour: keep to neighbours on the wheel, or take exact opposites. Yellow and purple, orange and blue. Never everything at once."'],
    [68, 'Page 5', '"Weeds are not the enemy, they are the clock. Pull them at breakfast and at supper and the garden will forgive almost anything."'],
    [95, 'Page 6', '"Fenwick has won the county show four years running. His gardener is up before dawn. I am beginning to wonder why."'],
    [128, 'Page 7', '"Boxwood hedges stop the storm winds. Marigolds drive off the snails. A pond saves a garden in a dry summer."'],
    [165, 'Page 8', '"Someone trampled my asters in the night. Muddy boots, size ten, and a smell of cigars."'],
    [210, 'Page 9', '"A dog is worth three locks. I will get one when the autumn comes."'],
    [260, 'Page 10', '"If anything happens to me, the garden is yours, my dear unknown nephew or niece. Win the cup for me."'],
    [320, 'Page 11', '"The greenhouse holds the rarest of them all. Frost never gets in. Neither does Fenwick."'],
    [390, 'Page 12', '"I always knew who it was. It was never about the flowers. Look for the one who loses most when I win."']
  ];
  const CULPRIT = 'Mr. Fenwick\'s gardener';
  const EV = {   // [kind, day 0..6, hour]
    1: [['snails', 2, 10], ['surge', 4, 8]],
    2: [['drought', 1, 8], ['storm', 4, 16]],
    3: [['leaves', 1, 8], ['moles', 3, 9], ['sabotage', 5, 7]],
    4: [['frost', 2, 6], ['sabotage', 4, 7], ['rival', 5, 8]]
  };
  const EVN = { snails: 'Snails are coming for the young flowers (marigolds keep them off)', surge: 'A weed surge is coming', drought: 'A drought starts: plants dry out faster, the can refills slowly (a pond helps)',
    storm: 'A storm will hit the tall plants (a boxwood hedge next to them shelters them)', leaves: 'The autumn leaves fall', moles: 'Moles are digging (a dog keeps them away)',
    sabotage: 'Somebody is sneaking around the garden at night (a dog catches the scent)', frost: 'A hard frost is coming (the greenhouse and evergreens are safe)', rival: 'The rival is planning something big for the contest' };
  const RIVAL_BASE = [58, 66, 74, 82];
  // rules 2: the theme counts more, without it there is no first place, and the market brings prize feed on days 4 to 7 of each week
  const RIVAL_BASE2 = [67, 74, 82, 85], THEME_MIN = 30;
  const MARKET = { day: 3, step: 10, top: 4, count: 5 };          // feed number n of a week costs step x min(week, top) x n; the best `count` prize plants bring points
  // rules 3: from week 2 one judge wishes for a plant that the garden does not have yet (without it there is no first place), and the market has a
  // different offer on each of days 4 to 7 (more points for this contest); the other gardeners are a little better for it
  const WISH = { f: 4, b: 2 }, RIVAL_UP = 2;
  const STALL = [{ id: 'mulch', n: 'Bark mulch' }, { id: 'bunting', n: 'Bunting' }, { id: 'urns', n: 'Stone urns' }, { id: 'tea', n: "Judges' tea" }], STALL_POINTS = 2, STALL_PRICE = 50;
  const FIRST = ['warm', 'formal', 'cottage'];                    // themes that make sense with the flowers of week 1
  const RANK_COINS = [80, 50, 30, 10, 10], RANK_BONUS = [20, 10, 5, 0, 0];
  const TUNE = { startCoins: 70, startPours: 24, pourEvery: 20, weedEvery: 30, weedDen: [60, 100, 90, 160], clearBase: 8, clearStep: 2, clearMax: 70, yieldCap: 3, solveClues: 2, solveBonus: 15, clueCoins: 10 };

  // ---------- rng (state is one integer, so the state can be hashed) ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rnd(g) {
    g.rs = (g.rs + 0x6D2B79F5) | 0;
    let t = Math.imul(g.rs ^ (g.rs >>> 15), 1 | g.rs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const ri = (g, n) => Math.floor(rnd(g) * n);

  // ---------- helpers ----------
  const ix = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const week = g => Math.floor(g.tick / WEEK) + 1;
  const season = w => (w - 1) % 4;
  const day = g => Math.floor(g.tick / DAY);
  const secs = g => g.tick * 60;
  function neigh(x, y, r) { const o = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && inb(x + dx, y + dy)) o.push(ix(x + dx, y + dy)); return o; }
  const plantAt = (g, i) => g.at[i] >= 0 ? g.pl[g.at[i]] : null;
  function reindex(g) { g.at.fill(-1); g.pl.forEach((p, k) => { g.at[ix(p.x, p.y)] = k; }); }
  function hasNear(g, x, y, r, test) { for (const i of neigh(x, y, r)) if (test(i)) return true; return false; }
  const structNear = (g, x, y, r, sid) => hasNear(g, x, y, r, i => g.sv[i] === sid);
  const hasStruct = (g, sid) => g.sv.indexOf(sid) >= 0;

  function newGame(o) {
    o = o || {};
    const seed = (o.seed != null ? o.seed : Math.floor(Math.random() * 4294967295)) >>> 0;   // Math.random only picks a default seed
    const difficulty = DIFFICULTY[o.difficulty] != null ? o.difficulty : 'normal', pace = PACES[o.pace] != null ? o.pace : 'real';
    const g = { seed, difficulty, pace, dm: DIFFICULTY[difficulty], rules: o.rules === 1 || o.rules === 2 ? o.rules : RULES, rs: seed ^ 0x5bd1e995, tick: 0, over: false, finished: false, name: o.name || 'Gardener',
      coins: TUNE.startCoins, pours: TUNE.startPours, ground: new Array(N).fill(0), deco: new Array(N).fill(0), sv: new Array(N).fill(0), at: new Array(N).fill(-1), pl: [],
      cleared: 0, weeded: 0, pages: 0, dog: false, clues: 0, fed: 0, sab: [], ev: [], droughtUntil: 0, rivalBoost: 0, themes: [], res: [], log: [], finishScore: 0, solved: false, rare: 0 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.ground[ix(x, y)] = ZONE_WEEK(y) === 1 ? 1 : 0;
    // start state: a few weeds in the front garden, so the first minute is a clear first thing to do
    for (let k = 0; k < 10; k++) { const i = ix(ri(g, W), 7 + ri(g, 4)); if (g.ground[i] === 1) g.deco[i] = 1; }
    // theme order is seeded; the finale is always the aunt's theme
    const ids = THEMES.filter(t => t.id !== 'aunt').map(t => t.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = ri(g, i + 1), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    if (g.rules >= 2 && FIRST.indexOf(ids[0]) < 0) { const j = ids.findIndex(t => FIRST.indexOf(t) >= 0), t = ids[0]; ids[0] = ids[j]; ids[j] = t; }      // week 1 has flowers only
    g.themes = ids.slice(0, 3).concat(['aunt']).concat(ids.slice(3));
    if (g.rules >= 3) { g.wish = null; g.stall = []; }
    scheduleWeek(g, 1);
    return g;
  }
  function themeOf(g, w) { return w <= FINALE ? g.themes[w - 1] : g.themes[4 + ((w - FINALE - 1) % (g.themes.length - 4))] || 'cottage'; }

  function scheduleWeek(g, w) {
    const tab = EV[((w - 1) % 4) + 1];
    for (const e of tab) {
      const kind = (w > FINALE && (e[0] === 'sabotage' || e[0] === 'rival')) ? 'surge' : e[0];
      g.ev.push({ k: kind, at: (w - 1) * WEEK + e[1] * DAY + e[2] * 60, w });
    }
    g.ev.sort((a, b) => a.at - b.at);
    if (g.rules >= 3 && w >= 2) g.wish = pickWish(g, w);
  }
  // the wish: a plant that is open this week and that the garden has least of (a tree would not be grown in time)
  function pickWish(g, w) {
    const th = themeOf(g, w), have = t => g.pl.filter(p => p.t === t).length;
    const fit = d => th === 'warm' ? !!WARM[d.hue] : th === 'cool' ? !!COOL[d.hue] || d.hue === -2 : th === 'tall' ? d.k === 'b' : th === 'bloom' ? d.k === 'f' : true;
    let l = PL.filter(d => d.k !== 't' && !d.rare && d.wk <= w && (!d.pg || g.pages >= d.pg) && fit(d)).map(d => d.i);
    const min = Math.min(...l.map(have)); l = l.filter(t => have(t) === min);
    const t = l[ri(g, l.length)];
    return { p: t, n: min + WISH[PL[t].k] };
  }
  const wishHave = g => g.wish ? g.pl.filter(p => p.t === g.wish.p && !p.w && p.g >= PL[p.t].gt).length : 0;
  const wishMet = g => !g.wish || wishHave(g) >= g.wish.n;
  function warnings(g) { return g.ev.filter(e => g.tick >= e.at - WARN && g.tick < e.at).map(e => ({ k: e.k, at: e.at, in: e.at - g.tick, text: EVN[e.k] })); }

  // ---------- judging (pure, integer) ----------
  // does this plant suit the theme? (rules 2: kinds that count, and prize plants)
  function suits(g, id, p) {
    const d = PL[p.t], q = () => { const o = plantAt(g, ix(W - 1 - p.x, p.y)); return !!o && o.t === p.t; };
    switch (id) { case 'warm': return !!WARM[d.hue]; case 'cool': return !!COOL[d.hue] || d.hue === -2; case 'tall': return d.k !== 'f'; case 'bloom': return d.k === 'f'; case 'formal': case 'aunt': return q(); }
    return true;                                              // cottage: every plant
  }
  // a prize plant brings 1 point, 2 if it suits the theme; for Cottage variety and the aunt every kind counts double only once
  function prizePoints(g, id, w) {
    const v = [], ks = {};
    for (const p of g.pl) if (p.pz === w && !p.w) { const once = (id === 'cottage' || id === 'aunt') && ks[p.t]; ks[p.t] = 1; v.push(suits(g, id, p) && !once ? 2 : 1); }
    return v.sort((a, b) => b - a).slice(0, MARKET.count).reduce((a, b) => a + b, 0);
  }
  const marketOpen = g => g.rules >= 2 && day(g) % 7 >= MARKET.day;
  const stallOf = g => g.rules >= 3 && marketOpen(g) ? day(g) % 7 - MARKET.day : -1;            // today's offer, or -1
  const stallCost = g => STALL_PRICE * Math.min(week(g), MARKET.top);
  const feedCost = g => MARKET.step * Math.min(week(g), MARKET.top) * (g.fed + 1);
  function judge(g, w) {
    w = w || week(g);
    const ps = g.pl, n = ps.length, themeId = themeOf(g, w);
    let mature = 0, young = 0, wilted = 0;
    const kinds = {}, heights = {}; let rare = 0;
    for (const p of ps) { if (p.w) wilted++; else if (p.g >= PL[p.t].gt) mature++; else young++; kinds[p.t] = 1; heights[PL[p.t].h] = 1; if (PL[p.t].rare) rare++; }
    const target = Math.min(60, 12 + 10 * w), fill = Math.min(100, Math.floor((mature * 2 + young) * 100 / (2 * target)));
    const ff = 50 + Math.floor(fill / 2);        // percent factor for everything but tidiness
    const scale = v => Math.floor(v * ff / 100);
    const live = ps.filter(p => !p.w);
    // theme
    const coloured = live.filter(p => PL[p.t].hue >= 0), warm = coloured.filter(p => WARM[PL[p.t].hue]).length, cool = live.filter(p => COOL[PL[p.t].hue] || PL[p.t].hue === -2).length;
    const symm = () => { if (!live.length) return 0; let s = 0; for (const p of live) { const q = plantAt(g, ix(W - 1 - p.x, p.y)); if (q && q.t === p.t && !q.w) s++; } return Math.floor(s * 100 / live.length); };
    const variety = () => Math.min(100, Object.keys(kinds).length * 100 / 8 | 0);
    let th = 0;
    switch (themeId) {
      case 'warm': th = coloured.length ? Math.floor(warm * 100 / coloured.length) : 0; break;
      case 'cool': { const d = coloured.length + live.filter(p => PL[p.t].hue === -2).length; th = d ? Math.floor(cool * 100 / d) : 0; break; }
      case 'formal': th = symm(); break;
      case 'cottage': th = variety(); break;
      case 'tall': { const t = live.filter(p => PL[p.t].k === 't').length, b = live.filter(p => PL[p.t].k === 'b').length; th = Math.min(100, t * 20 + b * 6); break; }
      case 'bloom': th = live.length ? Math.floor(live.filter(p => PL[p.t].k === 'f').length * 100 / live.length) : 0; break;
      default: th = Math.floor((symm() + variety()) / 2);
    }
    if (g.rules >= 2 && themeId !== 'cottage' && themeId !== 'aunt') {      // one kind alone does not make a theme: 1 kind 40 %, 2 kinds 70 %, 3 and more 100 %
      const ks = {}; for (const p of live) if (suits(g, themeId, p)) ks[p.t] = 1;
      th = Math.floor(th * [0, 40, 70, 100][Math.min(3, Object.keys(ks).length)] / 100);
    }
    // colour harmony: best share of coloured plants inside 3 neighbouring hues, or inside two opposite pairs
    let harmony = 0;
    if (coloured.length >= 2) {
      const c = new Array(8).fill(0); for (const p of coloured) c[PL[p.t].hue]++;
      let best = 0;
      for (let a = 0; a < 8; a++) {
        best = Math.max(best, c[a] + c[(a + 1) % 8] + c[(a + 2) % 8]);
        best = Math.max(best, c[a] + c[(a + 1) % 8] + c[(a + 4) % 8] + c[(a + 5) % 8]);
        best = Math.max(best, c[a] + c[(a + 4) % 8]);
      }
      harmony = Math.max(0, Math.floor(best * 100 / coloured.length) * 2 - 100 + 20); harmony = Math.min(100, harmony);
    }
    // height layering: a plant should not stand in front (south) of a taller... the taller one goes at the back (north)
    let pairs = 0, good = 0;
    for (const p of live) { const q = plantAt(g, ix(p.x, p.y + 1)); if (q && !q.w) { pairs++; if (PL[p.t].h >= PL[q.t].h) good++; } }
    const levels = Object.keys(heights).length;
    const layers = Math.floor(((pairs ? Math.floor(good * 100 / pairs) : 50) * 6 + Math.floor(levels * 100 / 3) * 4) / 10);
    // neighbours
    let net = 0;
    for (const p of live) for (const j of neigh(p.x, p.y, 1)) { const q = g.at[j] >= 0 ? g.pl[g.at[j]] : null; if (q && !q.w && q.i > p.i) net += REL[p.t][q.t]; }
    const nbr = Math.max(0, Math.min(100, 50 + Math.floor(net * 100 / Math.max(5, live.length))));
    // tidiness: weeds and damage on cleared ground, wilted plants
    let weeds = 0, dmg = 0, leaves = 0;
    for (let i = 0; i < N; i++) { const d = g.deco[i]; if (d === 1) weeds++; else if (d === 2) leaves++; else if (d >= 3) dmg++; }
    const tidy = Math.max(0, 100 - weeds * 6 - leaves * 4 - dmg * 8 - wilted * 12);
    const crit = { theme: scale(th), harmony: scale(harmony), layers: scale(layers), nbr: scale(nbr), tidy: scale(tidy) };
    const prize = g.rules >= 2 ? prizePoints(g, themeId, w) : 0;
    const bonus = Math.min(12, rare * 4) + (hasStruct(g, 2) ? 5 : 0) + (hasStruct(g, 1) ? 3 : 0) + prize + (g.rules >= 3 ? g.stall.length * STALL_POINTS : 0);
    const cap = v => Math.max(0, Math.min(100, v + bonus));
    const J = g.rules >= 2 ? [cap(Math.floor((crit.theme * 50 + crit.nbr * 30 + crit.tidy * 20) / 100)), cap(Math.floor((crit.harmony * 50 + crit.theme * 30 + crit.layers * 20) / 100)), cap(Math.floor((crit.layers * 35 + crit.tidy * 35 + crit.theme * 20 + crit.nbr * 10) / 100))]
      : [cap(Math.floor((crit.theme * 40 + crit.nbr * 40 + crit.tidy * 20) / 100)), cap(Math.floor((crit.harmony * 60 + crit.layers * 20 + crit.theme * 20) / 100)), cap(Math.floor((crit.layers * 40 + crit.tidy * 40 + crit.nbr * 20) / 100))];
    return { w, theme: themeId, crit, J, bonus, prize, offTheme: g.rules >= 2 && th < THEME_MIN, noWish: g.rules >= 3 && !wishMet(g), th, fill, plants: n, total: Math.round((J[0] + J[1] + J[2]) / 3) };
  }
  // what the judges look at: for the texts of the page
  const JUDGES = [
    { n: 'Dame Hortensia', d: 'Loves the theme and good neighbours', f: 'theme 40, neighbours 40, tidiness 20' },
    { n: 'Monsieur Vert', d: 'Has an eye for colour', f: 'colour harmony 60, layering 20, theme 20' },
    { n: 'Lord Pruner', d: 'Wants height layers and a tidy garden', f: 'layering 40, tidiness 40, neighbours 20' }
  ];

  function runContest(g) {
    const w = week(g) - 1, j = judge(g, w), d = g.dm, base = (g.rules >= 2 ? RIVAL_BASE2 : RIVAL_BASE)[Math.min(w, 4) - 1] + (w > 4 ? Math.min(20, (w - 4) * 2) : 0) + (d - 1) * 6 + (w === FINALE ? g.rivalBoost : 0) + (g.rules >= 3 && w < FINALE ? RIVAL_UP : 0);
    const rivals = []; for (let i = 0; i < 4; i++) rivals.push(Math.max(10, Math.min(99, base + ri(g, 17) - 8 - i * 3)));
    let rank = 1 + rivals.filter(r => r > j.total).length;
    const off = rank === 1 && j.offTheme, unwished = rank === 1 && !off && j.noWish; if (off || unwished) rank = 2;          // rules 2: no first place without the theme
    const coins = RANK_COINS[rank - 1];
    g.coins += coins;
    const r = { w, name: w <= FINALE ? CONTESTS[w - 1] : 'Rotating contest ' + (w - FINALE), theme: j.theme, crit: j.crit, J: j.J, total: j.total, rivals, rank, coins, bonus: RANK_BONUS[rank - 1], solved: false }; if (off) r.off = true; if (unwished) r.unwished = true;
    g.fed = 0; if (g.rules >= 3) g.stall = [];
    if (w === FINALE) { r.solved = g.clues >= TUNE.solveClues; g.solved = r.solved; }
    g.res.push(r);
    if (w === FINALE) { g.finished = true; g.finishScore = score(g); }
    g.rivalBoost = 0;
    return r;
  }
  function score(g) {
    let s = 0; for (const r of g.res) if (r.w <= FINALE) s += r.total + r.bonus;
    if (g.solved) s += TUNE.solveBonus;
    return s;
  }

  // ---------- tick ----------
  function wilt(g, p) { if (p) p.w = 1; }
  function strike(g, e) {
    const w = e.w, hard = g.dm;
    const soil = []; for (let i = 0; i < N; i++) if (g.ground[i] === 1) soil.push(i);
    const empty = soil.filter(i => g.at[i] < 0 && !g.sv[i] && !g.deco[i]);
    const sel = (list, k) => { const a = list.slice(), o = []; while (a.length && o.length < k) o.push(a.splice(ri(g, a.length), 1)[0]); return o; };
    switch (e.k) {
      case 'snails': for (const p of sel(g.pl.filter(p => PL[p.t].k === 'f' && !p.w && p.g < PL[p.t].gt && !hasNear(g, p.x, p.y, 1, i => g.at[i] >= 0 && g.pl[g.at[i]].t === PI.marigold)), 2 + hard)) wilt(g, p); break;
      case 'surge': for (const i of empty) if (rnd(g) < 0.3 + 0.1 * hard) g.deco[i] = 1; break;
      case 'drought': g.droughtUntil = e.at + DAY; break;
      case 'storm': for (const p of sel(g.pl.filter(p => PL[p.t].h >= 2 && !p.w && p.t !== PI.boxwood && !hasNear(g, p.x, p.y, 1, i => g.at[i] >= 0 && g.pl[g.at[i]].t === PI.boxwood)), 3 + hard)) wilt(g, p); break;
      case 'leaves': for (const i of empty) if (rnd(g) < 0.3 + 0.05 * hard) g.deco[i] = 2; break;
      case 'moles': if (!g.dog) for (const i of sel(soil.filter(i => !g.sv[i]), 3 + hard)) { if (g.at[i] >= 0) wilt(g, g.pl[g.at[i]]); else g.deco[i] = 3; } break;
      case 'sabotage': {
        if (g.dog) { g.clues++; g.coins += TUNE.clueCoins; break; }   // the dog barks and catches the scent
        const cx = ri(g, W - 1), cy = 3 + ri(g, H - 4), tiles = [];
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = ix(cx + dx, cy + dy); if (g.ground[i] === 1 && !g.sv[i]) { tiles.push(i); if (g.at[i] >= 0) wilt(g, g.pl[g.at[i]]); else g.deco[i] = 4; } }
        if (tiles.length) g.sab.push({ tiles, got: false });
        break;
      }
      case 'frost': for (const p of g.pl) if (!NOTSEE[p.t] && !structNear(g, p.x, p.y, 2, 3) && rnd(g) < 0.3 + 0.05 * hard) wilt(g, p); break;
      case 'rival': g.rivalBoost = 6 + 3 * hard; break;
    }
  }
  function tick(g) {
    g.tick++;
    const t = g.tick, w = Math.floor((t - 1) / WEEK) + 1, sea = season(w), dry = t < g.droughtUntil && !hasStruct(g, 1);
    if (t % (dry ? TUNE.pourEvery * 3 : TUNE.pourEvery) === 0 && g.pours < POURCAP) g.pours++;
    if (t % TUNE.weedEvery === 0) {
      const den = Math.floor(TUNE.weedDen[sea] * [15, 10, 7][g.dm] / 10);
      for (let i = 0; i < N; i++) if (g.ground[i] === 1 && !g.deco[i] && g.at[i] < 0 && !g.sv[i] && rnd(g) * den < 1) g.deco[i] = 1;
    }
    const wetLoss = (t < g.droughtUntil && !hasStruct(g, 1)) ? 2 : 1;
    for (const p of g.pl) {
      if (p.w) continue;
      const d = PL[p.t];
      if (p.wet > 0) { p.wet = Math.max(0, p.wet - wetLoss); if (p.g < d.gt) p.g++; }
      if (p.g >= d.gt) { p.ye++; if (p.ye >= d.ye) { p.ye = 0; if (p.yd < TUNE.yieldCap) p.yd++; } }
    }
    let i = 0; while (i < g.ev.length) { const e = g.ev[i]; if (e.at <= t) { g.ev.splice(i, 1); strike(g, e); } else i++; }
    if (t % WEEK === 0) { runContest(g); scheduleWeek(g, week(g)); }
  }

  // ---------- actions ----------
  const OPS = { clear: 'c', weed: 'w', plant: 'p', move: 'm', remove: 'r', water: 'a', waterall: 'A', harvest: 'h', harvestall: 'H', path: 't', build: 'b', dog: 'd', feed: 'f', swap: 'x', stall: 's' };
  const OPN = {}; for (const k in OPS) OPN[OPS[k]] = k;
  function clearCost(g) { return Math.min(TUNE.clearMax, TUNE.clearBase + TUNE.clearStep * g.cleared); }
  function unlocked(g, p) {
    if (week(g) < p.wk) return 'Opens in week ' + p.wk;
    if (p.pg && g.pages < p.pg) return 'Found in the notebook (page ' + p.pg + ')';
    if (p.need && !hasStruct(g, p.need === 'pond' ? 1 : 3)) return 'Needs a ' + p.need;
    return '';
  }
  function placeCheck(g, x, y, forPlant) {
    if (!inb(x, y)) return 'Out of the garden';
    const i = ix(x, y);
    if (g.ground[i] === 0) return 'Still overgrown';
    if (g.ground[i] === 2) return 'That is a path';
    if (g.at[i] >= 0 || g.sv[i]) return 'Occupied';
    if (g.deco[i]) return 'Clear it first';
    return '';
  }
  function addPage(g) { while (g.pages < PAGES.length && g.weeded >= PAGES[g.pages][0]) g.pages++; }
  // apply: validate, mutate, return '' on success or an error text. Nothing changes on error.
  function apply(g, a, slot) {
    if (!a || typeof a !== 'object') return 'Bad action';
    const x = a.x | 0, y = a.y | 0, i = ix(x, y);
    switch (a.t) {
      case 'clear': {
        if (!inb(x, y) || g.ground[i] !== 0) return 'Nothing to clear';
        if (week(g) < ZONE_WEEK(y)) return 'That part of the garden opens in week ' + ZONE_WEEK(y);
        const c = clearCost(g); if (g.coins < c) return 'Costs ' + c + ' coins';
        g.coins -= c; g.ground[i] = 1; g.cleared++; g.weeded += 3; addPage(g); return '';
      }
      case 'weed': {
        if (!inb(x, y) || !g.deco[i]) return 'Nothing to clear here';
        const d = g.deco[i]; g.deco[i] = 0; g.weeded += d === 1 ? 1 : 0; if (d === 4) for (const s of g.sab) if (!s.got && s.tiles.indexOf(i) >= 0) { s.got = true; g.clues++; g.coins += TUNE.clueCoins; }
        addPage(g); return '';
      }
      case 'plant': {
        const p = PL[a.p]; if (!p) return 'Unknown plant';
        const u = unlocked(g, p); if (u) return u;
        const e = placeCheck(g, x, y); if (e) return e;
        if (p.id === 'lotus' && !structNear(g, x, y, 1, 1)) return 'Plant it next to a pond';
        if (g.coins < p.cost) return 'Costs ' + p.cost + ' coins';
        g.coins -= p.cost; g.pl.push({ t: p.i, x, y, g: 0, wet: 0, w: 0, ye: 0, yd: 0, i: g.pl.length }); reindex(g); return '';
      }
      case 'move': {
        const fx = a.fx | 0, fy = a.fy | 0; if (!inb(fx, fy) || g.at[ix(fx, fy)] < 0) return 'Nothing to move';
        const e = placeCheck(g, x, y); if (e) return e;
        const p = g.pl[g.at[ix(fx, fy)]]; if (p.t === PI.lotus && !structNear(g, x, y, 1, 1)) return 'The lotus needs a pond next to it';
        p.x = x; p.y = y; reindex(g); return '';
      }
      case 'swap': {
        const fx = a.fx | 0, fy = a.fy | 0; if (!inb(fx, fy) || !inb(x, y) || g.at[ix(fx, fy)] < 0 || g.at[i] < 0 || ix(fx, fy) === i) return 'Nothing to swap';
        const p = g.pl[g.at[ix(fx, fy)]], q = g.pl[g.at[i]];
        if ((p.t === PI.lotus && !structNear(g, x, y, 1, 1)) || (q.t === PI.lotus && !structNear(g, fx, fy, 1, 1))) return 'The lotus needs a pond next to it';
        q.x = p.x; q.y = p.y; p.x = x; p.y = y; reindex(g); return '';
      }
      case 'remove': {
        if (!inb(x, y)) return 'Out of the garden';
        if (g.at[i] >= 0) { const p = g.pl[g.at[i]]; g.coins += Math.floor(PL[p.t].cost / 2); g.pl.splice(g.at[i], 1); g.pl.forEach((q, k) => { q.i = k; }); reindex(g); return ''; }
        if (g.sv[i]) { g.coins += Math.floor(STRUCT[g.sv[i]].cost / 2); g.sv[i] = 0; return ''; }
        if (g.ground[i] === 2) { g.ground[i] = 1; g.coins += 1; return ''; }
        return 'Nothing here';
      }
      case 'water': {
        if (!inb(x, y) || g.at[i] < 0) return 'No plant here';
        const p = g.pl[g.at[i]], d = PL[p.t]; if (!p.w && p.g >= d.gt) return 'Fully grown, no water needed';
        if (!p.w && p.wet > d.wet / 2) return 'Still wet';
        if (g.pours < 1) return 'The can is empty'; g.pours--; p.w = 0; p.wet = d.wet; return '';
      }
      case 'waterall': {
        let n = 0; for (const p of g.pl) { const d = PL[p.t]; if (g.pours < 1) break; if (p.w || (p.g < d.gt && p.wet <= d.wet / 2)) { g.pours--; p.w = 0; p.wet = d.wet; n++; } }
        return n ? '' : (g.pours < 1 ? 'The can is empty' : 'Nothing needs water');
      }
      case 'harvest': case 'harvestall': {
        let sum = 0; for (const p of g.pl) if (p.yd > 0 && (a.t === 'harvestall' || (p.x === x && p.y === y))) { sum += p.yd * PL[p.t].yv; p.yd = 0; }
        if (!sum) return 'Nothing to harvest'; g.coins += sum; return '';
      }
      case 'path': {
        if (!inb(x, y)) return 'Out of the garden';
        if (g.ground[i] === 2) { g.ground[i] = 1; g.coins += 1; return ''; }
        const e = placeCheck(g, x, y); if (e) return e; if (g.coins < PATH_COST) return 'Costs ' + PATH_COST + ' coins';
        g.coins -= PATH_COST; g.ground[i] = 2; return '';
      }
      case 'build': {
        const s = STRUCT[a.b | 0]; if (!s) return 'Unknown building'; if (week(g) < s.wk) return s.n + ' opens in week ' + s.wk;
        if (hasStruct(g, a.b | 0)) return 'You have a ' + s.id + ' already';
        const e = placeCheck(g, x, y); if (e) return e; if (g.coins < s.cost) return 'Costs ' + s.cost + ' coins';
        g.coins -= s.cost; g.sv[i] = a.b | 0; return '';
      }
      case 'feed': {                                          // market, days 4 to 7 of the week: prize feed for one grown plant, for this week's contest
        if (g.rules < 2) return 'Unknown action'; if (!marketOpen(g)) return 'The market comes on day 4 of the week';
        if (!inb(x, y) || g.at[i] < 0) return 'Pick a plant'; const p = g.pl[g.at[i]];
        if (p.w) return 'Water it first'; if (p.g < PL[p.t].gt) return 'It must be fully grown'; if (p.pz === week(g)) return 'It is a prize plant already';
        const c = feedCost(g); if (g.coins < c) return 'Costs ' + c + ' coins';
        g.coins -= c; g.fed++; p.pz = week(g); return '';
      }
      case 'stall': {
        if (g.rules < 3) return 'Unknown action'; const k = stallOf(g); if (k < 0) return 'The market comes on day 4 of the week';
        if (g.stall.indexOf(k) >= 0) return 'Bought already'; const c = stallCost(g); if (g.coins < c) return 'Costs ' + c + ' coins';
        g.coins -= c; g.stall.push(k); return '';
      }
      case 'dog': {
        if (g.dog) return 'You have a dog'; if (week(g) < DOG.wk) return 'The dog opens in week ' + DOG.wk; if (g.coins < DOG.cost) return 'Costs ' + DOG.cost + ' coins';
        g.coins -= DOG.cost; g.dog = true; return '';
      }
    }
    return 'Unknown action';
  }
  // act: the only way a player changes the state; records valid actions for the replay
  function act(g, a, slot) {
    slot = slot | 0; const e = apply(g, a, slot);
    if (!e) g.log.push([g.tick, slot, a]);
    return e;
  }

  // ---------- replay ----------
  const b36 = v => (v >>> 0).toString(36);
  function encA(a) { const o = OPS[a.t]; const f = [o]; if (a.t === 'plant') f.push(a.p, a.x, a.y); else if (a.t === 'move' || a.t === 'swap') f.push(a.fx, a.fy, a.x, a.y); else if (a.t === 'build') f.push(a.b, a.x, a.y); else if ('x' in a) f.push(a.x, a.y); return f.join('.'); }
  function decA(s) {
    const f = s.split('.'), t = OPN[f[0]]; if (!t) return null; const n = f.slice(1).map(v => parseInt(v, 10)); if (n.some(v => !isFinite(v))) return null;
    const want = t === 'plant' || t === 'build' ? 3 : t === 'move' || t === 'swap' ? 4 : ['clear', 'weed', 'remove', 'water', 'harvest', 'path', 'feed'].indexOf(t) >= 0 ? 2 : 0; if (n.length !== want) return null;
    if (t === 'plant') return { t, p: n[0], x: n[1], y: n[2] }; if (t === 'move' || t === 'swap') return { t, fx: n[0], fy: n[1], x: n[2], y: n[3] }; if (t === 'build') return { t, b: n[0], x: n[1], y: n[2] };
    if (['clear', 'weed', 'remove', 'water', 'harvest', 'path', 'feed'].indexOf(t) >= 0) return { t, x: n[0], y: n[1] };
    return { t };
  }
  function encodeReplay(g, name) {
    const nm = String(name || g.name || 'Gardener').replace(/[^A-Za-z0-9]/g, '').slice(0, 12) || 'Gardener';
    const acts = g.log.map(r => b36(r[0]) + ',' + r[1] + ',' + encA(r[2])).join('~');
    return 'CU' + g.rules + '.' + b36(g.seed) + '.' + DIFFICULTY[g.difficulty] + PACES[g.pace] + '.' + b36(g.tick) + '.' + nm + '.' + acts;
  }
  function decodeReplayWhy(code) {
    code = String(code || '').replace(/[\s"'`]/g, '');
    const m = /^([A-Z]{2,3})(\d+)\./.exec(code);
    if (!m) return { err: 'That is not a replay code.' };
    if (m[1] !== 'CU') return { err: m[1] + m[2] + ' is a code from another game.' };
    const rules = +m[2]; if (!(rules >= 1 && rules <= RULES)) return { err: 'This code is from ' + (rules > RULES ? 'a newer' : 'an older') + ' rules version (' + m[1] + m[2] + ') and cannot be replayed here.' };
    const parts = code.split('.'); if (parts.length < 6 || !/^[0-9a-z]+$/.test(parts[1]) || !/^[012][01]$/.test(parts[2]) || !/^[0-9a-z]+$/.test(parts[3])) return { err: 'The replay code is damaged.' };
    const rest = code.slice(parts.slice(0, 5).join('.').length + 1), acts = [];
    if (rest) for (const s of rest.split('~')) {
      const f = s.split(','); if (f.length !== 3) return { err: 'The replay code is damaged.' };
      const tk = parseInt(f[0], 36), sl = parseInt(f[1], 10), a = decA(f[2]); if (!isFinite(tk) || !a) return { err: 'The replay code is damaged.' };
      acts.push([tk, sl, a]);
    }
    return { rp: { rules, seed: parseInt(parts[1], 36) >>> 0, difficulty: Object.keys(DIFFICULTY)[+parts[2][0]], pace: Object.keys(PACES)[+parts[2][1]], end: parseInt(parts[3], 36), name: parts[4], acts } };
  }
  const decodeReplay = code => decodeReplayWhy(code).rp || null;
  function newReplay(rp) { return { rp, g: newGame({ seed: rp.seed, difficulty: rp.difficulty, pace: rp.pace, name: rp.name, rules: rp.rules }), next: 0 }; }
  function replayTick(r) {
    const g = r.g, a = r.rp.acts;
    while (r.next < a.length && a[r.next][0] <= g.tick) { act(g, a[r.next][2], a[r.next][1]); r.next++; }
    if (g.tick >= r.rp.end) return false;
    tick(g); return true;
  }

  function hash(g) {
    let h = 2166136261 | 0;
    const mix = v => { h = Math.imul(h ^ (v | 0), 16777619); };
    mix(g.tick); mix(g.rs); mix(g.coins); mix(g.pours); mix(g.weeded); mix(g.pages); mix(g.cleared); mix(g.clues); mix(g.dog ? 1 : 0); mix(g.droughtUntil); mix(g.rivalBoost); mix(g.finished ? 1 : 0);
    for (let i = 0; i < N; i++) { mix(g.ground[i]); mix(g.deco[i]); mix(g.sv[i]); mix(g.at[i]); }
    for (const p of g.pl) { mix(p.t); mix(p.x); mix(p.y); mix(p.g); mix(p.wet); mix(p.w); mix(p.ye); mix(p.yd); if (g.rules >= 2) mix(p.pz | 0); }
    if (g.rules >= 2) {                       // older gardens keep the hash they were frozen with
      mix(g.rules); mix(g.fed); mix(g.dm); mix(g.solved ? 1 : 0);
      for (const s of g.sab) { mix(s.got ? 1 : 0); for (const i of s.tiles) mix(i); }
      for (const t of g.themes) mix(THEMES.findIndex(q => q.id === t));
    }
    if (g.rules >= 3) { mix(g.wish ? g.wish.p * 100 + g.wish.n : -1); for (const k of g.stall) mix(k + 1); }
    for (const e of g.ev) { mix(e.at); mix(e.k.length); } for (const r of g.res) { mix(r.total); mix(r.rank); }
    return h >>> 0;
  }
  function scoreParts(g) { return g.res.filter(r => r.w <= FINALE).map(r => ({ name: r.name, total: r.total, bonus: r.bonus, rank: r.rank })).concat(g.solved ? [{ name: 'Mystery solved', total: TUNE.solveBonus, bonus: 0, rank: 0 }] : []); }

  const api = { VERSION, CODE, RULES, MARKET, THEME_MIN, WISH, STALL, STALL_POINTS, stallOf, stallCost, wishHave, wishMet, marketOpen, feedCost, suits, DT, W, H, N, DAY, WEEK, WARN, POURCAP, FINALE, PL, PI, STRUCT, DOG, PATH_COST, THEMES, PAGES, JUDGES, SEASONS, CONTESTS, HUES, EVN, EV, TUNE, DIFFICULTY, PACES, ZONE_WEEK, CULPRIT, RANK_COINS, RANK_BONUS,
    newGame, tick, act, apply, score, scoreParts, judge, warnings, clearCost, unlocked, placeCheck, week, season, day, secs, themeOf, encodeReplay, decodeReplay, decodeReplayWhy, newReplay, replayTick, hash, mulberry32, ix, plantAt, neigh, structNear, hasStruct, reindex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
