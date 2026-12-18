(function () {
  "use strict";

  // Figures stated on the podcast (verified: true in IDEA.json). Bundled inline so the
  // page works with no fetch/build step; a copy also lives in data/figures.json.
  var FIGURES = {
    energy: { timestamp: "00:39:48", said: "query used only 0.33 watt hours of electricity", speaker: "Peter Diamandis" },
    water: { timestamp: "00:39:48", said: "0.002 milliliters of onsite water", speaker: "Peter Diamandis" },
    tv: { timestamp: "00:40:11", said: "every query used about 15 seconds of TV watching", speaker: "Peter Diamandis" },
    hamburger: { timestamp: "00:40:11", said: "2,400 liters of water to manufacture that", speaker: "Peter Diamandis" },
    ratio: { timestamp: "00:40:11", said: "1.2 billion times more water than a query", speaker: "Peter Diamandis" },
    shower: { timestamp: "00:42:16", said: "30 million queries per shower", speaker: "Peter Diamandis" },
    golf: { timestamp: "00:40:48", said: "golf courses use about 50 times the amount of water", speaker: "Salim" }
  };

  var ENERGY_PER_QUERY_WH = 0.33;
  var WATER_PER_QUERY_ML = 0.002;
  var TV_SECONDS_PER_QUERY = 15;
  var HAMBURGER_WATER_ML = 2400 * 1000; // 2,400 liters
  var MAX_VISIBLE_SEEDS = 320;

  var queriesEl = document.getElementById("queries");
  var queryValueEl = document.getElementById("queryValue");
  var seedVolumeEl = document.getElementById("seedVolume");
  var showerVolumeEl = document.getElementById("showerVolume");
  var taskInputEl = document.getElementById("taskInput");

  var seedFieldEl = document.getElementById("seedField");
  var seedOverflowEl = document.getElementById("seedOverflow");
  var waterValueEl = document.getElementById("waterValue");
  var seedCountEl = document.getElementById("seedCount");
  var energyValueEl = document.getElementById("energyValue");
  var tvTimeEl = document.getElementById("tvTime");
  var tvReadoutEl = document.getElementById("tvReadout");
  var hamburgerYearsEl = document.getElementById("hamburgerYears");
  var showerYearsEl = document.getElementById("showerYears");
  var ratioCheckEl = document.getElementById("ratioCheck");
  var valueQueriesEl = document.getElementById("valueQueries");
  var valueEnergyEl = document.getElementById("valueEnergy");
  var valueTvEl = document.getElementById("valueTv");

  function formatNumber(n, maxFrac) {
    return n.toLocaleString(undefined, { maximumFractionDigits: maxFrac == null ? 2 : maxFrac });
  }

  function formatYears(years) {
    if (years >= 1000) return formatNumber(years, 0) + " years";
    if (years >= 1) return formatNumber(years, 1) + " years";
    var days = years * 365;
    if (days >= 1) return formatNumber(days, 1) + " days";
    return formatNumber(days * 24, 1) + " hours";
  }

  function formatClock(totalSeconds) {
    var h = Math.floor(totalSeconds / 3600);
    var m = Math.floor((totalSeconds % 3600) / 60);
    var s = Math.floor(totalSeconds % 60);
    function pad(v) { return String(v).padStart(2, "0"); }
    return pad(h) + ":" + pad(m) + ":" + pad(s);
  }

  function formatDuration(totalSeconds) {
    if (totalSeconds < 60) return formatNumber(totalSeconds, 0) + " sec";
    if (totalSeconds < 3600) return formatNumber(totalSeconds / 60, 1) + " min";
    return formatNumber(totalSeconds / 3600, 1) + " hr";
  }

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var activeAnimations = {};

  function animateValue(key, from, to, duration, onFrame) {
    if (activeAnimations[key]) cancelAnimationFrame(activeAnimations[key]);
    if (prefersReducedMotion || from === to) {
      onFrame(to);
      return;
    }
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / duration);
      onFrame(from + (to - from) * t);
      if (t < 1) {
        activeAnimations[key] = requestAnimationFrame(step);
      } else {
        delete activeAnimations[key];
      }
    }
    activeAnimations[key] = requestAnimationFrame(step);
  }

  function clampToField(el, fallback) {
    var v = parseFloat(el.value);
    var min = parseFloat(el.min);
    var max = parseFloat(el.max);
    if (!isFinite(v)) return fallback;
    if (isFinite(min) && v < min) v = min;
    if (isFinite(max) && v > max) v = max;
    return v;
  }

  function renderSeeds(count) {
    count = Math.max(0, count);
    var visible = Math.min(count, MAX_VISIBLE_SEEDS);
    var currentDots = seedFieldEl.children.length;
    if (currentDots < visible) {
      var frag = document.createDocumentFragment();
      for (var i = currentDots; i < visible; i++) {
        var dot = document.createElement("span");
        dot.className = "seed-dot";
        frag.appendChild(dot);
      }
      seedFieldEl.appendChild(frag);
    } else if (currentDots > visible) {
      for (var j = currentDots; j > visible; j--) {
        seedFieldEl.removeChild(seedFieldEl.lastChild);
      }
    }
    seedOverflowEl.textContent = count > MAX_VISIBLE_SEEDS
      ? "+" + formatNumber(count - MAX_VISIBLE_SEEDS, 0) + " more"
      : "";
  }

  var lastSeedCount = 0;
  var lastTvSeconds = 0;

  function update() {
    var n = parseInt(queriesEl.value, 10);
    queryValueEl.textContent = formatNumber(n, 0);

    var seedVolume = clampToField(seedVolumeEl, 0.002);
    var showerVolumeL = clampToField(showerVolumeEl, 65);

    var dailyWaterML = n * WATER_PER_QUERY_ML;
    var dailyEnergyWh = n * ENERGY_PER_QUERY_WH;
    var dailyTvSeconds = n * TV_SECONDS_PER_QUERY;

    waterValueEl.textContent = formatNumber(dailyWaterML, 3);
    var seedCount = Math.max(0, Math.round(dailyWaterML / seedVolume));
    animateValue("seed", lastSeedCount, seedCount, 400, function (v) {
      var rounded = Math.round(v);
      seedCountEl.textContent = formatNumber(rounded, 0);
      renderSeeds(rounded);
    });
    lastSeedCount = seedCount;

    energyValueEl.textContent = formatNumber(dailyEnergyWh, 2);
    animateValue("tv", lastTvSeconds, dailyTvSeconds, 400, function (v) {
      tvTimeEl.textContent = formatClock(v);
    });
    lastTvSeconds = dailyTvSeconds;
    tvReadoutEl.textContent = formatDuration(dailyTvSeconds);

    var daysToHamburger = HAMBURGER_WATER_ML / dailyWaterML;
    hamburgerYearsEl.textContent = formatYears(daysToHamburger / 365);

    var showerVolumeML = showerVolumeL * 1000;
    var daysToShower = showerVolumeML / dailyWaterML;
    showerYearsEl.textContent = formatYears(daysToShower / 365);

    ratioCheckEl.textContent = formatNumber(HAMBURGER_WATER_ML / WATER_PER_QUERY_ML, 0);

    valueQueriesEl.textContent = formatNumber(n, 0);
    valueEnergyEl.textContent = formatNumber(dailyEnergyWh, 2);
    valueTvEl.textContent = formatDuration(dailyTvSeconds);
  }

  queriesEl.addEventListener("input", update);
  seedVolumeEl.addEventListener("input", update);
  showerVolumeEl.addEventListener("input", update);

  // --- View toggle ---
  var btnResource = document.getElementById("btnResource");
  var btnValue = document.getElementById("btnValue");
  var resourceView = document.getElementById("resourceView");
  var valueView = document.getElementById("valueView");

  function showResource() {
    btnResource.classList.add("active");
    btnValue.classList.remove("active");
    resourceView.classList.remove("hidden");
    valueView.classList.add("hidden");
  }

  function showValue() {
    btnValue.classList.add("active");
    btnResource.classList.remove("active");
    valueView.classList.remove("hidden");
    resourceView.classList.add("hidden");
  }

  btnResource.addEventListener("click", showResource);
  btnValue.addEventListener("click", showValue);

  // --- Task label echo (purely cosmetic, no invented figures) ---
  var valueTaskEchoEl = document.getElementById("valueTaskEcho");
  function updateTaskLabel() {
    var task = taskInputEl.value.trim();
    valueTaskEchoEl.textContent = task ? ('on "' + task + '"') : "on whatever you typed above";
  }
  taskInputEl.addEventListener("input", updateTaskLabel);

  // --- Tooltips ---
  var popover = document.getElementById("tooltipPopover");
  var activeBtn = null;

  var shownAt = 0;

  function hideTooltip() {
    popover.hidden = true;
    activeBtn = null;
  }

  function showTooltip(btn) {
    var key = btn.getAttribute("data-tip");
    var f = FIGURES[key];
    if (!f) return;
    popover.textContent = "“" + f.said + "” — " + f.speaker + ", at " + f.timestamp + " in the episode.";
    popover.hidden = false;
    var rect = btn.getBoundingClientRect();
    var top = rect.bottom + 8;
    var left = Math.min(rect.left, window.innerWidth - 296);
    left = Math.max(8, left);
    if (top + 80 > window.innerHeight) {
      top = rect.top - 80;
    }
    popover.style.top = top + "px";
    popover.style.left = left + "px";
    activeBtn = btn;
    shownAt = Date.now();
  }

  // --- First-visit tip ---
  var firstTipEl = document.getElementById("firstTip");
  var tipDismissEl = document.getElementById("tipDismiss");

  function dismissFirstTip() {
    if (firstTipEl) firstTipEl.classList.add("hidden");
  }

  if (tipDismissEl) tipDismissEl.addEventListener("click", dismissFirstTip);

  document.querySelectorAll(".info-btn").forEach(function (btn) {
    var key = btn.getAttribute("data-tip");
    var f = FIGURES[key];
    if (f) btn.title = "“" + f.said + "” — " + f.speaker + ", at " + f.timestamp;

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      showTooltip(btn);
      dismissFirstTip();
    });
    btn.addEventListener("focus", function () { showTooltip(btn); });
    btn.addEventListener("blur", function () { hideTooltip(); });
  });

  document.addEventListener("click", function (e) {
    if (!popover.hidden && !popover.contains(e.target)) hideTooltip();
  });
  window.addEventListener("scroll", function () {
    if (Date.now() - shownAt > 200) hideTooltip();
  }, { passive: true });

  update();
})();
