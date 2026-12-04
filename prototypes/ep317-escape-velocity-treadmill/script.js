(() => {
  "use strict";

  const CURRENT_YEAR = new Date().getFullYear();
  const BASELINE_LIFE_EXPECTANCY = 85; // illustrative assumption, not a measured figure
  const THRESHOLD = 12; // "as stated on the show": months/year needed for escape velocity
  const TODAY_RATE = 3; // "as stated on the show": today's rough rate
  const MAX_HORIZON_YEARS = 120;

  const SPIKY_COHORTS = [
    { name: "Average pace", color: "#60a5fa", gain: 3, accel: 0 },
    { name: "Early adopters", color: "#fbbf24", gain: 6, accel: 0.25 },
    { name: "Research frontier", color: "#34d399", gain: 9, accel: 0.55 },
  ];

  const els = {
    startAge: document.getElementById("startAge"),
    startAgeVal: document.getElementById("startAgeVal"),
    gainSlider: document.getElementById("gainSlider"),
    gainVal: document.getElementById("gainVal"),
    gainRow: document.getElementById("gainRow"),
    accelToggle: document.getElementById("accelToggle"),
    accelRow: document.getElementById("accelRow"),
    accelSlider: document.getElementById("accelSlider"),
    accelVal: document.getElementById("accelVal"),
    spikyToggle: document.getElementById("spikyToggle"),
    playBtn: document.getElementById("playBtn"),
    resetBtn: document.getElementById("resetBtn"),
    track: document.getElementById("track"),
    chart: document.getElementById("chart"),
    legend: document.getElementById("legend"),
    readout: document.getElementById("readout"),
  };

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function gainAt(t, gain0, accel) {
    return gain0 + accel * t;
  }

  // Simulate one cohort year by year. Returns the full trajectory plus
  // the first year it either runs out of life expectancy ("caught") or
  // reaches the escape-velocity threshold ("escape").
  function simulate(startAge, gain0, accel) {
    const R0 = Math.max(5, BASELINE_LIFE_EXPECTANCY - startAge);
    const points = [];
    let R = R0;
    let outcome = null;
    let outcomeT = MAX_HORIZON_YEARS;

    for (let t = 0; t <= MAX_HORIZON_YEARS; t++) {
      const g = gainAt(t, gain0, accel);
      points.push({ t, year: CURRENT_YEAR + t, age: startAge + t, g, R });

      if (R <= 0) {
        outcome = "caught";
        outcomeT = t;
        break;
      }
      if (g >= THRESHOLD) {
        outcome = "escape";
        outcomeT = t;
        break;
      }
      R = R - 1 + g / 12;
    }

    if (!outcome) {
      outcome = "caught";
      outcomeT = MAX_HORIZON_YEARS;
    }

    return {
      startAge, gain0, accel, R0,
      points, outcome, outcomeT,
      outcomeYear: CURRENT_YEAR + outcomeT,
      outcomeAge: startAge + outcomeT,
    };
  }

  function currentCohortDefs() {
    const startAge = Number(els.startAge.value);
    if (els.spikyToggle.checked) {
      return SPIKY_COHORTS.map((c) => ({
        name: c.name, color: c.color,
        sim: simulate(startAge, c.gain, c.accel),
      }));
    }
    const gain0 = Number(els.gainSlider.value);
    const accel = els.accelToggle.checked ? Number(els.accelSlider.value) : 0;
    return [{
      name: "You", color: "#ff7a45",
      sim: simulate(startAge, gain0, accel),
    }];
  }

  // ---------- Track (treadmill) ----------

  const NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  const START_X = 400, CAUGHT_X = 55, ESCAPE_X = 745;
  let runnerState = []; // { group, sim, lane }

  function buildTrack(cohorts) {
    const svg = els.track;
    svg.innerHTML = "";
    runnerState = [];

    const laneHeight = 260 / cohorts.length;

    cohorts.forEach((c, i) => {
      const cy = laneHeight * i + laneHeight / 2;
      const laneTop = laneHeight * i;

      if (cohorts.length > 1) {
        svg.appendChild(svgEl("line", {
          x1: 0, x2: 800, y1: laneTop, y2: laneTop,
          stroke: "#24304d", "stroke-width": 1,
        }));
      }

      // caught / escape zones
      svg.appendChild(svgEl("rect", {
        x: 0, y: laneTop, width: 110, height: laneHeight,
        fill: "var(--caught)", opacity: 0.12,
      }));
      svg.appendChild(svgEl("rect", {
        x: 690, y: laneTop, width: 110, height: laneHeight,
        fill: "var(--escape)", opacity: 0.12,
      }));

      // treadmill belt ticks
      for (let x = 10; x < 800; x += 28) {
        svg.appendChild(svgEl("line", {
          x1: x, x2: x + 14, y1: cy + laneHeight * 0.32, y2: cy + laneHeight * 0.32,
          stroke: "#24304d", "stroke-width": 3, "stroke-linecap": "round",
        }));
      }

      // start marker
      svg.appendChild(svgEl("line", {
        x1: START_X, x2: START_X, y1: laneTop + 4, y2: laneTop + laneHeight - 4,
        stroke: "#93a1c2", "stroke-width": 1, "stroke-dasharray": "3,4",
      }));

      if (i === 0) {
        svg.appendChild(svgEl("text", {
          x: 14, y: 14, fill: "var(--caught)", "font-size": 13, "font-weight": 700,
        })).textContent = "⟵ CAUGHT";
        svg.appendChild(svgEl("text", {
          x: 786, y: 14, fill: "var(--escape)", "font-size": 13, "font-weight": 700,
          "text-anchor": "end",
        })).textContent = "ESCAPE ⟶";
      }

      const label = svgEl("text", {
        x: START_X, y: laneTop + 15, fill: c.color, "font-size": 12,
        "font-weight": 700, "text-anchor": "middle",
      });
      label.textContent = cohorts.length > 1 ? c.name : "today";
      svg.appendChild(label);

      const group = svgEl("g", { class: "runner-group", transform: `translate(${START_X} ${cy})` });
      group.appendChild(svgEl("circle", { cx: 0, cy: -20, r: 8, fill: c.color })); // head
      group.appendChild(svgEl("line", {
        x1: 0, y1: -12, x2: 0, y2: 6, stroke: c.color, "stroke-width": 4, "stroke-linecap": "round",
      })); // torso
      const legA = svgEl("line", {
        class: "runner-leg runner-leg-a", x1: 0, y1: 4, x2: -10, y2: 20,
        stroke: c.color, "stroke-width": 4, "stroke-linecap": "round",
      });
      const legB = svgEl("line", {
        class: "runner-leg runner-leg-b", x1: 0, y1: 4, x2: 10, y2: 20,
        stroke: c.color, "stroke-width": 4, "stroke-linecap": "round",
      });
      group.appendChild(legA);
      group.appendChild(legB);
      svg.appendChild(group);

      runnerState.push({ group, sim: c.sim, lane: i, cy });
    });
  }

  function positionRunner(state, frac) {
    const target = state.sim.outcome === "escape" ? ESCAPE_X : CAUGHT_X;
    const x = START_X + (target - START_X) * Math.min(1, frac);
    state.group.setAttribute("transform", `translate(${x} ${state.cy})`);
  }

  function setRunnersStatic(cohorts) {
    buildTrack(cohorts);
    runnerState.forEach((s) => positionRunner(s, s.sim.outcomeT === 0 ? 1 : 0));
  }

  // ---------- Animation ----------

  let animTimer = null;
  let animT = 0;

  function stopAnim() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
    els.track.classList.remove("running");
    els.playBtn.textContent = "▶ Play";
  }

  function tickReadout(cohorts) {
    if (cohorts.length === 1) {
      const sim = cohorts[0].sim;
      const t = Math.min(animT, sim.outcomeT);
      const pt = sim.points[t];
      els.readout.textContent =
        `Year ${pt.year} · age ${pt.age} · ${pt.g.toFixed(1)} months of life expectancy gained this year ` +
        `· ~${Math.max(0, pt.R).toFixed(1)} years remaining (toy estimate)`;
    } else {
      const done = cohorts.filter((c) => animT >= c.sim.outcomeT);
      if (done.length === 0) {
        els.readout.textContent = `Year ${CURRENT_YEAR + animT} · all three cohorts still racing…`;
      } else {
        els.readout.textContent = done
          .map((c) => `${c.name}: ${c.sim.outcome === "escape" ? "escaped" : "caught"} in ${c.sim.outcomeYear} (age ${c.sim.outcomeAge})`)
          .join(" · ");
      }
    }
  }

  function playAnimation(cohorts) {
    stopAnim();
    animT = 0;
    els.track.classList.add("running");
    els.playBtn.textContent = "⏸ Playing…";
    const maxT = Math.max(...cohorts.map((c) => c.sim.outcomeT), 1);
    const stepMs = reducedMotion ? 0 : Math.max(16, Math.min(260, 4200 / maxT));

    runnerState.forEach((s) => positionRunner(s, 0));
    tickReadout(cohorts);

    const step = () => {
      animT += 1;
      runnerState.forEach((s) => positionRunner(s, s.sim.outcomeT === 0 ? 1 : animT / s.sim.outcomeT));
      tickReadout(cohorts);
      if (animT >= maxT) {
        stopAnim();
      }
    };

    if (reducedMotion) {
      animT = maxT;
      runnerState.forEach((s) => positionRunner(s, 1));
      tickReadout(cohorts);
      stopAnim();
    } else {
      animTimer = setInterval(step, stepMs);
    }
  }

  // ---------- Chart ----------

  function buildChart(cohorts) {
    const svg = els.chart;
    svg.innerHTML = "";
    const padL = 46, padR = 16, padT = 16, padB = 36;
    const W = 800, H = 340;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const maxT = Math.max(...cohorts.map((c) => c.sim.outcomeT), 1) + 2;
    const maxG = Math.max(THRESHOLD + 2, ...cohorts.map((c) =>
      Math.max(...c.sim.points.slice(0, Math.min(c.sim.points.length, maxT + 1)).map((p) => p.g))));

    const xForT = (t) => padL + (t / maxT) * plotW;
    const yForG = (g) => padT + plotH - (g / maxG) * plotH;

    // gridlines + y axis labels
    const yTicks = [0, 3, 6, 9, 12, 15].filter((v) => v <= maxG + 0.01);
    yTicks.forEach((v) => {
      const y = yForG(v);
      svg.appendChild(svgEl("line", {
        x1: padL, x2: W - padR, y1: y, y2: y, stroke: "#24304d", "stroke-width": 1,
      }));
      const t = svgEl("text", { x: padL - 8, y: y + 4, "font-size": 11, fill: "#93a1c2", "text-anchor": "end" });
      t.textContent = v;
      svg.appendChild(t);
    });
    svg.appendChild(svgEl("text", {
      x: 10, y: padT - 2, "font-size": 11, fill: "#93a1c2",
    })).textContent = "mo/yr";

    // x axis ticks (years)
    const tickCount = 5;
    for (let i = 0; i <= tickCount; i++) {
      const t = Math.round((maxT * i) / tickCount);
      const x = xForT(t);
      const txt = svgEl("text", {
        x, y: H - padB + 18, "font-size": 11, fill: "#93a1c2", "text-anchor": "middle",
      });
      txt.textContent = CURRENT_YEAR + t;
      svg.appendChild(txt);
    }

    // threshold + baseline reference lines
    const thresholdY = yForG(THRESHOLD);
    svg.appendChild(svgEl("line", {
      x1: padL, x2: W - padR, y1: thresholdY, y2: thresholdY,
      stroke: "var(--threshold)", "stroke-width": 2, "stroke-dasharray": "6,5",
    }));
    svg.appendChild(svgEl("text", {
      x: W - padR, y: thresholdY + 14, "font-size": 11, fill: "var(--threshold)", "text-anchor": "end",
    })).textContent = "escape velocity needed: 12 mo/yr (as stated on the show)";

    const baselineY = yForG(TODAY_RATE);
    svg.appendChild(svgEl("line", {
      x1: padL, x2: W - padR, y1: baselineY, y2: baselineY,
      stroke: "var(--baseline)", "stroke-width": 1.5, "stroke-dasharray": "2,4",
    }));
    svg.appendChild(svgEl("text", {
      x: padL + 4, y: baselineY - 6, "font-size": 11, fill: "var(--baseline)",
    })).textContent = "today's pace: ~3 mo/yr (as stated on the show)";

    let escapeRow = 0, caughtRow = 0;
    cohorts.forEach((c) => {
      const sim = c.sim;
      const pts = sim.points.slice(0, Math.min(sim.points.length, sim.outcomeT + 1));
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${xForT(p.t)} ${yForG(p.g)}`).join(" ");
      svg.appendChild(svgEl("path", {
        d, fill: "none", stroke: c.color, "stroke-width": 3, "stroke-linecap": "round",
      }));

      const last = pts[pts.length - 1];
      const mx = xForT(last.t), my = yForG(last.g);
      const markColor = sim.outcome === "escape" ? "var(--escape)" : "var(--caught)";
      const row = sim.outcome === "escape" ? escapeRow++ : caughtRow++;

      svg.appendChild(svgEl("line", {
        x1: mx, x2: mx, y1: my, y2: H - padB, stroke: markColor, "stroke-width": 1, "stroke-dasharray": "3,3",
      }));
      svg.appendChild(svgEl("circle", { cx: mx, cy: my, r: 6, fill: markColor, stroke: "#0b1120", "stroke-width": 1.5 }));

      const label = sim.outcome === "escape"
        ? `Escape velocity reached — ${sim.outcomeYear}, age ${sim.outcomeAge}`
        : `Caught by aging — ${sim.outcomeYear}, age ${sim.outcomeAge}`;
      const anchorRight = mx > W * 0.6;
      const lt = svgEl("text", {
        x: mx + (anchorRight ? -8 : 8), y: Math.max(padT + 10, my - 10 - row * 14),
        "font-size": 11, "font-weight": 700, fill: markColor,
        "text-anchor": anchorRight ? "end" : "start",
      });
      lt.textContent = label;
      svg.appendChild(lt);
    });
  }

  function buildLegend(cohorts) {
    els.legend.innerHTML = "";
    cohorts.forEach((c) => {
      const span = document.createElement("span");
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = c.color;
      span.appendChild(dot);
      const outcomeText = c.sim.outcome === "escape" ? "escapes" : "caught";
      span.appendChild(document.createTextNode(
        `${c.name} — ${outcomeText} in ${c.sim.outcomeYear} (age ${c.sim.outcomeAge})`
      ));
      els.legend.appendChild(span);
    });
  }

  // ---------- Wiring ----------

  function recompute(autoplay) {
    const cohorts = currentCohortDefs();
    setRunnersStatic(cohorts);
    buildChart(cohorts);
    buildLegend(cohorts);
    tickReadout(cohorts);
    if (autoplay) playAnimation(cohorts);
    return cohorts;
  }

  els.startAge.addEventListener("input", () => {
    els.startAgeVal.textContent = els.startAge.value;
    recompute(true);
  });
  els.gainSlider.addEventListener("input", () => {
    els.gainVal.textContent = Number(els.gainSlider.value).toFixed(1);
    recompute(true);
  });
  els.accelSlider.addEventListener("input", () => {
    els.accelVal.textContent = Number(els.accelSlider.value).toFixed(2);
    recompute(true);
  });
  els.accelToggle.addEventListener("change", () => {
    els.accelRow.hidden = !els.accelToggle.checked;
    recompute(true);
  });
  els.spikyToggle.addEventListener("change", () => {
    const spiky = els.spikyToggle.checked;
    els.gainRow.style.display = spiky ? "none" : "";
    document.getElementById("accelToggle").closest(".control-row").style.display = spiky ? "none" : "";
    els.accelRow.hidden = spiky || !els.accelToggle.checked;
    recompute(true);
  });
  els.playBtn.addEventListener("click", () => {
    if (animTimer) { stopAnim(); return; }
    const cohorts = currentCohortDefs();
    playAnimation(cohorts);
  });
  els.resetBtn.addEventListener("click", () => {
    stopAnim();
    recompute(false);
  });

  els.gainVal.textContent = Number(els.gainSlider.value).toFixed(1);
  els.accelVal.textContent = Number(els.accelSlider.value).toFixed(2);
  recompute(true);
})();
