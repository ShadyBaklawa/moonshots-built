(() => {
  "use strict";

  const SECONDS_PER_YEAR = 365 * 86400; // calendar year, no leap-day adjustment
  const DAYS_PER_YEAR = 365;
  const TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  const MILESTONES = [
    { id: "nyc", title: "New York City taxis & ride-hail", target: 40000, comparison: false },
    { id: "us-low", title: "US ride-hail & taxis — low estimate", target: 500000, comparison: false },
    { id: "us-high", title: "US ride-hail & taxis — high estimate", target: 1000000, comparison: false },
    { id: "robots", title: "Elon's 20M worker-replacement robots (comparison, not taxis)", target: 20000000, comparison: true }
  ];

  const state = {
    intervalSeconds: 10,
    mode: "247", // "247" or "realistic"
    uptimePct: 100,
    simDaysPerRealSecond: 3,
    simDaysElapsed: 0,
    playing: false,
    lastFrameTime: null
  };

  const els = {
    intervalSlider: document.getElementById("intervalSlider"),
    intervalLabel: document.getElementById("intervalLabel"),
    intervalEcho: document.getElementById("intervalEcho"),
    btn247: document.getElementById("btn247"),
    btnRealistic: document.getElementById("btnRealistic"),
    uptimeRow: document.getElementById("uptimeRow"),
    uptimeSlider: document.getElementById("uptimeSlider"),
    uptimeLabel: document.getElementById("uptimeLabel"),
    speedSlider: document.getElementById("speedSlider"),
    speedLabel: document.getElementById("speedLabel"),
    playBtn: document.getElementById("playBtn"),
    resetBtn: document.getElementById("resetBtn"),
    simDate: document.getElementById("simDate"),
    carsPerYear: document.getElementById("carsPerYear"),
    rateExplain: document.getElementById("rateExplain"),
    barList: document.getElementById("barList"),
    citeList: document.getElementById("citeList"),
    carsLayer: document.getElementById("carsLayer"),
    lineTrack: document.getElementById("lineTrack")
  };

  function carsPerYear() {
    const nonstop = SECONDS_PER_YEAR / state.intervalSeconds;
    return nonstop * (state.uptimePct / 100);
  }

  function formatDate(date) {
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function dateAfterDays(days) {
    const d = new Date(TODAY.getTime());
    d.setDate(d.getDate() + Math.round(days));
    return d;
  }

  function daysToReach(target, rate) {
    return (target / rate) * DAYS_PER_YEAR;
  }

  function cumulativeCars(rate, simDays) {
    return (rate / DAYS_PER_YEAR) * simDays;
  }

  function buildBars() {
    els.barList.innerHTML = "";
    MILESTONES.forEach((m) => {
      const item = document.createElement("div");
      item.className = "bar-item" + (m.comparison ? " comparison" : "");
      item.id = `bar-${m.id}`;
      item.innerHTML = `
        <div class="bar-head">
          <span class="bar-title">${m.title}</span>
          <span class="bar-target">${m.target.toLocaleString()} ${m.comparison ? "robots (comparison, not robotaxis)" : "robotaxis"}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" id="fill-${m.id}"></div></div>
        <div class="bar-foot">
          <span class="bar-status" id="status-${m.id}">—</span>
          <button type="button" class="jump-btn" data-target="${m.id}">Jump clock here</button>
        </div>
        ${m.comparison ? '<p class="bar-caption">Reuses the robotaxi production rate purely as a scale reference — robots aren\'t built on this line or at this rate.</p>' : ""}
      `;
      els.barList.appendChild(item);
    });

    els.barList.querySelectorAll(".jump-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-target");
        const m = MILESTONES.find((x) => x.id === id);
        const rate = carsPerYear();
        state.simDaysElapsed = daysToReach(m.target, rate);
        state.playing = false;
        els.playBtn.textContent = "▶ Run clock";
        render();
      });
    });
  }

  function buildCitations(figures) {
    els.citeList.innerHTML = figures.map((f) => `
      <li>
        <span class="t">${f.timestamp}</span> — ${f.speaker}: <span class="q">"${f.said}"</span>
        <br>${f.meaning}
      </li>
    `).join("");
  }

  function render() {
    const rate = carsPerYear();
    const rounded = Math.round(rate).toLocaleString();
    els.carsPerYear.textContent = rounded;

    const nonstopAtInterval = Math.round(SECONDS_PER_YEAR / state.intervalSeconds).toLocaleString();
    if (state.uptimePct < 100) {
      els.rateExplain.textContent =
        `At one car every ${state.intervalSeconds}s running nonstop that's ${nonstopAtInterval}/year. ` +
        `At ${state.uptimePct}% uptime (an assumption you set), real output is ${rounded}/year.`;
    } else {
      els.rateExplain.textContent =
        `One car every ${state.intervalSeconds}s, 24/7, is ${rounded} robotaxis a year.`;
    }

    const simDate = dateAfterDays(state.simDaysElapsed);
    els.simDate.textContent = formatDate(simDate);

    const cumulative = cumulativeCars(rate, state.simDaysElapsed);

    MILESTONES.forEach((m) => {
      const fill = document.getElementById(`fill-${m.id}`);
      const status = document.getElementById(`status-${m.id}`);
      const item = document.getElementById(`bar-${m.id}`);
      const pct = Math.min(100, (cumulative / m.target) * 100);
      fill.style.width = pct.toFixed(2) + "%";

      const projectedDays = daysToReach(m.target, rate);
      const projectedDate = formatDate(dateAfterDays(projectedDays));

      if (cumulative >= m.target) {
        if (!item.classList.contains("reached") && state.playing) {
          item.classList.add("just-reached");
          setTimeout(() => item.classList.remove("just-reached"), 900);
        }
        item.classList.add("reached");
        status.classList.add("reached");
        status.textContent = `✓ Reached ${formatDate(simDate)} (projected ${projectedDate})`;
      } else {
        item.classList.remove("reached");
        status.classList.remove("reached");
        status.textContent = `Projected: ${projectedDate}`;
      }
    });
  }

  function spawnCar() {
    const car = document.createElement("div");
    car.className = "car";
    car.textContent = "🚕";
    const trackWidth = els.lineTrack.clientWidth || 300;
    const durationMs = Math.max(1800, trackWidth * 4.2);
    car.style.animationDuration = durationMs + "ms";
    els.carsLayer.appendChild(car);
    setTimeout(() => car.remove(), durationMs + 50);
  }

  let spawnTimer = null;
  function startSpawning() {
    stopSpawning();
    // Decorative pace only, but loosely tracks the interval slider (5s->600ms, 10s->1200ms).
    const everyMs = state.intervalSeconds * 120;
    spawnCar();
    spawnTimer = setInterval(spawnCar, everyMs);
  }
  function stopSpawning() {
    if (spawnTimer) clearInterval(spawnTimer);
    spawnTimer = null;
  }

  function tick(now) {
    if (!state.playing) return;
    if (state.lastFrameTime == null) state.lastFrameTime = now;
    const deltaSec = (now - state.lastFrameTime) / 1000;
    state.lastFrameTime = now;
    state.simDaysElapsed += state.simDaysPerRealSecond * deltaSec;
    render();
    requestAnimationFrame(tick);
  }

  function setMode(mode) {
    state.mode = mode;
    if (mode === "247") {
      state.uptimePct = 100;
      els.uptimeSlider.value = 100;
      els.uptimeSlider.disabled = true;
      els.btn247.classList.add("active");
      els.btnRealistic.classList.remove("active");
    } else {
      els.uptimeSlider.disabled = false;
      els.btn247.classList.remove("active");
      els.btnRealistic.classList.add("active");
      if (state.uptimePct === 100) {
        state.uptimePct = 50;
        els.uptimeSlider.value = 50;
      }
    }
    els.uptimeLabel.textContent = state.uptimePct + "%";
    render();
  }

  function init(figures) {
    buildBars();
    buildCitations(figures);

    els.intervalSlider.addEventListener("input", () => {
      state.intervalSeconds = Number(els.intervalSlider.value);
      els.intervalLabel.textContent = state.intervalSeconds + "s";
      els.intervalEcho.textContent = state.intervalSeconds;
      startSpawning();
      render();
    });

    els.uptimeSlider.addEventListener("input", () => {
      state.uptimePct = Number(els.uptimeSlider.value);
      els.uptimeLabel.textContent = state.uptimePct + "%";
      render();
    });

    els.speedSlider.addEventListener("input", () => {
      state.simDaysPerRealSecond = Number(els.speedSlider.value);
      els.speedLabel.textContent = `${state.simDaysPerRealSecond} sim-days / real-second`;
    });

    els.btn247.addEventListener("click", () => setMode("247"));
    els.btnRealistic.addEventListener("click", () => setMode("realistic"));

    els.playBtn.addEventListener("click", () => {
      state.playing = !state.playing;
      if (state.playing) {
        state.lastFrameTime = null;
        els.playBtn.textContent = "⏸ Pause clock";
        requestAnimationFrame(tick);
      } else {
        els.playBtn.textContent = "▶ Run clock";
      }
    });

    els.resetBtn.addEventListener("click", () => {
      state.simDaysElapsed = 0;
      state.playing = false;
      state.lastFrameTime = null;
      els.playBtn.textContent = "▶ Run clock";
      render();
    });

    startSpawning();
    render();
  }

  fetch("data/figures.json")
    .then((r) => r.json())
    .then((figures) => init(figures))
    .catch(() => init([]));
})();
