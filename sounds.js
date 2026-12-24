/* Sounds of Cultivation Secrets as data for audio.js (format at the top of that file). Everything soft and rare: a garden, not a machine. */
window.SOUNDS = (function () {
  const n = (f, to, t, v, type, d, q) => ({ w: 'noise', f, to, t, v, type, d, q, a: .02 }), o = (w, f, to, t, v, d, a) => ({ w, f, to, t, v, d, a: a || .012 });
  return {
    // the air of the garden: very quiet wind, rain in a storm
    air: { bed: true, f: 420, q: .4, type: 'lowpass', v: .03, sway: .4 },
    rain: { bed: true, f: 1900, q: .3, type: 'bandpass', v: .035, sway: .15 },
    // now and then a bird by day, a cricket on warm nights
    bird1: { layers: [o('sine', 2300, 2900, .09, .028), o('sine', 2800, 2400, .11, .024, .14), o('sine', 2500, 3100, .08, .02, .3)], prio: 0, gap: 3 },
    bird2: { layers: [o('sine', 1900, 2100, .16, .026), o('sine', 1650, 1600, .24, .024, .22)], prio: 0, gap: 3 },
    bird3: { layers: [0, .1, .2, .3].map(d => o('sine', 3100, 2700, .05, .017, d)), prio: 0, gap: 3 },
    cricket: { layers: [0, .055, .11, .3, .355, .41].map(d => o('triangle', 4200, 4150, .03, .012, d, .006)), prio: 0, gap: 2 },
    // what the player does
    pick: { layers: [o('sine', 660, 700, .05, .07)], prio: 0 },
    weed: { layers: [n(1300, 500, .09, .16, 'bandpass'), o('sine', 230, 150, .07, .07, .03)], gap: .07 },
    plant: [n(500, 220, .1, .2), o('sine', 392, 440, .16, .09, .06), o('sine', 587, 0, .22, .06, .14)],
    water: { layers: [n(1700, 900, .32, .1, 'bandpass'), o('sine', 900, 1350, .05, .05, .06), o('sine', 1100, 1600, .05, .045, .15), o('sine', 800, 1250, .05, .04, .24)], gap: .18 },
    coin: { layers: [o('sine', 1047, 0, .16, .08), o('sine', 1568, 0, .28, .06, .07)], gap: .1 },
    build: [n(900, 400, .07, .18, 'bandpass'), n(900, 400, .07, .16, 'bandpass', .16), o('sine', 262, 0, .3, .1, .26), o('sine', 392, 0, .4, .08, .34)],
    move: [n(700, 420, .08, .12), o('sine', 330, 392, .12, .06, .04)],
    no: { layers: [o('sine', 260, 220, .12, .07)], gap: .2 },
    page: { layers: [n(3200, 1500, .16, .06, 'bandpass'), o('sine', 784, 0, .3, .07, .12), o('sine', 988, 0, .5, .06, .26)], prio: 2 },
    market: { layers: [o('sine', 1175, 0, .5, .07), o('sine', 1760, 0, .4, .025), o('sine', 1175, 0, .7, .06, .45), o('sine', 1760, 0, .5, .02, .45)], prio: 2, gap: 5 },
    prize: { layers: [o('sine', 659, 0, .2, .09), o('sine', 831, 0, .2, .08, .1), o('sine', 988, 0, .5, .08, .2)], prio: 2 },
    judged: { layers: [o('sine', 392, 0, .5, .1), o('sine', 494, 0, .5, .08, .16), o('sine', 587, 0, .8, .08, .32)], prio: 2 },                       // the judges have been here
    first: { layers: [[392, 0], [494, .16], [587, .32], [784, .5]].map(([f, d]) => o('sine', f, 0, .8, .11, d)).concat([o('triangle', 1175, 0, .9, .03, .66)]), prio: 2 }
  };
})();
