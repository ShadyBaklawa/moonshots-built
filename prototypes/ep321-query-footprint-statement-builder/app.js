(() => {
  "use strict";

  const DEFAULTS = {
    energyPerQuery: 0.33, // Wh, OpenAI report as described on Moonshots ep. 321
    waterPerQuery: 0.002, // mL, OpenAI report as described on Moonshots ep. 321
    tvSeconds: 15,
    queriesPerShower: 30000000
  };

  const EXAMPLE_TOOLS = [
    { name: "ChatGPT (support drafting)", queries: 45000 },
    { name: "Codex (engineering)", queries: 12000 },
    { name: "Image generation tool", queries: 2500 }
  ];

  const toolsList = document.getElementById("tools-list");
  const rowTemplate = document.getElementById("tool-row-template");

  const energyInput = document.getElementById("energy-per-query");
  const waterInput = document.getElementById("water-per-query");
  const tvSecondsInput = document.getElementById("tv-seconds");
  const queriesPerShowerInput = document.getElementById("queries-per-shower");

  function addToolRow(name, queries) {
    const frag = rowTemplate.content.cloneNode(true);
    const row = frag.querySelector(".tool-row");
    row.querySelector(".tool-name").value = name;
    row.querySelector(".tool-queries").value = queries;
    toolsList.appendChild(row);
  }

  function loadExamples() {
    toolsList.innerHTML = "";
    EXAMPLE_TOOLS.forEach((t) => addToolRow(t.name, t.queries));
  }

  loadExamples();

  document.getElementById("add-tool").addEventListener("click", () => {
    addToolRow("", "");
    recalculate();
  });

  document.getElementById("clear-example").addEventListener("click", () => {
    toolsList.innerHTML = "";
    addToolRow("", "");
    recalculate();
  });

  toolsList.addEventListener("click", (e) => {
    if (e.target.classList.contains("btn-remove")) {
      const row = e.target.closest(".tool-row");
      if (toolsList.children.length > 1) {
        row.remove();
      } else {
        row.querySelector(".tool-name").value = "";
        row.querySelector(".tool-queries").value = "";
      }
      recalculate();
    }
  });

  toolsList.addEventListener("input", recalculate);
  [energyInput, waterInput, tvSecondsInput, queriesPerShowerInput].forEach((el) =>
    el.addEventListener("input", recalculate)
  );

  function fmt(n, maxFrac = 2) {
    if (!isFinite(n)) return "0";
    return n.toLocaleString(undefined, { maximumFractionDigits: maxFrac });
  }

  function energyLabel(wh) {
    if (wh >= 1000) return `${fmt(wh / 1000, 2)} kWh`;
    return `${fmt(wh, 2)} Wh`;
  }

  function waterLabel(ml) {
    if (ml >= 1000) return `${fmt(ml / 1000, 2)} L`;
    return `${fmt(ml, 3)} mL`;
  }

  function getTools() {
    const rows = Array.from(toolsList.querySelectorAll(".tool-row"));
    return rows
      .map((row) => {
        const name = row.querySelector(".tool-name").value.trim();
        const queries = parseFloat(row.querySelector(".tool-queries").value);
        return { name, queries: isFinite(queries) ? Math.max(0, queries) : 0 };
      })
      .filter((t) => t.name || t.queries);
  }

  function numOr(el, fallback) {
    const v = parseFloat(el.value);
    return isFinite(v) && v >= 0 ? v : fallback;
  }

  function recalculate() {
    const tools = getTools();
    const energyPerQuery = numOr(energyInput, DEFAULTS.energyPerQuery);
    const waterPerQuery = numOr(waterInput, DEFAULTS.waterPerQuery);
    const tvSeconds = numOr(tvSecondsInput, DEFAULTS.tvSeconds);
    const queriesPerShower = numOr(queriesPerShowerInput, DEFAULTS.queriesPerShower) || DEFAULTS.queriesPerShower;

    const rowsHtml = [];
    let totalQueries = 0;
    let totalWh = 0;
    let totalMl = 0;

    tools.forEach((t) => {
      const wh = t.queries * energyPerQuery;
      const ml = t.queries * waterPerQuery;
      totalQueries += t.queries;
      totalWh += wh;
      totalMl += ml;
      rowsHtml.push(
        `<tr><td>${escapeHtml(t.name || "(unnamed tool)")}</td><td>${fmt(t.queries, 0)}</td><td>${fmt(wh, 1)}</td><td>${fmt(ml, 3)}</td></tr>`
      );
    });

    document.getElementById("statement-rows").innerHTML =
      rowsHtml.join("") || `<tr><td colspan="4">Add a tool and query count above.</td></tr>`;
    document.getElementById("total-queries").textContent = fmt(totalQueries, 0);
    document.getElementById("total-wh").textContent = fmt(totalWh, 1);
    document.getElementById("total-ml").textContent = fmt(totalMl, 3);

    const yearlyWh = totalWh * 12;
    const yearlyMl = totalMl * 12;

    document.getElementById("monthly-energy").textContent = energyLabel(totalWh);
    document.getElementById("yearly-energy").textContent = energyLabel(yearlyWh);
    document.getElementById("monthly-water").textContent = waterLabel(totalMl);
    document.getElementById("yearly-water").textContent = waterLabel(yearlyMl);

    const tvTotalSeconds = totalQueries * tvSeconds;
    document.getElementById("cmp-tv").textContent = tvDuration(tvTotalSeconds);

    const showers = totalQueries / queriesPerShower;
    document.getElementById("cmp-shower").textContent =
      showers >= 1
        ? `About ${fmt(showers, showers >= 10 ? 0 : 1)} shower${showers >= 1.5 ? "s" : ""}' worth of water a month`
        : `About ${fmt(showers * 100, 1)}% of one shower's worth of water a month`;

    const usingDefaultEnergy = energyPerQuery === DEFAULTS.energyPerQuery;
    const usingDefaultWater = waterPerQuery === DEFAULTS.waterPerQuery;

    const toolNames = tools.filter((t) => t.name).map((t) => t.name);
    const toolList = toolNames.length
      ? toolNames.length === 1
        ? toolNames[0]
        : toolNames.slice(0, -1).join(", ") + " and " + toolNames[toolNames.length - 1]
      : "the tools listed above";

    const energySourceNote = usingDefaultEnergy
      ? "using the default of 0.33 Wh per query reported by OpenAI (as described on the Moonshots podcast)"
      : `using a custom figure of ${fmt(energyPerQuery, 4)} Wh per query supplied by us`;
    const waterSourceNote = usingDefaultWater
      ? "the default of 0.002 mL of onsite water per query reported by OpenAI (as described on the Moonshots podcast)"
      : `a custom figure of ${fmt(waterPerQuery, 4)} mL per query supplied by us`;

    const disclosure =
      `This statement covers an estimated ${fmt(totalQueries, 0)} AI queries per month across ${toolList}. ` +
      `At this volume, ${energySourceNote}, we estimate ${energyLabel(totalWh)} of electricity per month ` +
      `(${energyLabel(yearlyWh)} per year). Using ${waterSourceNote}, we estimate ${waterLabel(totalMl)} of ` +
      `onsite water per month (${waterLabel(yearlyMl)} per year). For context only, this is roughly equivalent to ` +
      `${tvDuration(tvTotalSeconds)} of TV watching and ${showers >= 1 ? fmt(showers, 1) + " showers'" : fmt(showers * 100, 1) + "% of a shower's"} worth ` +
      `of water per month, based on illustrative comparisons used in that same discussion. These are estimates built ` +
      `from publicly reported per-query averages, not direct measurements of our own infrastructure, and will be ` +
      `updated if better figures become available.`;

    document.getElementById("disclosure-text").textContent = disclosure;

    document.getElementById("footnote-list").innerHTML = [
      `Electricity per query: ${fmt(energyPerQuery, 4)} Wh ${usingDefaultEnergy ? "(default — OpenAI report, as cited on Moonshots ep. 321)" : "(custom figure, source not specified — edit the citation before sharing)"}.`,
      `Onsite water per query: ${fmt(waterPerQuery, 4)} mL ${usingDefaultWater ? "(default — OpenAI report, as cited on Moonshots ep. 321)" : "(custom figure, source not specified — edit the citation before sharing)"}.`,
      `TV-watching comparison: ${fmt(tvSeconds, 2)} seconds of TV per query (illustrative assumption, editable above).`,
      `Shower comparison: ${fmt(queriesPerShower, 0)} queries per shower's worth of water (illustrative assumption, editable above).`,
      `Figures are monthly estimates based on query counts you entered; yearly figures multiply the monthly total by 12 and do not account for seasonal variation.`
    ]
      .map((t) => `<li>${t}</li>`)
      .join("");
  }

  function tvDuration(seconds) {
    if (seconds < 60) return `${fmt(seconds, 0)} seconds`;
    if (seconds < 3600) return `${fmt(seconds / 60, 1)} minutes`;
    if (seconds < 86400) return `${fmt(seconds / 3600, 1)} hours`;
    return `${fmt(seconds / 86400, 1)} days`;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  document.getElementById("copy-disclosure").addEventListener("click", async (e) => {
    const text = document.getElementById("disclosure-text").textContent;
    const btn = e.currentTarget;
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied!";
    } catch (err) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        btn.textContent = "Copied!";
      } catch (err2) {
        btn.textContent = "Copy failed";
      }
      document.body.removeChild(ta);
    }
    setTimeout(() => {
      btn.textContent = original;
    }, 1600);
  });

  document.getElementById("print-statement").addEventListener("click", () => window.print());

  document.getElementById("statement-date").textContent = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  recalculate();
})();
