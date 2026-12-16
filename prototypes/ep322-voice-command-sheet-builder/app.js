(() => {
  "use strict";

  const LIMITS = [
    { id: "no-mouse", label: "I can't use a mouse or trackpad at all" },
    { id: "limited-typing", label: "Typing is slow, painful, or impossible" },
    { id: "fatigue", label: "I get tired or sore after about an hour" },
    { id: "speech-fatigue", label: "My voice tires and I need rest breaks" },
    { id: "tremor", label: "A tremor makes precise clicks or small targets hard" }
  ];

  let APPS = [];
  let selectedApps = new Set();
  let selectedLimits = new Set();

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const appGrid = document.getElementById("app-grid");
  const limitGrid = document.getElementById("limit-grid");
  const tasksInput = document.getElementById("tasks-input");
  const apiKeyInput = document.getElementById("api-key");
  const keyStatus = document.getElementById("key-status");
  const generateBtn = document.getElementById("generate-btn");
  const printBtn = document.getElementById("print-btn");
  const output = document.getElementById("output");
  const modeBadge = document.getElementById("mode-badge");
  const checklistEl = document.getElementById("checklist");
  const practiceOrderEl = document.getElementById("practice-order");
  const appSheetsEl = document.getElementById("app-sheets");

  function renderAppGrid() {
    appGrid.innerHTML = "";
    APPS.forEach(app => {
      const label = document.createElement("label");
      label.className = "app-chip";
      label.innerHTML = `
        <input type="checkbox" value="${app.id}">
        <span>${app.icon} ${app.name}</span>
      `;
      const input = label.querySelector("input");
      input.addEventListener("change", () => {
        if (input.checked) selectedApps.add(app.id);
        else selectedApps.delete(app.id);
      });
      appGrid.appendChild(label);
    });
  }

  function renderLimitGrid() {
    limitGrid.innerHTML = "";
    LIMITS.forEach(limit => {
      const label = document.createElement("label");
      label.className = "limit-chip";
      label.innerHTML = `
        <input type="checkbox" value="${limit.id}">
        <span>${limit.label}</span>
      `;
      const input = label.querySelector("input");
      input.addEventListener("change", () => {
        if (input.checked) selectedLimits.add(limit.id);
        else selectedLimits.delete(limit.id);
      });
      limitGrid.appendChild(label);
    });
  }

  apiKeyInput.addEventListener("input", () => {
    keyStatus.textContent = apiKeyInput.value.trim()
      ? "A key is set. We'll try to personalize phrases around your wording using it."
      : "";
  });

  function parseTasks() {
    return tasksInput.value
      .split(/[\n,]/)
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);
  }

  function matchTask(command, tasks) {
    if (!tasks.length || !command.tags) return null;
    for (const task of tasks) {
      for (const tag of command.tags) {
        if (task.includes(tag)) return task;
      }
    }
    return null;
  }

  function buildChecklist(limits) {
    const items = [
      "Use a headset or a fixed external mic — built-in laptop mics pick up fans and room echo.",
      "Sit 6–12 inches from the mic and keep the same distance every session so volume stays consistent.",
      "Pick a quiet time of day and close doors/windows; TV or music in the background causes misfires.",
      "Turn on captions or a command-history panel if the app has one, so you can see what was heard.",
      "Keep a short written cheat-sheet (this page) in view until phrases become automatic."
    ];
    if (limits.has("no-mouse")) {
      items.push("Confirm you can reach every menu by voice navigation alone before relying on it for real work.");
    }
    if (limits.has("tremor")) {
      items.push("Prefer a push-to-talk key you can hit with a palm or elbow over a precise small button.");
    }
    if (limits.has("speech-fatigue") || limits.has("fatigue")) {
      items.push("Set a timer for rest breaks before fatigue sets in, not after — voice accuracy drops first.");
    }
    return items;
  }

  function buildPracticeOrder(limits) {
    const steps = [
      "Practice waking the assistant and saying 'stop' or 'cancel' until it's reliable — this is your safety net.",
      "Practice plain navigation (open, go to, scroll, switch) before any editing commands.",
      "Practice the non-destructive commands on your sheet (select, format, zoom) next.",
      "Practice destructive commands (delete, send, overwrite) only with their confirmation phrase, on throwaway content first.",
      "Run one full real task end to end slowly before trying it at normal speed."
    ];
    if (limits.has("fatigue") || limits.has("speech-fatigue")) {
      steps.splice(1, 0, "Keep the first few sessions to 10–15 minutes each; fatigue lowers accuracy before you notice it.");
    }
    if (limits.has("no-mouse")) {
      steps.splice(1, 0, "Confirm every menu and button you need can be reached without touching a mouse, before anything else.");
    }
    return steps;
  }

  function commandCardHtml(command, tasks) {
    const match = matchTask(command, tasks);
    const destructiveClass = command.destructive ? " destructive" : "";
    return `
      <div class="command-card${destructiveClass}">
        <p class="say-it">Say</p>
        <p class="phrase">"${escapeHtml(command.phrase)}"</p>
        <p class="result">→ ${escapeHtml(command.result)}</p>
        ${command.destructive ? `
          <p class="confirm-row">
            <span class="confirm-tag">Confirm first</span>
            The app will ask you to confirm. Say: "${escapeHtml(command.confirm)}"
          </p>` : ""}
        ${match ? `<span class="match-note">Matches your task: "${escapeHtml(match)}"</span>` : ""}
      </div>
    `;
  }

  function renderAppSheet(app, tasks, personalizedPhrases) {
    const commands = app.commands.map(c => {
      if (personalizedPhrases && personalizedPhrases[c.phrase]) {
        return { ...c, phrase: personalizedPhrases[c.phrase] };
      }
      return c;
    });
    const sourceNote = personalizedPhrases
      ? "Phrasing personalized to your tasks using your AI key."
      : "Example sheet built from our bundled template library.";
    return `
      <section class="sheet-page app-sheet">
        <div class="app-sheet-head">
          <span class="icon">${escapeHtml(app.icon)}</span>
          <h3>${escapeHtml(app.name)}</h3>
        </div>
        <p class="command-source-note">${escapeHtml(sourceNote)}</p>
        <div class="command-list">
          ${commands.map(c => commandCardHtml(c, tasks)).join("")}
        </div>
      </section>
    `;
  }

  async function personalizeWithAI(apiKey, apps, tasksText) {
    const templateSummary = apps.map(app => ({
      app: app.name,
      phrases: app.commands.map(c => c.phrase)
    }));
    const prompt = `You help rephrase voice-command scripts for someone setting up hands-free computer control.
Here is a template library of exact spoken phrases per app:
${JSON.stringify(templateSummary)}

Here are the person's own daily tasks, in their own words:
${tasksText}

For each app, return a JSON object mapping EACH original phrase (unchanged, used as key) to a rewritten
version of that same phrase that stays just as short and speakable, but leans on the person's own wording
from their tasks where it naturally fits. Keep the same meaning and action. Do not add new actions or
remove any. Respond with ONLY a JSON object of the form {"appName": {"original phrase": "new phrase"}}.`;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!res.ok) {
      throw new Error(`AI request failed (${res.status})`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("AI response did not contain JSON");
    return JSON.parse(jsonMatch[0]);
  }

  async function generate() {
    const tasks = parseTasks();
    const tasksText = tasksInput.value.trim();
    const apps = APPS.filter(a => selectedApps.has(a.id));

    if (!apps.length) {
      appSheetsEl.innerHTML = `<p class="empty-note">Pick at least one app above to generate a sheet.</p>`;
      checklistEl.innerHTML = "";
      practiceOrderEl.innerHTML = "";
      modeBadge.textContent = "";
      output.hidden = false;
      output.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    checklistEl.innerHTML = buildChecklist(selectedLimits).map(i => `<li>${i}</li>`).join("");
    practiceOrderEl.innerHTML = buildPracticeOrder(selectedLimits).map(i => `<li>${i}</li>`).join("");

    const apiKey = apiKeyInput.value.trim();
    let personalizedByApp = null;
    let mode = "example";
    let modeNote = "";

    if (apiKey) {
      generateBtn.disabled = true;
      generateBtn.textContent = "Personalizing…";
      try {
        const result = await personalizeWithAI(apiKey, apps, tasksText || "(no tasks listed)");
        personalizedByApp = result;
        mode = "personalized";
      } catch (err) {
        modeNote = `Could not reach the AI with that key (${err.message}). Showing the example sheet instead.`;
        mode = "example";
      } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate my command sheet";
      }
    }

    modeBadge.textContent = mode === "personalized" ? "Personalized with your AI key" : "Example";
    modeBadge.className = "mode-badge " + mode;

    appSheetsEl.innerHTML =
      (modeNote ? `<p class="empty-note">${escapeHtml(modeNote)}</p>` : "") +
      apps.map(app => renderAppSheet(app, tasks, personalizedByApp ? personalizedByApp[app.name] : null)).join("");

    output.hidden = false;
    output.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  printBtn.addEventListener("click", () => window.print());
  generateBtn.addEventListener("click", generate);

  fetch("data/apps.json")
    .then(r => r.json())
    .then(apps => {
      APPS = apps;
      renderAppGrid();
      renderLimitGrid();
    })
    .catch(() => {
      appGrid.innerHTML = `<p class="empty-note">Could not load the app template library.</p>`;
    });
})();
