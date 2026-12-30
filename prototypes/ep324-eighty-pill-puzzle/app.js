(function () {
  'use strict';
  var S = window.PillSim;
  var $ = function (id) { return document.getElementById(id); };
  var HUES = ['#c4512d', '#146c63', '#d39a1f', '#4b6fae', '#8a4f7d'];
  var LABEL = { help: 'helps', harm: 'harms', marker: 'marker only', none: 'useless' };
  var LONG = { help: 'Helpful', harm: 'Harmful', marker: 'Marker-only', none: 'Useless' };

  var seed = 324;
  var person, run, on, flags, revealed, mode = 'take', selected = null;
  var viewMonth = null; // a past month being looked back at, or null
  var caps = [];
  var results = {};
  var TITLE = { all: 'Take everything', one: 'One at a time', groups: 'Random groups' };

  /* ---------- charts ---------- */
  function drawChart(el, values, opts) {
    var w = el.clientWidth || 300, h = el.clientHeight || 120;
    var left = 34, right = 8, top = 8, bottom = opts.axis ? 20 : 6;
    var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values);
    var mid = (lo + hi) / 2, span = Math.max(opts.minSpan, (hi - lo) * 1.15);
    lo = mid - span / 2; hi = mid + span / 2;
    var last = values.length - 1;
    var xMax = Math.max(last, opts.minMonths || 1);
    var x = function (i) { return left + (w - left - right) * i / xMax; };
    var y = function (v) { return top + (h - top - bottom) * (1 - (v - lo) / (hi - lo)); };
    var out = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + opts.label + ', month 0 to ' + last +
      ', latest ' + Math.round(values[last]) + '">';
    [lo + span * 0.15, mid, hi - span * 0.15].forEach(function (v) {
      out += '<line class="gridline" x1="' + left + '" x2="' + (w - right) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
        '<text x="' + (left - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + '</text>';
    });
    var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); });
    out += '<polyline class="trace" points="' + pts.join(' ') + '"/>';
    if (last <= 40) {
      values.forEach(function (v, i) { out += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (i === last ? 4.5 : 2.8) + '"/>'; });
    } else {
      out += '<circle cx="' + x(last) + '" cy="' + y(values[last]) + '" r="4.5"/>';
    }
    (opts.marks || []).forEach(function (i) {
      var mx = x(i), my = h - bottom;
      out += '<path class="change" d="M' + mx + ' ' + (my - 4) + 'l4.5 7h-9z"/>';
    });
    if (opts.view !== null && opts.view !== undefined) {
      out += '<line class="viewline" x1="' + x(opts.view) + '" x2="' + x(opts.view) + '" y1="' + top + '" y2="' + (h - bottom) + '"/>';
    }
    el.geo = { left: left, span: w - left - right, width: w, xMax: xMax, last: last };
    if (opts.axis) {
      out += '<text x="' + left + '" y="' + (h - 4) + '">month 0</text>' +
        '<text x="' + (w - right) + '" y="' + (h - 4) + '" text-anchor="end">month ' + xMax + '</text>';
    }
    el.innerHTML = out + '</svg>';
  }

  function series(history, key) { return history.map(function (p) { return p[key]; }); }

  function renderReadouts() {
    var h = run.history, now = h[h.length - 1], prev = h[h.length - 2];
    function delta(k) {
      if (!prev) return '';
      var d = Math.round(now[k]) - Math.round(prev[k]);
      return ' (' + (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d) + ')';
    }
    var marks = [];
    for (var i = 1; i < h.length; i++) {
      var d = changes(i);
      if (d.started.length || d.stopped.length) marks.push(i);
    }
    drawChart($('markerChart'), series(h, 'm'), { minSpan: 40, minMonths: 6, axis: true, marks: marks, view: viewMonth, label: 'Blood marker' });
    drawChart($('funcChart'), series(h, 'f'), { minSpan: 16, minMonths: 6, axis: true, marks: marks, view: viewMonth, label: 'Function test' });
    $('markerNow').textContent = Math.round(now.m) + delta('m');
    $('funcNow').textContent = Math.round(now.f) + delta('f');
    $('dockMarker').textContent = Math.round(now.m) + delta('m');
    $('dockFunc').textContent = Math.round(now.f) + delta('f');
    var next = count(on);
    var month = now.month > 0
      ? 'Month ' + now.month + '. Took ' + plural(now.n) + ' this month.'
      : next === S.COUNT
        ? 'Month 0, taking all 80. Try “Stop all”, then advance.'
        : 'Month 0 was all 80. Next month: ' + next + '. Press Advance 1 month.';
    $('monthLine').textContent = month;
    $('dockMonth').textContent = 'Month ' + now.month + ' · next: ' + plural(next);
    renderLog();
  }

  /* ---------- month log ---------- */
  function plural(n) { return n + ' capsule' + (n === 1 ? '' : 's'); }

  function changes(month) {
    var now = run.history[month].on, before = run.history[month - 1].on;
    var d = { started: [], stopped: [] };
    now.forEach(function (v, i) {
      if (v && !before[i]) d.started.push(i);
      if (!v && before[i]) d.stopped.push(i);
    });
    return d;
  }

  function renderLog() {
    var h = run.history, last = h.length - 1, v = viewMonth;
    var text;
    if (v === null) {
      text = last === 0 ? '<b>Month log.</b> Advance a month, then look back here.'
        : '<b>Month log.</b> Showing next month’s set. Press ‹ to look back.';
    } else {
      var p = h[v];
      text = '<b>Looking back: month ' + v + ' of ' + last + '.</b> Took ' + p.n + '. Function ' + Math.round(p.f) +
        ', marker ' + Math.round(p.m) + '.';
      if (v > 0) {
        var d = changes(v);
        var list = function (a) { return a.length > 6 ? plural(a.length) : names(a); };
        var parts = [];
        if (d.started.length) parts.push('Started ' + list(d.started) + '.');
        if (d.stopped.length) parts.push('Stopped ' + list(d.stopped) + '.');
        text += ' ' + (parts.join(' ') || 'No changes from the month before.');
      }
    }
    // only rewrite on change, so screen readers are not told the same thing twice
    if ($('logText').innerHTML !== text) $('logText').innerHTML = text;
    $('logPrev').disabled = last === 0 || v === 0;
    $('logNext').disabled = v === null;
    $('logActs').hidden = v === null;
  }

  function look(month) {
    viewMonth = month;
    selected = null;
    renderCaps();
    renderReadouts();
  }

  /* ---------- cabinet ---------- */
  function count(arr) { return arr.filter(Boolean).length; }

  function buildGrid() {
    var grid = $('grid');
    for (var i = 0; i < S.COUNT; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cap';
      b.dataset.i = i;
      b.style.setProperty('--hue', HUES[(i * 7 + Math.floor(i / 9)) % HUES.length]);
      b.innerHTML = '<span class="pill" aria-hidden="true"></span><span>' + S.NAMES[i] + '</span><span class="verdict"></span>';
      grid.appendChild(b);
      caps.push(b);
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cap');
      if (!b) return;
      var i = +b.dataset.i;
      selected = i;
      // while looking back, a switch tap only returns to the live set, so nothing flips by surprise
      if (mode === 'take') {
        if (viewMonth === null) on[i] = !on[i];
        else viewMonth = null;
      } else if (!revealed) flags[i] = !flags[i];
      renderCaps();
      renderReadouts();
    });
  }

  function renderCaps() {
    var shown = viewMonth === null ? on : run.history[viewMonth].on;
    caps.forEach(function (b, i) {
      var type = revealed ? person.caps[i].type : null;
      b.className = 'cap' + (shown[i] ? '' : ' off') + (flags[i] ? ' flag' : '') + (type ? ' t-' + type : '');
      b.setAttribute('aria-pressed', mode === 'take' ? shown[i] : flags[i]);
      b.setAttribute('aria-label', S.NAMES[i] +
        (viewMonth === null ? (on[i] ? ', taking' : ', stopped') : (shown[i] ? ', taken' : ', not taken') + ' in month ' + viewMonth) +
        (flags[i] ? ', flagged as helper' : '') + (type ? ', ' + LONG[type] : ''));
      b.lastChild.textContent = type ? LABEL[type] : '';
      b.lastChild.hidden = !type;
    });
    $('grid').classList.toggle('revealed', revealed);
    $('grid').classList.toggle('past', viewMonth !== null);
    $('status').textContent = 'Taking ' + count(on) + ' of 80 next month · flagged ' + count(flags) +
      ' · ' + person.helpers + ' capsules help this simulated person';
    var text = viewMonth === null
      ? 'Tap a capsule. Filled means the person is taking it.'
      : 'Filled means taken in month ' + viewMonth + '. You can flag suspects from here.';
    if (selected !== null) {
      text = S.NAMES[selected] + ': ' + (shown[selected] ? 'on' : 'off') +
        (viewMonth === null ? '' : ' in month ' + viewMonth) + (flags[selected] ? ', flagged ★' : '') + '. ';
      text += revealed
        ? LONG[person.caps[selected].type] + '. ' + person.caps[selected].note
        : viewMonth !== null ? ''
        : (on[selected] ? 'Advance a month to see what it changes.' : 'Stopped from next month.');
    }
    $('inspector').textContent = text;
  }

  function setMode(m) {
    mode = m;
    $('modeTake').setAttribute('aria-pressed', m === 'take');
    $('modeFlag').setAttribute('aria-pressed', m === 'flag');
    renderCaps();
  }

  function bulk(fn) {
    on = on.map(fn);
    viewMonth = null;
    selected = null;
    renderCaps();
    renderReadouts();
  }

  function advance() {
    run.step(on);
    viewMonth = null;
    renderCaps();
    renderReadouts();
  }

  /* ---------- reveal ---------- */
  function names(list) { return list.length ? list.map(function (i) { return S.NAMES[i]; }).join(', ') : 'none'; }

  function reveal() {
    revealed = true;
    var picks = [];
    flags.forEach(function (f, i) { if (f) picks.push(i); });
    var g = S.grade(person, picks);
    var helpers = [], totals = { harm: 0, marker: 0, none: 0 };
    person.caps.forEach(function (c, i) {
      if (c.type === 'help') helpers.push(i); else totals[c.type]++;
    });
    var verdict = picks.length === 0 ? 'You did not flag any capsule.'
      : g.found === person.helpers && g.falseAlarms === 0 ? 'A perfect read.'
      : g.falseAlarms > g.found ? 'More false alarms than finds.'
      : 'Some real finds.';
    var score = $('score');
    var months = run.history.length - 1;
    var rows = [['You', months, g]].concat(Object.keys(TITLE).map(function (k) {
      var r = S.methods[k](person);
      return [TITLE[k], r.months, r];
    }));
    score.innerHTML =
      '<h3>You found ' + g.found + ' of ' + person.helpers + ' helpers, with ' + g.falseAlarms + ' false alarm' + (g.falseAlarms === 1 ? '' : 's') + '</h3>' +
      '<p>' + verdict + (g.markerFooled ? ' The blood marker fooled you ' + g.markerFooled + ' time' + (g.markerFooled === 1 ? '' : 's') + '.' : '') +
      ' Flagged after ' + months + ' month' + (months === 1 ? '' : 's') + ' of your own testing.</p>' +
      '<table><caption><span class="tag">Simulated</span> Same person, side by side</caption>' +
      '<thead><tr><th scope="col">Who</th><th scope="col">Months</th><th scope="col">Found (of ' + person.helpers + ')</th><th scope="col">False alarms</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return '<tr><th scope="row">' + row[0] + '</th><td>' + row[1] + '</td><td>' + row[2].found + '</td><td>' + row[2].falseAlarms + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p><b>The helpers:</b> ' + names(helpers) + '. ' + S.NAMES[person.pair.a] + ' and ' + S.NAMES[person.pair.b] +
      ' only work as a pair, and ' + S.NAMES[person.block.by] + ' cancels ' + S.NAMES[person.block.target] + '.</p>' +
      '<p>Also in the cabinet: ' + totals.harm + ' harmful, ' + totals.marker + ' marker-only (better blood test, same person) and ' +
      totals.none + ' useless. Every capsule is now labeled.</p>';
    score.hidden = false;
    $('reveal').disabled = true;
    $('reveal').textContent = 'Answers revealed';
    $('modeFlag').disabled = true;
    viewMonth = null;
    setMode('take');
    renderReadouts();
    Object.keys(results).forEach(showResult);
    score.focus({ preventScroll: true });
    score.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- methods ---------- */
  function showResult(key) {
    var r = results[key];
    var box = document.querySelector('[data-method="' + key + '"] .result');
    var h = r.history;
    var start = key === 'all' ? h[1] : h[0];
    var end = h[h.length - 1];
    var note;
    if (key === 'all') {
      note = 'Against the baseline month, the marker moved ' + Math.round(start.m) + ' → ' + Math.round(end.m) +
        ' and function ' + Math.round(start.f) + ' → ' + Math.round(end.f) +
        '. All 80 changed at once, so no single capsule can be credited.';
    } else if (key === 'one') {
      note = 'About ' + (r.months / 12).toFixed(1) + ' years (derived from ' + r.months + ' monthly tests). ' +
        'Slow carry-over and wobble can fool it. A pair that only works together gets credit only by a lucky wobble.';
    } else {
      note = (r.months / 12).toFixed(0) + ' years (derived). Every month tests 40 capsules at once, so each one gets many on and off months.';
    }
    box.innerHTML =
      '<div class="stats">' +
      '<div><b>' + r.months + '</b><span>months taken</span></div>' +
      '<div><b>' + r.found + ' of ' + person.helpers + '</b><span>helpful capsules correctly identified</span></div>' +
      '<div><b>' + r.falseAlarms + '</b><span>false alarms</span></div></div>' +
      '<span class="tag">Simulated</span> <small>function test by month</small>' +
      '<div class="plot func"></div><p>' + note + '</p>' +
      (revealed && r.picks.length ? '<p><b>It picked:</b> ' + r.picks.map(function (i) {
        return S.NAMES[i] + ' (' + LABEL[person.caps[i].type] + ')';
      }).join(', ') + '</p>' : '');
    drawChart(box.querySelector('.plot'), series(h, 'f'), { minSpan: 16, axis: true, label: 'Function test' });
  }

  function runMethod(key) {
    results[key] = S.methods[key](person);
    showResult(key);
    var btn = document.querySelector('[data-run="' + key + '"]');
    btn.textContent = 'Done for this person';
    btn.disabled = true;
  }

  function crowd() {
    var btn = $('crowd'), out = $('crowdOut');
    var keys = Object.keys(TITLE);
    var sum = {}, n = 0, total = 100;
    keys.forEach(function (k) { sum[k] = { months: 0, found: 0, falseAlarms: 0 }; });
    btn.disabled = true;
    function chunk() {
      var until = Date.now() + 40;
      while (n < total && Date.now() < until) {
        var p = S.makePerson(1000 + n);
        keys.forEach(function (k) {
          var r = S.methods[k](p);
          sum[k].months += r.months; sum[k].found += r.found; sum[k].falseAlarms += r.falseAlarms;
        });
        n++;
      }
      if (n < total) {
        out.textContent = 'Simulating person ' + n + ' of ' + total + '…';
        setTimeout(chunk, 0);
        return;
      }
      out.innerHTML = '<table><caption><span class="tag">Simulated</span> Average of 100 invented people</caption>' +
        '<thead><tr><th scope="col">Method</th><th scope="col">Months</th><th scope="col">Found (of 6)</th><th scope="col">False alarms</th></tr></thead><tbody>' +
        keys.map(function (k) {
          return '<tr><td>' + TITLE[k] + '</td><td>' + Math.round(sum[k].months / total) + '</td><td>' +
            (sum[k].found / total).toFixed(1) + '</td><td>' + (sum[k].falseAlarms / total).toFixed(1) + '</td></tr>';
        }).join('') + '</tbody></table>';
      btn.textContent = 'Done: 100 people simulated';
    }
    chunk();
  }

  /* ---------- setup ---------- */
  function reset() {
    person = S.makePerson(seed);
    on = []; flags = [];
    for (var i = 0; i < S.COUNT; i++) { on.push(true); flags.push(false); }
    revealed = false;
    selected = null;
    viewMonth = null;
    results = {};
    run = S.createRun(person, on, seed * 31 + 9);
    $('personName').textContent = 'Simulated person #' + seed;
    $('score').hidden = true;
    $('reveal').disabled = false;
    $('reveal').textContent = 'Reveal the hidden answers';
    $('modeFlag').disabled = false;
    Array.prototype.forEach.call(document.querySelectorAll('[data-run]'), function (b) { b.disabled = false; b.textContent = 'Run it'; });
    Array.prototype.forEach.call(document.querySelectorAll('.result'), function (el) { el.innerHTML = ''; });
    setMode('take');
    renderReadouts();
  }

  buildGrid();
  reset();

  $('advance').addEventListener('click', advance);
  $('dockAdvance').addEventListener('click', advance);
  $('newPerson').addEventListener('click', function () { seed++; reset(); });
  $('modeTake').addEventListener('click', function () { setMode('take'); });
  $('modeFlag').addEventListener('click', function () { setMode('flag'); });
  $('allOn').addEventListener('click', function () { bulk(function () { return true; }); });
  $('allOff').addEventListener('click', function () { bulk(function () { return false; }); });
  var halves = 0;
  $('halfOn').addEventListener('click', function () {
    var pick = S.shuffled(S.COUNT, S.rng(seed * 101 + ++halves)).slice(0, S.COUNT / 2);
    bulk(function (_, i) { return pick.indexOf(i) >= 0; });
  });
  $('reveal').addEventListener('click', reveal);
  $('logPrev').addEventListener('click', function () {
    look(viewMonth === null ? run.history.length - 1 : Math.max(0, viewMonth - 1));
  });
  $('logNext').addEventListener('click', function () {
    look(viewMonth < run.history.length - 1 ? viewMonth + 1 : null);
  });
  $('logClose').addEventListener('click', function () { look(null); });
  $('logUse').addEventListener('click', function () {
    on = run.history[viewMonth].on.slice();
    look(null);
  });
  [$('markerChart'), $('funcChart')].forEach(function (el) {
    el.addEventListener('click', function (e) {
      var g = el.geo, box = el.getBoundingClientRect();
      if (!g || g.last === 0) return;
      var px = (e.clientX - box.left) * g.width / box.width;
      look(Math.max(0, Math.min(g.last, Math.round((px - g.left) / g.span * g.xMax))));
      $('log').scrollIntoView({ block: 'nearest' });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-run]'), function (b) {
    b.addEventListener('click', function () { runMethod(b.dataset.run); });
  });
  $('crowd').addEventListener('click', crowd);

  var lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    renderReadouts();
    Object.keys(results).forEach(showResult);
  });
})();
