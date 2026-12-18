(() => {
  "use strict";

  const YEAR_MS = 365.25 * 24 * 3600 * 1000;
  const MAX_VIEW_YEARS = 12;

  const UNITS = {
    coffee: {
      id: "coffee", icon: "☕", noun: "cup of coffee", plural: "coffees",
      default: 5, min: 0.5, max: 15, step: 0.5,
      caption: "As discussed on the podcast (Ep 288): priced against a daily coffee.",
    },
    kwh: {
      id: "kwh", icon: "⚡", noun: "kWh of electricity", plural: "kWh",
      default: 0.15, min: 0.01, max: 1, step: 0.01,
      caption: "Illustrative extension: the same curve, priced against a kWh of electricity instead of coffee.",
    },
    kg: {
      id: "kg", icon: "⚖️", noun: "kg of mass", plural: "kg",
      default: 2, min: 0.1, max: 20, step: 0.1,
      caption: "Illustrative extension: the same curve, priced against a kg of mass instead of coffee.",
    },
  };

  const els = {
    startCost: document.getElementById("startCost"),
    startCostSlider: document.getElementById("startCostSlider"),
    decline: document.getElementById("decline"),
    declineSlider: document.getElementById("declineSlider"),
    coffee: document.getElementById("coffee"),
    coffeeSlider: document.getElementById("coffeeSlider"),
    unitBtns: Array.from(document.querySelectorAll(".unit-btn")),
    unitLabel: document.getElementById("priceLabelText"),
    unitCaption: document.getElementById("unitCaption"),
    presetBtns: Array.from(document.querySelectorAll(".preset-btn")),
    note: document.getElementById("activeNote"),
    projectedBadge: document.getElementById("projectedBadge"),
    crossLabel: document.getElementById("crossLabel"),
    crossDate: document.getElementById("crossDate"),
    crossSub: document.getElementById("crossSub"),
    yearlyCrossLabel: document.getElementById("yearlyCrossLabel"),
    yearlyCrossDate: document.getElementById("yearlyCrossDate"),
    yearlyCrossSub: document.getElementById("yearlyCrossSub"),
    strip: document.getElementById("strip"),
    heroChips: document.getElementById("heroChips"),
    heroCup: document.getElementById("heroCupGlyph"),
    svg: document.getElementById("chart"),
    shareBtn: document.getElementById("shareBtn"),
    workerSpend: document.getElementById("workerSpend"),
    workerSpendSlider: document.getElementById("workerSpendSlider"),
    workerPrice: document.getElementById("workerPrice"),
    workerPriceSlider: document.getElementById("workerPriceSlider"),
    workerDecline: document.getElementById("workerDecline"),
    workerDeclineSlider: document.getElementById("workerDeclineSlider"),
    workerToday: document.getElementById("workerToday"),
    workerNext: document.getElementById("workerNext"),
    workerBarToday: document.getElementById("workerBarToday"),
    workerBarNext: document.getElementById("workerBarNext"),
    workerBarScale: document.getElementById("workerBarScale"),
  };

  const layers = {
    grid: document.getElementById("gridLayer"),
    coffee: document.getElementById("coffeeLayer"),
    yearly: document.getElementById("yearlyLayer"),
    curve: document.getElementById("curveLayer"),
    marker: document.getElementById("markerLayer"),
    yearlyMarker: document.getElementById("yearlyMarkerLayer"),
    axis: document.getElementById("axisLayer"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const FALLBACK_PRESETS = [
    { id: "brown", label: "Noam Brown's claim", source: "as stated on the podcast", startCost: 300000, endCost: 20, years: 2, note: "$300K → $20 in 2 years (illustrative instantiation)." },
    { id: "mathresult", label: "This week's math result", source: "illustrative, projected", startCost: 3000000, years: null, note: "$3M, projected on Brown's curve.", isProjected: true },
  ];

  let presets = FALLBACK_PRESETS;
  let brownFactor = Math.sqrt(300000 / 20);

  const state = {
    startCost: 300000,
    decline: brownFactor,
    unit: "coffee",
    coffee: 5,
    isProjected: false,
  };

  // ---------- math ----------

  function costAt(startCost, decline, t) {
    return startCost / Math.pow(decline, t);
  }

  function yearsToCross(startCost, decline, coffee) {
    if (startCost <= coffee) return 0;
    if (!(decline > 1)) return Infinity;
    return Math.log(startCost / coffee) / Math.log(decline);
  }

  function dateAfterYears(years) {
    return new Date(Date.now() + years * YEAR_MS);
  }

  function formatMoney(v) {
    if (v >= 1e6) return "$" + trimNum(v / 1e6) + "M";
    if (v >= 1e3) return "$" + trimNum(v / 1e3) + "K";
    return "$" + trimNum(v);
  }

  function trimNum(n) {
    const r = Math.round(n * 100) / 100;
    return r % 1 === 0 ? String(r) : String(r.toFixed(r * 10 % 1 === 0 ? 1 : 2));
  }

  function formatDate(d) {
    return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  }

  function formatYears(y) {
    if (y < 0.08) return "almost immediately";
    if (y < 1) {
      const months = Math.round(y * 12);
      return months + (months === 1 ? " month" : " months");
    }
    const years = Math.floor(y);
    const months = Math.round((y - years) * 12);
    if (months === 0) return years + (years === 1 ? " year" : " years");
    return years + "y " + months + "mo";
  }

  function unitOf() {
    return UNITS[state.unit];
  }

  // ---------- presets ----------

  async function loadPresets() {
    try {
      const res = await fetch("data/presets.json");
      const data = await res.json();
      presets = data;
      const brown = presets.find((p) => p.id === "brown");
      if (brown) brownFactor = Math.pow(brown.startCost / brown.endCost, 1 / brown.years);
      renderStrip();
    } catch (e) {
      // bundled fallback (FALLBACK_PRESETS) is already in use — nothing to do
    }
  }

  function getPreset(id) {
    return presets.find((p) => p.id === id);
  }

  // ---------- controls wiring ----------

  function setActivePreset(id) {
    els.presetBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.preset === id));
  }

  function updateProjectedBadge() {
    els.projectedBadge.hidden = !state.isProjected;
  }

  function applyPreset(id) {
    if (id === "custom") {
      setActivePreset("custom");
      state.isProjected = false;
      els.note.textContent = "Your own numbers — adjust the sliders to explore any scenario.";
      updateProjectedBadge();
      return;
    }
    const p = getPreset(id);
    if (!p) return;
    state.startCost = p.startCost;
    state.decline = p.years ? Math.pow(p.startCost / p.endCost, 1 / p.years) : brownFactor;
    state.isProjected = !!p.isProjected;
    syncInputsFromState();
    setActivePreset(id);
    els.note.textContent = `${p.note} (${p.source})`;
    updateProjectedBadge();
    render();
  }

  function syncInputsFromState() {
    els.startCost.value = trimNum(state.startCost);
    els.startCostSlider.value = Math.log10(state.startCost);
    els.decline.value = trimNum(state.decline);
    els.declineSlider.value = state.decline;
    els.coffee.value = trimNum(state.coffee);
    els.coffeeSlider.value = state.coffee;
  }

  function onManualEdit() {
    setActivePreset("custom");
    state.isProjected = false;
    els.note.textContent = "Your own numbers — adjust the sliders to explore any scenario.";
    updateProjectedBadge();
  }

  function clampNum(v, min, fallback) {
    const n = parseFloat(v);
    if (!isFinite(n) || n < min) return fallback;
    return n;
  }

  els.startCost.addEventListener("input", () => {
    state.startCost = clampNum(els.startCost.value, 0.01, state.startCost);
    els.startCostSlider.value = Math.log10(Math.max(state.startCost, 1));
    onManualEdit();
    render();
  });
  els.startCostSlider.addEventListener("input", () => {
    state.startCost = Math.pow(10, parseFloat(els.startCostSlider.value));
    els.startCost.value = trimNum(state.startCost);
    onManualEdit();
    render();
  });

  els.decline.addEventListener("input", () => {
    state.decline = clampNum(els.decline.value, 1.01, state.decline);
    els.declineSlider.value = state.decline;
    onManualEdit();
    render();
  });
  els.declineSlider.addEventListener("input", () => {
    state.decline = parseFloat(els.declineSlider.value);
    els.decline.value = trimNum(state.decline);
    onManualEdit();
    render();
  });

  els.coffee.addEventListener("input", () => {
    state.coffee = clampNum(els.coffee.value, unitOf().min, state.coffee);
    els.coffeeSlider.value = state.coffee;
    render();
    renderStrip();
  });
  els.coffeeSlider.addEventListener("input", () => {
    state.coffee = parseFloat(els.coffeeSlider.value);
    els.coffee.value = trimNum(state.coffee);
    render();
    renderStrip();
  });

  els.presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  function applyUnit(id) {
    const u = UNITS[id];
    if (!u) return;
    state.unit = id;
    state.coffee = u.default;
    els.coffee.min = u.min;
    els.coffee.step = u.step;
    els.coffeeSlider.min = u.min;
    els.coffeeSlider.max = u.max;
    els.coffeeSlider.step = u.step;
    syncInputsFromState();
    els.unitLabel.textContent = `Price of a ${u.noun}`;
    els.unitCaption.textContent = u.caption;
    if (els.heroCup) els.heroCup.textContent = u.icon;
    els.unitBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.unit === id));
    render();
    renderStrip();
  }

  els.unitBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyUnit(btn.dataset.unit));
  });

  // ---------- chart ----------

  const svgNS = "http://www.w3.org/2000/svg";
  const PAD = { left: 70, right: 24, top: 20, bottom: 40 };
  const VB_W = 800, VB_H = 440;

  function el(tag, attrs) {
    const n = document.createElementNS(svgNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function clearLayer(g) {
    while (g.firstChild) g.removeChild(g.firstChild);
  }

  function render() {
    const { startCost, decline, coffee } = state;
    const u = unitOf();
    const yearlyCoffee = coffee * 365;
    const tCrossRaw = yearsToCross(startCost, decline, coffee);
    const tCross = isFinite(tCrossRaw) ? Math.max(tCrossRaw, 0) : Infinity;
    const tYearlyRaw = yearsToCross(startCost, decline, yearlyCoffee);
    const tYearly = isFinite(tYearlyRaw) ? Math.max(tYearlyRaw, 0) : Infinity;

    const furthest = Math.max(isFinite(tCross) ? tCross : 0, isFinite(tYearly) ? tYearly : 0);
    let tMax = furthest > 0 ? furthest * 1.25 : MAX_VIEW_YEARS;
    tMax = Math.min(Math.max(tMax, 1), MAX_VIEW_YEARS);

    const yMax = Math.max(startCost, yearlyCoffee) * 1.4;
    const yMin = Math.min(coffee, startCost) * 0.5;
    const logMax = Math.log10(yMax);
    const logMin = Math.log10(Math.max(yMin, 0.01));

    const plotW = VB_W - PAD.left - PAD.right;
    const plotH = VB_H - PAD.top - PAD.bottom;

    function X(t) { return PAD.left + (t / tMax) * plotW; }
    function Y(cost) {
      const l = Math.log10(Math.max(cost, 1e-6));
      const frac = (l - logMin) / (logMax - logMin);
      return PAD.top + plotH - frac * plotH;
    }

    drawGrid(logMin, logMax, tMax, X, Y);
    drawYearlyLine(yearlyCoffee, Y, plotW, u);
    drawCoffeeLine(coffee, Y, plotW, u);
    drawCurve(startCost, decline, tMax, X, Y);
    drawMarker(tCross, coffee, tMax, X, Y);
    drawYearlyMarker(tYearly, yearlyCoffee, tMax, X, Y);

    els.crossLabel.textContent = `Crosses the ${u.noun} line`;
    els.yearlyCrossLabel.textContent = `Crosses a year of daily ${u.plural}`;

    // readout
    if (startCost <= coffee) {
      els.crossDate.textContent = "Already there";
      els.crossSub.textContent = `${formatMoney(startCost)} is already at or below ${formatMoney(coffee)}`;
    } else if (!isFinite(tCross)) {
      els.crossDate.textContent = "Never, at this rate";
      els.crossSub.textContent = "Decline needs to be greater than 1× per year";
    } else {
      els.crossDate.textContent = formatDate(dateAfterYears(tCross));
      els.crossSub.textContent = `in about ${formatYears(tCross)}`;
    }

    if (startCost <= yearlyCoffee) {
      els.yearlyCrossDate.textContent = "Already there";
      els.yearlyCrossSub.textContent = `${formatMoney(startCost)} is already at or below ${formatMoney(yearlyCoffee)}`;
    } else if (!isFinite(tYearly)) {
      els.yearlyCrossDate.textContent = "Never, at this rate";
      els.yearlyCrossSub.textContent = "Decline needs to be greater than 1× per year";
    } else {
      els.yearlyCrossDate.textContent = formatDate(dateAfterYears(tYearly));
      els.yearlyCrossSub.textContent = `in about ${formatYears(tYearly)}`;
    }
  }

  function drawGrid(logMin, logMax, tMax, X, Y) {
    clearLayer(layers.grid);
    clearLayer(layers.axis);

    const startPow = Math.floor(logMin);
    const endPow = Math.ceil(logMax);
    for (let p = startPow; p <= endPow; p++) {
      const val = Math.pow(10, p);
      const y = Y(val);
      if (y < PAD.top - 1 || y > VB_H - PAD.bottom + 1) continue;
      layers.grid.appendChild(el("line", {
        class: "grid-line", x1: PAD.left, x2: VB_W - PAD.right, y1: y, y2: y,
      }));
      layers.axis.appendChild(labelText(formatMoney(val), PAD.left - 10, y + 4, "end"));
    }

    const step = tMax <= 3 ? 0.5 : (tMax <= 6 ? 1 : 2);
    for (let t = 0; t <= tMax + 0.001; t += step) {
      const x = X(t);
      layers.axis.appendChild(labelText(
        (t === 0 ? "today" : "+" + trimNum(t) + "y"),
        x, VB_H - PAD.bottom + 24, "middle"
      ));
    }
    layers.axis.appendChild(labelText("← time from today", VB_W / 2, VB_H - 6, "middle", true));
  }

  function labelText(str, x, y, anchor, muted) {
    const t = el("text", { class: muted ? "axis-label" : "grid-label", x, y, "text-anchor": anchor || "start" });
    t.textContent = str;
    return t;
  }

  function drawCoffeeLine(coffee, Y, plotW, u) {
    clearLayer(layers.coffee);
    const y = Y(coffee);
    layers.coffee.appendChild(el("line", {
      class: "coffee-line", x1: PAD.left, x2: VB_W - PAD.right, y1: y, y2: y,
    }));
    const label = el("text", { class: "coffee-label", x: PAD.left + 6, y: y - 8, "text-anchor": "start" });
    label.textContent = `${u.icon} ${u.noun} — ${formatMoney(state.coffee)}`;
    layers.coffee.appendChild(label);
  }

  function drawYearlyLine(yearlyCoffee, Y, plotW, u) {
    clearLayer(layers.yearly);
    const y = Y(yearlyCoffee);
    layers.yearly.appendChild(el("line", {
      class: "yearly-line", x1: PAD.left, x2: VB_W - PAD.right, y1: y, y2: y,
    }));
    const label = el("text", { class: "yearly-label", x: VB_W - PAD.right - 6, y: y - 8, "text-anchor": "end" });
    label.textContent = `📅 a year of daily ${u.plural} — ${formatMoney(yearlyCoffee)}`;
    layers.yearly.appendChild(label);
  }

  function drawYearlyMarker(tYearly, yearlyCoffee, tMax, X, Y) {
    clearLayer(layers.yearlyMarker);
    if (!isFinite(tYearly) || tYearly > tMax + 0.0001) return;
    const x = X(tYearly), y = Y(yearlyCoffee);
    layers.yearlyMarker.appendChild(el("line", {
      class: "yearly-cross-guide", x1: x, x2: x, y1: y, y2: VB_H - PAD.bottom,
    }));
    layers.yearlyMarker.appendChild(el("circle", { class: "yearly-cross-dot", cx: x, cy: y, r: 6 }));
  }

  function drawCurve(startCost, decline, tMax, X, Y) {
    clearLayer(layers.curve);
    const steps = 80;
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * tMax;
      const c = costAt(startCost, decline, t);
      const x = X(t), y = Y(c);
      d += (i === 0 ? "M" : "L") + x.toFixed(2) + "," + y.toFixed(2) + " ";
    }
    const path = el("path", { class: "cost-curve", d });
    layers.curve.appendChild(path);

    const len = path.getTotalLength();
    if (reduceMotion) {
      path.style.strokeDasharray = "none";
    } else {
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.getBoundingClientRect(); // force reflow
      path.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.3,.7,.2,1)";
      requestAnimationFrame(() => { path.style.strokeDashoffset = "0"; });
    }
  }

  function drawMarker(tCross, coffee, tMax, X, Y) {
    clearLayer(layers.marker);
    if (!isFinite(tCross) || tCross > tMax + 0.0001) {
      const t = el("text", { class: "past-text", x: VB_W - PAD.right, y: PAD.top + 16, "text-anchor": "end" });
      t.textContent = isFinite(tCross) ? "" : `beyond ${MAX_VIEW_YEARS}y at this rate`;
      if (t.textContent) layers.marker.appendChild(t);
      return;
    }
    const x = X(tCross), y = Y(coffee);
    layers.marker.appendChild(el("line", {
      class: "cross-guide", x1: x, x2: x, y1: y, y2: VB_H - PAD.bottom,
    }));
    layers.marker.appendChild(el("circle", { class: "cross-dot", cx: x, cy: y, r: 6 }));
    const label = el("text", {
      class: "cross-text", x: Math.min(x + 10, VB_W - PAD.right - 4), y: y - 12,
      "text-anchor": x > VB_W - 140 ? "end" : "start",
    });
    label.textContent = tCross <= 0.01 ? "already here" : formatDate(dateAfterYears(tCross));
    layers.marker.appendChild(label);
  }

  // ---------- strip ----------

  function renderStrip() {
    const cards = [];

    const brown = getPreset("brown");
    if (brown) {
      const bFactor = Math.pow(brown.startCost / brown.endCost, 1 / brown.years);
      cards.push(cardFor("Noam Brown's claim", "as stated on the podcast", brown.startCost, bFactor, false));
    }
    const math = getPreset("mathresult");
    if (math) {
      cards.push(cardFor("This week's math result", "illustrative + projected", math.startCost, brownFactor, false));
    }
    cards.push(cardFor("Your scenario", "live", state.startCost, state.decline, true));

    els.strip.innerHTML = "";
    cards.forEach((c) => els.strip.appendChild(c));

    renderHeroChips();
  }

  function renderHeroChips() {
    const chips = [];
    [getPreset("brown"), getPreset("mathresult")].forEach((p) => {
      if (!p) return;
      const decline = p.endCost ? Math.pow(p.startCost / p.endCost, 1 / p.years) : brownFactor;
      const t = yearsToCross(p.startCost, decline, state.coffee);
      const text = p.startCost <= state.coffee
        ? "already there"
        : (!isFinite(t) ? "never" : formatDate(dateAfterYears(t)));
      const qualifier = p.isProjected ? "projected" : "as stated";
      const chip = document.createElement("span");
      chip.className = "hero-chip";
      chip.innerHTML = `<strong>${p.label}</strong> ${text} <span class="hero-chip-tag">(${qualifier})</span>`;
      chips.push(chip);
    });
    els.heroChips.innerHTML = "";
    chips.forEach((c) => els.heroChips.appendChild(c));
  }

  function cardFor(name, tag, startCost, decline, isLive) {
    const t = yearsToCross(startCost, decline, state.coffee);
    const div = document.createElement("div");
    div.className = "strip-card" + (isLive ? " is-live" : "");
    const crossText = startCost <= state.coffee
      ? "already there"
      : (!isFinite(t) ? "never at this rate" : formatDate(dateAfterYears(t)));
    div.innerHTML = `
      <span class="tag">${tag}</span>
      <h3>${name}</h3>
      <p class="cost-line">${formatMoney(startCost)} ÷ ${trimNum(decline)}×/yr</p>
      <p class="cross">${crossText}</p>
    `;
    return div;
  }

  // ---------- worker-equivalent projector (generic illustrative extension, no episode cited) ----------

  const workerState = { spend: 8200, price: 2.5, decline: 6 };

  function formatCount(n) {
    if (n >= 1e6) return trimNum(n / 1e6) + "M";
    if (n >= 1e3) return Math.round(n).toLocaleString();
    return trimNum(n);
  }

  function renderWorker() {
    const today = workerState.spend / workerState.price;
    const next = today * workerState.decline;
    els.workerToday.textContent = "≈ " + formatCount(today);
    els.workerNext.textContent = "≈ " + formatCount(next);

    // Linear bar widths (today:next ratio), floored so the smaller bar stays visible.
    const pctToday = Math.max(3, Math.min(100, (today / next) * 100));
    els.workerBarToday.style.width = pctToday + "%";
    els.workerBarNext.style.width = "100%";
    els.workerBarScale.textContent = `Bars are linear and show the ${trimNum(workerState.decline)}× ratio directly — "today" is floored at a minimum visible width when the gap is large; read the exact counts above for the real numbers.`;
  }

  function onWorkerEdit() {
    renderWorker();
  }

  els.workerSpend.addEventListener("input", () => {
    workerState.spend = clampNum(els.workerSpend.value, 1, workerState.spend);
    els.workerSpendSlider.value = Math.log10(Math.max(workerState.spend, 1));
    onWorkerEdit();
  });
  els.workerSpendSlider.addEventListener("input", () => {
    workerState.spend = Math.pow(10, parseFloat(els.workerSpendSlider.value));
    els.workerSpend.value = trimNum(workerState.spend);
    onWorkerEdit();
  });

  els.workerPrice.addEventListener("input", () => {
    workerState.price = clampNum(els.workerPrice.value, 0.01, workerState.price);
    els.workerPriceSlider.value = workerState.price;
    onWorkerEdit();
  });
  els.workerPriceSlider.addEventListener("input", () => {
    workerState.price = parseFloat(els.workerPriceSlider.value);
    els.workerPrice.value = trimNum(workerState.price);
    onWorkerEdit();
  });

  els.workerDecline.addEventListener("input", () => {
    workerState.decline = clampNum(els.workerDecline.value, 1.01, workerState.decline);
    els.workerDeclineSlider.value = workerState.decline;
    onWorkerEdit();
  });
  els.workerDeclineSlider.addEventListener("input", () => {
    workerState.decline = parseFloat(els.workerDeclineSlider.value);
    els.workerDecline.value = trimNum(workerState.decline);
    onWorkerEdit();
  });

  // ---------- shareable URL ----------

  function updateURL() {
    const params = new URLSearchParams();
    params.set("startCost", trimNum(state.startCost));
    params.set("decline", trimNum(state.decline));
    params.set("coffee", trimNum(state.coffee));
    params.set("unit", state.unit);
    history.replaceState(null, "", `${location.pathname}?${params.toString()}`);
  }

  function applyStateFromURL() {
    const params = new URLSearchParams(location.search);
    if (!params.has("startCost") && !params.has("decline") && !params.has("coffee")) return false;

    const unit = params.get("unit");
    if (unit && UNITS[unit]) applyUnit(unit);

    const startCost = parseFloat(params.get("startCost"));
    if (isFinite(startCost) && startCost > 0) state.startCost = startCost;
    const decline = parseFloat(params.get("decline"));
    if (isFinite(decline) && decline > 1) state.decline = decline;
    const coffee = parseFloat(params.get("coffee"));
    if (isFinite(coffee) && coffee > 0) state.coffee = coffee;

    state.isProjected = false;
    syncInputsFromState();
    setActivePreset("custom");
    els.note.textContent = "Loaded from a shared link — adjust the sliders to explore further.";
    updateProjectedBadge();
    return true;
  }

  if (els.shareBtn) {
    els.shareBtn.addEventListener("click", async () => {
      updateURL();
      const original = els.shareBtn.textContent;
      try {
        await navigator.clipboard.writeText(location.href);
        els.shareBtn.classList.add("is-copied");
        els.shareBtn.textContent = "✓ Link copied";
      } catch (e) {
        els.shareBtn.classList.add("is-error");
        els.shareBtn.textContent = "⚠ Couldn't copy — link is in the address bar";
      }
      setTimeout(() => {
        els.shareBtn.classList.remove("is-copied", "is-error");
        els.shareBtn.textContent = original;
      }, 1800);
    });
  }

  // ---------- init ----------

  const loadedFromURL = applyStateFromURL();
  syncInputsFromState();
  if (!loadedFromURL) {
    setActivePreset("brown");
    els.note.textContent = "Peter Diamandis, citing Noam Brown: a frontier AI result that cost “hundreds of thousands of dollars” (shown here as $300K) became doable for about $20 within roughly two years. (as stated on the podcast, exact starting figure is an illustrative instantiation)";
  }
  updateProjectedBadge();
  render();
  renderStrip();
  renderWorker();
  updateURL();
  loadPresets();

  window.addEventListener("resize", render);
})();
