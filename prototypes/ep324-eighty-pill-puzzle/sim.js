/* Eighty-Pill Puzzle: the whole simulation. Every effect here is invented. */
(function (root) {
  'use strict';

  var COUNT = 80;
  var BASE_F = 50;
  var BASE_M = 100;
  var CARRY_F = 0.7;   // share of the gap to the new level that function closes in a month
  var CARRY_M = 0.85;  // the marker reacts a bit faster
  var NOISE_F = 0.8;   // month-to-month life wobble
  var NOISE_M = 4.5;   // noisy blood test
  var KEEP_IF_RISE = 2.2; // one-at-a-time: keep a capsule if function rose by this much
  var SPLIT_MONTHS = 48;

  // 10 x 8 syllables = 80 invented names
  var NAMES = (function () {
    var a = ['Zo', 'Vee', 'Qua', 'Bri', 'Plo', 'Nim', 'Oru', 'Fen', 'Glim', 'Tav'];
    var b = ['bix', 'lum', 'ven', 'dra', 'mo', 'zet', 'pip', 'orn'];
    var out = [];
    for (var i = 0; i < COUNT; i++) out.push(a[(i * 3) % 10] + b[(i + Math.floor(i / 8) + Math.floor(i / 40)) % 8]);
    var seen = {};
    var k = 0;
    // guarantee uniqueness whatever the mixing above does
    return out.map(function (n) {
      while (seen[n]) { n = a[k % 10] + b[Math.floor(k / 10) % 8]; k++; }
      seen[n] = true;
      return n;
    });
  })();

  function rng(seed) {
    var t = seed >>> 0;
    function next() {
      t = (t + 0x6D2B79F5) >>> 0;
      var x = Math.imul(t ^ (t >>> 15), 1 | t);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    next.gauss = function () {
      var u = 1 - next();
      var v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    next.between = function (lo, hi) { return lo + (hi - lo) * next(); };
    return next;
  }

  function shuffled(n, r) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(r() * (j + 1));
      var t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }

  function makePerson(seed) {
    var r = rng(seed * 2654435761);
    var order = shuffled(COUNT, r);
    var caps = [];
    for (var i = 0; i < COUNT; i++) caps.push({ type: 'none', f: 0, m: 0, note: '' });

    // four helpers that work alone
    order.slice(0, 4).forEach(function (i) {
      caps[i] = { type: 'help', f: r.between(4, 6), m: r.between(1, 6), note: 'Raises function.' };
    });
    // a pair that only works together
    var p1 = order[4], p2 = order[5];
    var pair = { a: p1, b: p2, f: r.between(8, 9.5), m: r.between(4, 8) };
    caps[p1] = { type: 'help', f: 0, m: 0, note: 'Helps only when ' + NAMES[p2] + ' is also on.' };
    caps[p2] = { type: 'help', f: 0, m: 0, note: 'Helps only when ' + NAMES[p1] + ' is also on.' };
    // three that hurt on their own
    order.slice(6, 9).forEach(function (i) {
      caps[i] = { type: 'harm', f: -r.between(3.5, 5.5), m: r.between(0, 3), note: 'Lowers function.' };
    });
    // one that cancels a helper
    var block = { by: order[9], target: order[0] };
    caps[block.by] = { type: 'harm', f: 0, m: 0, note: 'Cancels the benefit of ' + NAMES[block.target] + '.' };
    caps[block.target].note += ' ' + NAMES[block.by] + ' cancels it.';
    // six that only flatter the blood test
    order.slice(10, 16).forEach(function (i) {
      caps[i] = { type: 'marker', f: 0, m: r.between(6, 11), note: 'Moves the blood marker. Does nothing for the person.' };
    });
    caps.forEach(function (c) { if (c.type === 'none') c.note = 'Does nothing at all.'; });

    return { seed: seed, caps: caps, pair: pair, block: block, helpers: 6 };
  }

  function levels(person, on) {
    var f = BASE_F, m = BASE_M;
    for (var i = 0; i < COUNT; i++) {
      if (on[i]) { f += person.caps[i].f; m += person.caps[i].m; }
    }
    if (on[person.pair.a] && on[person.pair.b]) { f += person.pair.f; m += person.pair.m; }
    if (on[person.block.by] && on[person.block.target]) f -= person.caps[person.block.target].f;
    return { f: f, m: m };
  }

  /* A run: the person starts settled on `initial`, then advances month by month. */
  function createRun(person, initial, noiseSeed) {
    var r = rng(noiseSeed);
    var s = levels(person, initial);
    var history = [];
    function record(on) {
      var n = 0;
      for (var i = 0; i < COUNT; i++) if (on[i]) n++;
      var point = { month: history.length, f: s.f + NOISE_F * r.gauss(), m: s.m + NOISE_M * r.gauss(), n: n, on: on.slice() };
      history.push(point);
      return point;
    }
    record(initial);
    return {
      history: history,
      step: function (on) {
        var t = levels(person, on);
        s.f += CARRY_F * (t.f - s.f);
        s.m += CARRY_M * (t.m - s.m);
        return record(on);
      }
    };
  }

  function filled(v) {
    var a = [];
    for (var i = 0; i < COUNT; i++) a.push(v);
    return a;
  }

  function grade(person, flagged) {
    var g = { found: 0, falseAlarms: 0, markerFooled: 0, total: person.helpers, picks: flagged.slice() };
    flagged.forEach(function (i) {
      var t = person.caps[i].type;
      if (t === 'help') g.found++;
      else { g.falseAlarms++; if (t === 'marker') g.markerFooled++; }
    });
    return g;
  }

  function result(person, run, flagged) {
    var g = grade(person, flagged);
    g.months = run.history.length - 1;
    g.history = run.history;
    return g;
  }

  function takeEverything(person) {
    var run = createRun(person, filled(false), person.seed * 31 + 1);
    run.step(filled(false));
    for (var i = 0; i < 5; i++) run.step(filled(true));
    // every capsule changed at the same moment, so none can be singled out
    return result(person, run, []);
  }

  function oneAtATime(person) {
    var on = filled(false);
    var run = createRun(person, on, person.seed * 31 + 2);
    var last;
    for (var b = 0; b < 3; b++) last = run.step(on);
    var flagged = [];
    shuffled(COUNT, rng(person.seed * 31 + 3)).forEach(function (i) {
      on[i] = true;
      var now = run.step(on);
      if (now.f - last.f > KEEP_IF_RISE) flagged.push(i);
      else on[i] = false;
      last = now;
    });
    return result(person, run, flagged);
  }

  /* least squares through the normal equations; returns residual sum of squares and weights */
  function fit(cols, y) {
    var p = cols.length, n = y.length, A = [], i, j, k;
    for (i = 0; i < p; i++) {
      A.push(new Array(p + 1));
      for (j = 0; j <= p; j++) {
        var other = j === p ? y : cols[j], s = 0;
        for (k = 0; k < n; k++) s += cols[i][k] * other[k];
        A[i][j] = s + (i === j ? 1e-6 : 0);
      }
    }
    for (i = 0; i < p; i++) {
      for (j = i + 1; j < p; j++) {
        var m = A[j][i] / A[i][i];
        for (k = i; k <= p; k++) A[j][k] -= m * A[i][k];
      }
    }
    var w = new Array(p);
    for (i = p - 1; i >= 0; i--) {
      var v = A[i][p];
      for (j = i + 1; j < p; j++) v -= A[i][j] * w[j];
      w[i] = v / A[i][i];
    }
    var rss = 0;
    for (k = 0; k < n; k++) {
      var e = y[k];
      for (i = 0; i < p; i++) e -= w[i] * cols[i][k];
      rss += e * e;
    }
    return { rss: rss, w: w };
  }

  function randomGroups(person) {
    var r = rng(person.seed * 31 + 4);
    var run = createRun(person, filled(false), person.seed * 31 + 5);
    var plan = [];
    for (var t = 0; t < SPLIT_MONTHS; t++) {
      var on = filled(false);
      shuffled(COUNT, r).slice(0, COUNT / 2).forEach(function (i) { on[i] = true; });
      plan.push(on);
      run.step(on);
    }
    // Explain each month's function from last month's reading plus which capsules were on,
    // adding one capsule at a time while it clearly improves the explanation.
    var h = run.history;
    var y = [], one = [], prev = [];
    for (var u = 0; u < SPLIT_MONTHS; u++) { y.push(h[u + 1].f); one.push(1); prev.push(h[u].f); }
    var xs = [];
    for (var c = 0; c < COUNT; c++) xs.push(plan.map(function (on) { return on[c] ? 1 : 0; }));
    var cols = [one, prev], chosen = [], current = fit(cols, y);
    while (chosen.length < 14) {
      var best = null;
      for (var j = 0; j < COUNT; j++) {
        if (chosen.indexOf(j) >= 0) continue;
        var trial = fit(cols.concat([xs[j]]), y);
        if (!best || trial.rss < best.rss) best = { rss: trial.rss, w: trial.w, j: j };
      }
      if (SPLIT_MONTHS * Math.log(current.rss / best.rss) < 6.5) break;
      cols.push(xs[best.j]);
      chosen.push(best.j);
      current = best;
    }
    var flagged = chosen.filter(function (_, k) { return current.w[k + 2] > 1; });
    return result(person, run, flagged);
  }

  var api = {
    COUNT: COUNT,
    NAMES: NAMES,
    rng: rng,
    shuffled: shuffled,
    makePerson: makePerson,
    createRun: createRun,
    grade: grade,
    methods: { all: takeEverything, one: oneAtATime, groups: randomGroups }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PillSim = api;
})(this);
