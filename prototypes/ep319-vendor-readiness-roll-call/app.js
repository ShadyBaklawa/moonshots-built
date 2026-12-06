(() => {
  "use strict";

  const TYPE_WEIGHTS = [
    { re: /payment/i, key: "payments", label: "Payments", weight: 4 },
    { re: /login|auth|sso|password/i, key: "logins", label: "Logins", weight: 4 },
    { re: /customer/i, key: "customer data", label: "Customer data", weight: 3 },
    { re: /internal/i, key: "internal only", label: "Internal only", weight: 1 },
  ];

  const STATUSES = [
    { value: "not_contacted", label: "Not contacted" },
    { value: "sent", label: "Questionnaire sent" },
    { value: "answered_ready", label: "Answered: ready" },
    { value: "answered_partial", label: "Answered: partial plan" },
    { value: "answered_no_plan", label: "Answered: no plan" },
    { value: "no_response", label: "No response" },
  ];

  const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));

  let bundle = null;
  let vendors = []; // { name, typesRaw, types: [{key,label,weight}], score, status, lastContacted, id }

  const el = (id) => document.getElementById(id);

  async function loadBundle() {
    const res = await fetch("data/bundle.json");
    bundle = await res.json();
  }

  function classifyTypes(typesRaw) {
    const matched = [];
    const parts = typesRaw.split(",").map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const found = TYPE_WEIGHTS.find((t) => t.re.test(part));
      if (found && !matched.some((m) => m.key === found.key)) {
        matched.push(found);
      }
    }
    if (matched.length === 0) {
      matched.push({ key: "unspecified", label: "Unspecified", weight: 1 });
    }
    return matched;
  }

  function scoreVendor(types) {
    const maxWeight = Math.max(...types.map((t) => t.weight));
    return maxWeight + (types.length - 1) * 0.1;
  }

  function exposureClass(score) {
    if (score >= 4) return { cls: "exposure-critical", label: "Critical" };
    if (score >= 2.5) return { cls: "exposure-high", label: "High" };
    return { cls: "exposure-low", label: "Low" };
  }

  function parseVendorLines(text) {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    lines.forEach((line, i) => {
      let name = line;
      let typesRaw = "";
      const colonIdx = line.indexOf(":");
      const dashIdx = line.indexOf(" - ");
      if (colonIdx > -1) {
        name = line.slice(0, colonIdx).trim();
        typesRaw = line.slice(colonIdx + 1).trim();
      } else if (dashIdx > -1) {
        name = line.slice(0, dashIdx).trim();
        typesRaw = line.slice(dashIdx + 3).trim();
      } else {
        const commaIdx = line.indexOf(",");
        if (commaIdx > -1) {
          name = line.slice(0, commaIdx).trim();
          typesRaw = line.slice(commaIdx + 1).trim();
        }
      }
      if (!name) return;
      const types = classifyTypes(typesRaw);
      parsed.push({
        id: "v" + i + "_" + Date.now(),
        name,
        typesRaw: typesRaw || "unspecified",
        types,
        score: scoreVendor(types),
        status: "not_contacted",
        lastContacted: "",
      });
    });
    return parsed;
  }

  function rankVendors(list) {
    return [...list].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.name.localeCompare(b.name);
    });
  }

  function buildQuestionnaireEmail(vendor) {
    const typeNames = vendor.types.map((t) => t.label.toLowerCase()).join(", ");
    const questions = bundle.rubric.map((q, i) => `${i + 1}. ${q}`).join("\n");
    return `Subject: Post-quantum encryption questionnaire for ${vendor.name}

Hi ${vendor.name} team,

As part of our vendor security review, we're asking the vendors who handle ${typeNames} for us to share your post-quantum encryption readiness. Could you answer the following:

${questions}

Thanks,
[Your name]`;
  }

  function renderSummary() {
    const total = vendors.length;
    const critical = vendors.filter((v) => v.score >= 4).length;
    const notReady = vendors.filter((v) => v.status === "answered_no_plan").length;
    const notContacted = vendors.filter((v) => v.status === "not_contacted").length;
    el("summary-bar").innerHTML = `
      <div class="stat"><span class="n">${total}</span><span class="label">Vendors</span></div>
      <div class="stat"><span class="n">${critical}</span><span class="label">Critical exposure</span></div>
      <div class="stat not-ready"><span class="n">${notReady}</span><span class="label">Not ready</span></div>
      <div class="stat"><span class="n">${notContacted}</span><span class="label">Not contacted</span></div>
    `;
  }

  function rowClassForStatus(status) {
    if (status === "answered_no_plan") return "row-no-plan";
    if (status === "no_response") return "row-no-response";
    if (status === "answered_ready") return "row-ready";
    return "";
  }

  function renderTable() {
    const ranked = rankVendors(vendors);
    const tbody = el("vendor-tbody");
    tbody.innerHTML = "";
    ranked.forEach((v, idx) => {
      const rank = idx + 1;
      const exp = exposureClass(v.score);
      const tr = document.createElement("tr");
      tr.dataset.id = v.id;
      tr.className = rowClassForStatus(v.status);

      const tdRank = document.createElement("td");
      tdRank.setAttribute("data-label", "#");
      tdRank.textContent = rank;

      const tdName = document.createElement("td");
      tdName.setAttribute("data-label", "Vendor");
      tdName.innerHTML = `<span class="vendor-name">${escapeHtml(v.name)}</span><span class="vendor-types">${escapeHtml(v.types.map((t) => t.label).join(", "))}</span>`;

      const tdExposure = document.createElement("td");
      tdExposure.setAttribute("data-label", "Exposure");
      tdExposure.innerHTML = `<span class="exposure-badge ${exp.cls}">${exp.label}</span>`;

      const tdStatus = document.createElement("td");
      tdStatus.setAttribute("data-label", "Status");
      const select = document.createElement("select");
      select.className = "status-select";
      select.setAttribute("aria-label", `Status for ${v.name}`);
      STATUSES.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.value;
        opt.textContent = s.label;
        if (s.value === v.status) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", () => {
        v.status = select.value;
        if (v.status !== "not_contacted" && !v.lastContacted) {
          v.lastContacted = todayStr();
        }
        renderTable();
        renderSummary();
      });
      tdStatus.appendChild(select);

      const tdDate = document.createElement("td");
      tdDate.setAttribute("data-label", "Last contacted");
      const dateInput = document.createElement("input");
      dateInput.type = "date";
      dateInput.className = "contacted-date";
      dateInput.value = v.lastContacted || "";
      dateInput.setAttribute("aria-label", `Last contacted date for ${v.name}`);
      dateInput.addEventListener("change", () => {
        v.lastContacted = dateInput.value;
      });
      tdDate.appendChild(dateInput);

      const tdCopy = document.createElement("td");
      tdCopy.setAttribute("data-label", "Questionnaire");
      const copyBtn = document.createElement("button");
      copyBtn.className = "copy-btn";
      copyBtn.textContent = "Copy questionnaire";
      copyBtn.addEventListener("click", () => copyQuestionnaire(v, copyBtn));
      tdCopy.appendChild(copyBtn);

      tr.appendChild(tdRank);
      tr.appendChild(tdName);
      tr.appendChild(tdExposure);
      tr.appendChild(tdStatus);
      tr.appendChild(tdDate);
      tr.appendChild(tdCopy);
      tbody.appendChild(tr);
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  async function copyQuestionnaire(vendor, btn) {
    const text = buildQuestionnaireEmail(vendor);
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e2) { /* clipboard unavailable */ }
      document.body.removeChild(ta);
    }
    const original = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("copied");
    }, 1800);
  }

  function exportCsv() {
    const ranked = rankVendors(vendors);
    const rows = [["Vendor", "Exposure rank", "Status", "Last contacted"]];
    ranked.forEach((v, idx) => {
      rows.push([v.name, String(idx + 1), STATUS_LABEL[v.status], v.lastContacted || ""]);
    });
    const csv = rows
      .map((row) => row.map(csvEscape).join(","))
      .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vendor-readiness-roll-call.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function csvEscape(value) {
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function runAnalysis(text) {
    vendors = parseVendorLines(text);
    if (vendors.length === 0) return;
    el("results-panel").hidden = false;
    renderTable();
    renderSummary();
    el("results-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function loadExampleVendors() {
    const lines = bundle.sampleVendors.map((v) => `${v.name}: ${v.typesRaw}`).join("\n");
    el("vendor-input").value = lines;
    runAnalysis(lines);
  }

  // --- AI grading panel ---

  function verdictLabel(v) {
    if (v === "ready") return "Addressed";
    if (v === "partial") return "Partial";
    return "Not addressed";
  }

  function verdictClass(v) {
    if (v === "ready") return "verdict-ready";
    if (v === "partial") return "verdict-partial";
    return "verdict-no";
  }

  function renderGrading(grades, badgeText, badgeClass) {
    const container = el("grading-result");
    const rows = grades.map((g, i) => `
      <div class="grade-row">
        <span class="grade-verdict ${verdictClass(g.verdict)}">${verdictLabel(g.verdict)}</span>
        <span class="grade-text">
          <span class="q">${i + 1}. ${escapeHtml(bundle.rubric[i])}</span>
          ${escapeHtml(g.note)}
        </span>
      </div>
    `).join("");
    container.innerHTML = `<span class="grading-badge ${badgeClass}">${badgeText}</span>${rows}`;
    container.hidden = false;
  }

  function showExampleGrading() {
    el("reply-input").value = bundle.sampleReply;
    renderGrading(bundle.sampleGrading, "Example — not AI-graded", "badge-example");
    el("grading-status").textContent = "Showing the bundled example reply and its example grading.";
  }

  async function gradeWithAI() {
    const key = el("api-key").value.trim();
    const reply = el("reply-input").value.trim();
    const statusEl = el("grading-status");

    if (!key) {
      statusEl.textContent = "Add your Anthropic API key above, or use the example instead.";
      return;
    }
    if (!reply) {
      statusEl.textContent = "Paste a vendor reply to grade, or use the example instead.";
      return;
    }

    statusEl.textContent = "Grading with AI...";
    el("grade-btn").disabled = true;

    const prompt = `You are grading a vendor's reply to a post-quantum encryption readiness questionnaire. Here are the 6 rubric questions:\n\n${bundle.rubric.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nHere is the vendor's reply:\n"""\n${reply}\n"""\n\nFor each of the 6 questions, in order, decide whether the reply: "ready" (clearly addressed, with a real plan or fact), "partial" (mentioned but vague, incomplete or no committed date), or "no" (not addressed at all). Reply ONLY with a JSON array of exactly 6 objects, each {"verdict": "ready"|"partial"|"no", "note": "one short sentence explaining why"}. No other text.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-5-5",
          max_tokens: 1024,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`API error ${res.status}: ${errBody.slice(0, 200)}`);
      }

      const data = await res.json();
      const textBlock = (data.content || []).find((b) => b.type === "text");
      if (!textBlock) throw new Error("No text in response");
      const jsonMatch = textBlock.text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("Could not parse grading from response");
      const grades = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(grades) || grades.length !== bundle.rubric.length) {
        throw new Error("Unexpected grading format");
      }
      renderGrading(grades, "AI-graded", "badge-ai");
      statusEl.textContent = "Graded with your API key.";
    } catch (err) {
      statusEl.textContent = `Couldn't grade with AI (${err.message}). Try "Show example grading" instead.`;
    } finally {
      el("grade-btn").disabled = false;
    }
  }

  function init() {
    el("analyze-btn").addEventListener("click", () => runAnalysis(el("vendor-input").value));
    el("example-btn").addEventListener("click", loadExampleVendors);
    el("export-btn").addEventListener("click", exportCsv);
    el("grade-btn").addEventListener("click", gradeWithAI);
    el("example-grade-btn").addEventListener("click", showExampleGrading);

    const savedKey = localStorage.getItem("vrrc_api_key");
    if (savedKey) el("api-key").value = savedKey;
    el("api-key").addEventListener("change", () => {
      const v = el("api-key").value.trim();
      if (v) localStorage.setItem("vrrc_api_key", v);
      else localStorage.removeItem("vrrc_api_key");
    });
  }

  loadBundle().then(init).catch((err) => {
    console.error("Failed to load bundled data", err);
    el("grading-status").textContent = "Couldn't load bundled data. Reload the page.";
  });
})();
