(() => {
  "use strict";

  const WORDS_URL = "data/words.json";
  const FALLBACK_WORDS = [
    "CIPHER", "ORBIT", "SECRET", "ROCKET", "GALAXY",
    "QUANTUM", "NEURAL", "WHISPER", "SHADOW", "ZENITH",
    "GLACIER", "PHOENIX", "MIRROR", "ECLIPSE", "THUNDER",
    "VELVET", "COMET", "NEBULA", "CRYPTIC", "SILENCE"
  ];
  const LENGTH_PENALTY_MS = 600;
  const SOFTMAX_TEMP = 260;

  let wordList = FALLBACK_WORDS.slice();

  // ---- elements ----
  const trainSentenceEl = document.getElementById("trainSentence");
  const trainInput = document.getElementById("trainInput");
  const trainProgress = document.getElementById("trainProgress");
  const trainStatus = document.getElementById("trainStatus");
  const guessPanel = document.getElementById("panel-guess");
  const revealListBtn = document.getElementById("revealListBtn");
  const wordListEl = document.getElementById("wordList");
  const guessInput = document.getElementById("guessInput");
  const guessBtn = document.getElementById("guessBtn");
  const resetGuessBtn = document.getElementById("resetGuessBtn");
  const resultsEl = document.getElementById("results");
  const guessListEl = document.getElementById("guessList");
  const revealTypedBtn = document.getElementById("revealTypedBtn");
  const revealAnswerEl = document.getElementById("revealAnswer");
  const guessError = document.getElementById("guessError");

  const micBtn = document.getElementById("micBtn");
  const micStopBtn = document.getElementById("micStopBtn");
  const micLive = document.getElementById("micLive");
  const micError = document.getElementById("micError");
  const canvas = document.getElementById("waveCanvas");
  const clickCountEl = document.getElementById("clickCount");
  const micStateEl = document.getElementById("micState");

  const targetSentence = trainSentenceEl.textContent.trim();

  // ---- training: capture keydown timings per character ----
  let trainEvents = []; // {char, t}
  let trainDone = false;
  let perCharAvg = {}; // lowercase char -> avg flight ms
  let globalAvg = 180; // fallback

  function normalize(s) {
    return s.replace(/\s+/g, " ").trim().toLowerCase();
  }

  trainInput.addEventListener("keydown", (e) => {
    if (trainDone) return;
    if (e.key === "Backspace") {
      trainEvents.pop();
      return;
    }
    if (e.key.length === 1) {
      trainEvents.push({ char: e.key, t: performance.now() });
    }
  });

  trainInput.addEventListener("input", () => {
    if (trainDone) return;
    const val = trainInput.value;
    const pct = Math.min(100, Math.round((val.length / targetSentence.length) * 100));
    trainProgress.style.width = pct + "%";
    trainStatus.textContent = pct + "%";

    if (normalize(val) === normalize(targetSentence)) {
      finishTraining();
    }
  });

  function finishTraining() {
    trainDone = true;
    trainInput.disabled = true;
    trainProgress.style.width = "100%";
    trainStatus.textContent = "learned ✓";

    const buckets = {};
    const allFlights = [];
    for (let i = 1; i < trainEvents.length; i++) {
      const prev = trainEvents[i - 1];
      const cur = trainEvents[i];
      const flight = cur.t - prev.t;
      if (flight <= 0 || flight > 3000) continue; // ignore pauses/outliers
      const key = cur.char.toLowerCase();
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(flight);
      allFlights.push(flight);
    }
    Object.keys(buckets).forEach((k) => {
      const arr = buckets[k];
      perCharAvg[k] = arr.reduce((a, b) => a + b, 0) / arr.length;
    });
    if (allFlights.length) {
      globalAvg = allFlights.reduce((a, b) => a + b, 0) / allFlights.length;
    }

    unlockGuessPanel();
  }

  function unlockGuessPanel() {
    guessPanel.removeAttribute("aria-disabled");
    guessInput.disabled = false;
    guessInput.placeholder = "Type your secret word…";
    guessBtn.disabled = false;
    resetGuessBtn.disabled = false;
    guessInput.focus();
  }

  // ---- word list reveal ----
  function renderWordList() {
    wordListEl.innerHTML = "";
    wordList.forEach((w) => {
      const li = document.createElement("li");
      li.textContent = w;
      wordListEl.appendChild(li);
    });
  }

  revealListBtn.addEventListener("click", () => {
    const hidden = wordListEl.hasAttribute("hidden");
    if (hidden) {
      renderWordList();
      wordListEl.removeAttribute("hidden");
      revealListBtn.textContent = "Hide the word list";
    } else {
      wordListEl.setAttribute("hidden", "");
      revealListBtn.textContent = "Show the 20 possible words";
    }
  });

  // ---- guess capture ----
  let guessEvents = [];

  guessInput.addEventListener("keydown", (e) => {
    if (e.key === "Backspace") {
      guessEvents.pop();
      return;
    }
    if (e.key.length === 1) {
      guessEvents.push({ char: e.key, t: performance.now() });
    }
  });

  function resetGuess() {
    guessEvents = [];
    guessInput.value = "";
    resultsEl.setAttribute("hidden", "");
    revealAnswerEl.setAttribute("hidden", "");
    revealAnswerEl.textContent = "";
    guessError.setAttribute("hidden", "");
    guessInput.disabled = false;
    guessInput.focus();
  }

  resetGuessBtn.addEventListener("click", resetGuess);

  function avgFor(ch) {
    const k = ch.toLowerCase();
    return perCharAvg[k] !== undefined ? perCharAvg[k] : globalAvg;
  }

  function predictedTotal(word) {
    let total = 0;
    for (let i = 1; i < word.length; i++) {
      total += avgFor(word[i]);
    }
    return total;
  }

  function runGuess() {
    if (guessEvents.length < 2) {
      guessError.removeAttribute("hidden");
      return;
    }
    guessError.setAttribute("hidden", "");
    const actualTotal = guessEvents[guessEvents.length - 1].t - guessEvents[0].t;
    const typedCount = guessEvents.length;
    const typedWord = guessEvents.map((e) => e.char).join("");

    const scored = wordList.map((w) => {
      const predicted = predictedTotal(w);
      const lenDiff = Math.abs(w.length - typedCount);
      const distance = Math.abs(predicted - actualTotal) + lenDiff * LENGTH_PENALTY_MS;
      return { word: w, distance };
    });

    const weights = scored.map((s) => Math.exp(-s.distance / SOFTMAX_TEMP));
    const sumW = weights.reduce((a, b) => a + b, 0) || 1;
    const withPct = scored.map((s, i) => ({ word: s.word, pct: (weights[i] / sumW) * 100 }));
    withPct.sort((a, b) => b.pct - a.pct);
    const top5 = withPct.slice(0, 5);

    renderGuesses(top5);
    revealAnswerEl.textContent = "You typed: " + typedWord.toUpperCase();
    revealAnswerEl.setAttribute("hidden", "");
    guessInput.disabled = true;
  }

  function renderGuesses(top5) {
    guessListEl.innerHTML = "";
    const maxPct = Math.max(...top5.map((g) => g.pct), 0.0001);
    top5.forEach((g, idx) => {
      const li = document.createElement("li");
      li.className = "guess-row";
      const barWidth = (g.pct / maxPct) * 100;
      li.innerHTML =
        '<span class="guess-rank">#' + (idx + 1) + '</span>' +
        '<span class="guess-word">' + g.word + '</span>' +
        '<span class="guess-bar-track"><span class="guess-bar-fill" style="width:' + barWidth.toFixed(0) + '%"></span></span>' +
        '<span class="guess-pct">' + g.pct.toFixed(1) + '%</span>';
      guessListEl.appendChild(li);
    });
    resultsEl.removeAttribute("hidden");
  }

  guessBtn.addEventListener("click", runGuess);
  guessInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runGuess();
    }
  });

  revealTypedBtn.addEventListener("click", () => {
    revealAnswerEl.toggleAttribute("hidden");
  });

  // ---- load word list (bundled fallback already in place) ----
  fetch(WORDS_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.words) && data.words.length) {
        wordList = data.words;
      }
    })
    .catch(() => { /* keep fallback */ });

  // ---- microphone mode: rolling amplitude strip + simple click detector ----
  let micActive = false;
  let audioCtx, analyser, rafId, micStream;
  const STRIP_LEN = 240;
  let levels = new Array(STRIP_LEN).fill(0);
  let marks = new Array(STRIP_LEN).fill(false);
  let framesSinceClick = 999;
  const CLICK_THRESHOLD = 0.32;
  const REFRACTORY_FRAMES = 10;
  let clickCount = 0;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * (window.devicePixelRatio || 1)));
    canvas.height = Math.max(1, Math.round(140 * (window.devicePixelRatio || 1)));
  }

  async function enableMic() {
    micError.setAttribute("hidden", "");
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      micActive = true;
      micLive.removeAttribute("hidden");
      micBtn.textContent = "Microphone mode on";
      micBtn.disabled = true;
      resizeCanvas();
      drawLoop();
    } catch (err) {
      micError.textContent = "Microphone unavailable (" + (err && err.message ? err.message : "permission denied") + "). Timing-only mode still works above.";
      micError.removeAttribute("hidden");
    }
  }

  function disableMic() {
    micActive = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (micStream) {
      micStream.getTracks().forEach((track) => track.stop());
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
    }
    levels = new Array(STRIP_LEN).fill(0);
    marks = new Array(STRIP_LEN).fill(false);
    framesSinceClick = 999;
    clickCount = 0;
    clickCountEl.textContent = "0";
    micLive.setAttribute("hidden", "");
    micBtn.textContent = "Enable microphone mode";
    micBtn.disabled = false;
  }

  function drawLoop() {
    if (!micActive) return;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);

    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const dev = Math.abs(data[i] - 128) / 128;
      if (dev > peak) peak = dev;
    }

    let clicked = false;
    framesSinceClick++;
    if (peak > CLICK_THRESHOLD && framesSinceClick > REFRACTORY_FRAMES) {
      clicked = true;
      framesSinceClick = 0;
      clickCount++;
      clickCountEl.textContent = String(clickCount);
    }

    levels.push(peak);
    levels.shift();
    marks.push(clicked);
    marks.shift();

    renderWave();
    rafId = requestAnimationFrame(drawLoop);
  }

  function renderWave() {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    ctx.fillStyle = bg || "#060a08";
    ctx.fillRect(0, 0, w, h);

    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dff8a";
    const danger = getComputedStyle(document.documentElement).getPropertyValue("--danger").trim() || "#ff5a6e";

    const mid = h / 2;
    const stepX = w / STRIP_LEN;

    ctx.beginPath();
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, w / 400);
    for (let i = 0; i < STRIP_LEN; i++) {
      const x = i * stepX;
      const y = mid - levels[i] * mid * 0.95;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < STRIP_LEN; i++) {
      const x = i * stepX;
      const y = mid + levels[i] * mid * 0.95;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = danger;
    for (let i = 0; i < STRIP_LEN; i++) {
      if (marks[i]) {
        const x = i * stepX;
        ctx.fillRect(x - 1, 2, Math.max(2, stepX), 6);
      }
    }
  }

  micBtn.addEventListener("click", enableMic);
  micStopBtn.addEventListener("click", disableMic);
  window.addEventListener("resize", () => {
    if (micActive) resizeCanvas();
  });

})();
