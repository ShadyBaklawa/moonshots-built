(() => {
  const WINDOWS = {
    10: { start: 2025, end: 2035, label: "2025–2035" },
    3: { start: 2027, end: 2030, label: "2027–2030" },
    1: { start: 2028, end: 2029, label: "2028–2029" },
  };

  const PX_PER_YEAR_MIN = 46;

  let milestones = [];
  let century = { start: 1925, end: 2025 };
  let windowYears = 10;
  let lag = 19;
  let playing = false;
  let playRaf = null;

  const el = {
    frame: document.getElementById("timeline-frame"),
    inner: document.getElementById("timeline-inner"),
    axis: document.getElementById("axis"),
    milestoneTrack: document.getElementById("milestone-track"),
    absorptionTrack: document.getElementById("absorption-track"),
    playheadLine: document.getElementById("playhead-line"),
    lagSlider: document.getElementById("lag-slider"),
    lagValue: document.getElementById("lag-value"),
    playheadSlider: document.getElementById("playhead-slider"),
    playheadValue: document.getElementById("playhead-value"),
    playBtn: document.getElementById("play-btn"),
    gapCount: document.getElementById("gap-count"),
    gapSub: document.getElementById("gap-sub"),
    pills: Array.from(document.querySelectorAll(".pill")),
    keyList: document.getElementById("milestone-key-list"),
  };

  const DOT_SPAN = 30; // px a dot needs before another can share its row without overlapping
  const ROW_HEIGHT = 36;
  const ROW_TOP_BASE = 30;

  function packRows(items) {
    // items: [{x, ...}] sorted by x ascending. Returns row index per item.
    const rowEnds = [];
    return items.map(item => {
      let row = rowEnds.findIndex(end => item.x - end >= DOT_SPAN);
      if (row === -1) {
        row = rowEnds.length;
        rowEnds.push(item.x);
      } else {
        rowEnds[row] = item.x;
      }
      return row;
    });
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function compressedYear(milestoneYear, win) {
    const span = century.end - century.start;
    const frac = (milestoneYear - century.start) / span;
    return win.start + frac * (win.end - win.start);
  }

  function absorptionYear(compYear) {
    return compYear + lag;
  }

  function axisRange(win) {
    const maxAbsorption = Math.max(...milestones.map(m => absorptionYear(compressedYear(m.year, win))));
    const axisEnd = Math.max(win.end, maxAbsorption) + 1;
    return { min: win.start - 0.5, max: axisEnd };
  }

  function formatYear(y) {
    return y.toFixed(1).replace(/\.0$/, "");
  }

  function yearToX(year, range, pxPerYear) {
    return (year - range.min) * pxPerYear;
  }

  function buildTimeline() {
    const win = WINDOWS[windowYears];
    const range = axisRange(win);
    const totalYears = range.max - range.min;
    const pxPerYear = Math.max(PX_PER_YEAR_MIN, 1050 / totalYears);
    const innerWidth = Math.max(1100, totalYears * pxPerYear + 80);
    el.inner.style.minWidth = innerWidth + "px";

    // Axis ticks, one per integer year.
    el.axis.innerHTML = "";
    const startTick = Math.ceil(range.min);
    const endTick = Math.floor(range.max);
    for (let y = startTick; y <= endTick; y++) {
      const tick = document.createElement("div");
      tick.className = "axis-tick";
      tick.style.left = yearToX(y, range, pxPerYear) + "px";
      tick.textContent = y;
      el.axis.appendChild(tick);
    }

    // Milestone + absorption dots, each tagged with its key-list number.
    el.milestoneTrack.querySelectorAll(".milestone-dot").forEach(n => n.remove());
    el.absorptionTrack.querySelectorAll(".absorption-dot").forEach(n => n.remove());

    const compXs = milestones.map(m => yearToX(compressedYear(m.year, win), range, pxPerYear));
    const absXs = milestones.map(m => yearToX(absorptionYear(compressedYear(m.year, win)), range, pxPerYear));
    const mRows = packRows(compXs.map(x => ({ x })));
    const aRows = packRows(absXs.map(x => ({ x })));

    milestones.forEach((m, i) => {
      const compYear = compressedYear(m.year, win);
      const absYear = absorptionYear(compYear);
      const compX = compXs[i];
      const absX = absXs[i];

      const mDot = document.createElement("div");
      mDot.className = "milestone-dot";
      mDot.style.left = compX + "px";
      mDot.style.top = (ROW_TOP_BASE + mRows[i] * ROW_HEIGHT) + "px";
      mDot.textContent = m.icon;
      mDot.title = `#${i + 1} · ${m.year}: ${m.label} — lands on ${formatYear(compYear)} when compressed`;
      mDot.dataset.compYear = compYear;
      const mBadge = document.createElement("span");
      mBadge.className = "dot-number";
      mBadge.textContent = i + 1;
      mDot.appendChild(mBadge);
      el.milestoneTrack.appendChild(mDot);

      const aDot = document.createElement("div");
      aDot.className = "absorption-dot";
      aDot.style.left = absX + "px";
      aDot.style.top = (ROW_TOP_BASE + aRows[i] * ROW_HEIGHT) + "px";
      aDot.textContent = "✓";
      aDot.title = `#${i + 1} · ${m.label} — fully absorbed around ${formatYear(absYear)}`;
      aDot.dataset.absYear = absYear;
      const aBadge = document.createElement("span");
      aBadge.className = "dot-number";
      aBadge.textContent = i + 1;
      aDot.appendChild(aBadge);
      el.absorptionTrack.appendChild(aDot);
    });

    const mMaxRow = Math.max(0, ...mRows);
    const aMaxRow = Math.max(0, ...aRows);
    el.milestoneTrack.style.height = (ROW_TOP_BASE + (mMaxRow + 1) * ROW_HEIGHT + 10) + "px";
    el.absorptionTrack.style.height = (ROW_TOP_BASE + (aMaxRow + 1) * ROW_HEIGHT + 10) + "px";

    el.playheadLine.dataset.range = JSON.stringify(range);
    el.playheadLine.dataset.pxPerYear = pxPerYear;

    return { win, range, pxPerYear };
  }

  let current = null;

  function setPlayheadFromFraction(frac) {
    if (!current) return;
    const { range } = current;
    const year = range.min + frac * (range.max - range.min);
    applyPlayhead(year);
  }

  function applyPlayhead(year) {
    const { range, pxPerYear } = current;
    const x = yearToX(year, range, pxPerYear);
    el.playheadLine.style.left = x + "px";
    el.playheadValue.textContent = formatYear(year);

    let occurred = 0;
    let absorbed = 0;

    const mDots = el.milestoneTrack.querySelectorAll(".milestone-dot");
    const aDots = el.absorptionTrack.querySelectorAll(".absorption-dot");

    mDots.forEach(dot => {
      const cy = parseFloat(dot.dataset.compYear);
      const has = cy <= year;
      dot.classList.toggle("occurred", has);
      if (has) occurred++;
    });

    aDots.forEach(dot => {
      const ay = parseFloat(dot.dataset.absYear);
      const abs = ay <= year;
      dot.classList.toggle("absorbed", abs);
      dot.classList.toggle("pending", !abs);
      if (abs) absorbed++;
    });

    const unabsorbed = occurred - absorbed;
    el.gapCount.textContent = unabsorbed;
    el.gapSub.textContent = `${occurred} breakthrough${occurred === 1 ? "" : "s"} have happened by ${formatYear(year)}; ${absorbed} fully absorbed so far.`;
  }

  function refresh(preserveFraction) {
    const prevRange = current ? current.range : null;
    const prevYear = prevRange ? parseFloat(el.playheadValue.textContent) : null;
    current = buildTimeline();

    let frac;
    if (preserveFraction && prevYear != null) {
      frac = (prevYear - current.range.min) / (current.range.max - current.range.min);
      frac = Math.min(1, Math.max(0, frac));
    } else {
      // Default: playhead sits at the end of the compression window itself.
      const win = current.win;
      frac = (win.end - current.range.min) / (current.range.max - current.range.min);
    }
    el.playheadSlider.value = frac;
    setPlayheadFromFraction(frac);
  }

  el.pills.forEach(pill => {
    pill.addEventListener("click", () => {
      el.pills.forEach(p => p.setAttribute("aria-pressed", "false"));
      pill.setAttribute("aria-pressed", "true");
      windowYears = Number(pill.dataset.window);
      stopPlaying();
      refresh(false);
    });
  });

  el.lagSlider.addEventListener("input", () => {
    lag = Number(el.lagSlider.value);
    el.lagValue.textContent = lag;
    refresh(true);
  });

  el.playheadSlider.addEventListener("input", () => {
    stopPlaying();
    setPlayheadFromFraction(Number(el.playheadSlider.value));
  });

  function stopPlaying() {
    playing = false;
    el.playBtn.textContent = "▶ Play from the start";
    el.playBtn.dataset.playing = "false";
    if (playRaf) cancelAnimationFrame(playRaf);
    playRaf = null;
  }

  function startPlaying() {
    if (reduceMotion) {
      el.playheadSlider.value = 1;
      setPlayheadFromFraction(1);
      return;
    }
    playing = true;
    el.playBtn.textContent = "⏸ Playing…";
    el.playBtn.dataset.playing = "true";
    const duration = 6000;
    const startTime = performance.now();
    function step(now) {
      if (!playing) return;
      const t = Math.min(1, (now - startTime) / duration);
      el.playheadSlider.value = t;
      setPlayheadFromFraction(t);
      if (t < 1) {
        playRaf = requestAnimationFrame(step);
      } else {
        stopPlaying();
      }
    }
    playRaf = requestAnimationFrame(step);
  }

  el.playBtn.addEventListener("click", () => {
    if (playing) {
      stopPlaying();
    } else {
      el.playheadSlider.value = 0;
      setPlayheadFromFraction(0);
      startPlaying();
    }
  });

  function buildKeyList() {
    el.keyList.innerHTML = "";
    milestones.forEach((m, i) => {
      const li = document.createElement("li");
      const num = document.createElement("span");
      num.className = "key-num";
      num.textContent = i + 1;
      const year = document.createElement("span");
      year.className = "key-year";
      year.textContent = m.year;
      const text = document.createTextNode(` ${m.icon} ${m.label}`);
      li.appendChild(num);
      li.appendChild(year);
      li.appendChild(text);
      el.keyList.appendChild(li);
    });
  }

  fetch("data/milestones.json")
    .then(r => r.json())
    .then(data => {
      milestones = data.milestones;
      century = data.span;
      buildKeyList();
      refresh(false);
    })
    .catch(err => {
      console.error("Could not load milestone data", err);
    });
})();
