(() => {
  'use strict';

  const docInput = document.getElementById('docInput');
  const loadExampleBtn = document.getElementById('loadExample');
  const clearBtn = document.getElementById('clearBtn');
  const runCheckBtn = document.getElementById('runCheck');
  const runStatus = document.getElementById('runStatus');
  const findingsList = document.getElementById('findingsList');
  const findingCount = document.getElementById('findingCount');
  const exportCsvBtn = document.getElementById('exportCsv');
  const apiKeyInput = document.getElementById('apiKey');
  const runAiBtn = document.getElementById('runAi');
  const aiResults = document.getElementById('aiResults');

  let currentFindings = [];
  let lineOffsets = [];

  const HEADER_RE = /^\s*Section\s+(\d+(?:\.\d+)*)\b/i;
  const REF_RE = /Section\s+(\d+(?:\.\d+)*)/gi;
  const DURATION_RE = /(\d+(?:\.\d+)?)\s*(business\s+days?|calendar\s+days?|hours?|hrs?|days?|weeks?|months?)/gi;
  const DATE_PAT = '(?:\\d{4}|[A-Za-z]+\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4})';
  const RANGE_RE = new RegExp(`\\b(?:from|between)\\s+(${DATE_PAT})\\s+(?:to|and|until)\\s+(${DATE_PAT})\\b`, 'gi');

  const SUBJECT_GROUPS = [
    { name: 'withdrawal / slaughter period', patterns: [/withdrawal period/i, /slaughter/i] },
    { name: 'notice period', patterns: [/notice period/i, /written notice/i, /\bnotify\b/i] },
    { name: 'reimbursement window', patterns: [/reimbursement/i, /expense request/i] },
    { name: 'appeal window', patterns: [/\bappeal\b/i] },
    { name: 'cancellation window', patterns: [/cancellation/i, /\bcancel\b/i] },
    { name: 'response time', patterns: [/response time/i, /\brespond\b/i] },
  ];

  function hoursFromUnit(amount, unit) {
    const u = unit.toLowerCase().replace(/\s+/g, ' ');
    if (u.startsWith('hour') || u.startsWith('hr')) return amount;
    if (u.startsWith('business day') || u.startsWith('calendar day') || u.startsWith('day')) return amount * 24;
    if (u.startsWith('week')) return amount * 24 * 7;
    if (u.startsWith('month')) return amount * 24 * 30;
    return null;
  }

  function parseDateLike(str) {
    const s = str.trim();
    if (/^\d{4}$/.test(s)) return new Date(Number(s), 0, 1);
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d;
    return null;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function sectionForLine(lines, lineIndex) {
    for (let i = lineIndex; i >= 0; i--) {
      const m = lines[i].match(HEADER_RE);
      if (m) return m[1];
    }
    return '—';
  }

  function analyze(text) {
    const lines = text.split('\n');
    const headers = new Set();
    lines.forEach((line) => {
      const m = line.match(HEADER_RE);
      if (m) headers.add(m[1]);
    });

    const findings = [];

    // 1. Broken cross-references
    lines.forEach((line, idx) => {
      const headerMatch = line.match(HEADER_RE);
      const searchText = headerMatch ? line.slice(headerMatch[0].length) : line;
      let m;
      const re = new RegExp(REF_RE.source, 'gi');
      while ((m = re.exec(searchText)) !== null) {
        const target = m[1];
        if (!headers.has(target)) {
          findings.push({
            type: 'reference',
            typeLabel: 'Missing target',
            section: sectionForLine(lines, idx),
            lines: [idx + 1],
            text: line.trim(),
            fix: `Add a "Section ${target}" heading, or correct this reference to point to a section that exists.`,
          });
        }
      }
    });

    // 2. Deadline / time-limit conflicts
    const groupHits = SUBJECT_GROUPS.map(() => []);
    lines.forEach((line, idx) => {
      SUBJECT_GROUPS.forEach((group, gi) => {
        const matchesSubject = group.patterns.some((p) => p.test(line));
        if (!matchesSubject) return;
        const re = new RegExp(DURATION_RE.source, 'gi');
        let dm;
        while ((dm = re.exec(line)) !== null) {
          const amount = parseFloat(dm[1]);
          const hours = hoursFromUnit(amount, dm[2]);
          if (hours !== null) {
            groupHits[gi].push({ line: idx + 1, text: line.trim(), hours, raw: dm[0] });
          }
        }
      });
    });
    groupHits.forEach((hits, gi) => {
      for (let i = 0; i < hits.length; i++) {
        for (let j = i + 1; j < hits.length; j++) {
          if (hits[i].hours !== hits[j].hours) {
            findings.push({
              type: 'deadline',
              typeLabel: 'Deadline conflict',
              section: `${sectionForLine(lines, hits[i].line - 1)} / ${sectionForLine(lines, hits[j].line - 1)}`,
              lines: [hits[i].line, hits[j].line],
              text: `${hits[i].text} || ${hits[j].text}`,
              fix: `Reconcile the ${SUBJECT_GROUPS[gi].name}: "${hits[i].raw}" on line ${hits[i].line} vs "${hits[j].raw}" on line ${hits[j].line}.`,
            });
            break;
          }
        }
      }
    });

    // 3. Impossible date ranges
    lines.forEach((line, idx) => {
      const re = new RegExp(RANGE_RE.source, 'gi');
      let m;
      while ((m = re.exec(line)) !== null) {
        const start = parseDateLike(m[1]);
        const end = parseDateLike(m[2]);
        if (start && end && end.getTime() < start.getTime()) {
          findings.push({
            type: 'date',
            typeLabel: 'Impossible date range',
            section: sectionForLine(lines, idx),
            lines: [idx + 1],
            text: line.trim(),
            fix: `Check and correct the dates so "${m[1]}" comes before "${m[2]}".`,
          });
        }
      }
    });

    return { findings, lines };
  }

  function computeLineOffsets(text) {
    const lines = text.split('\n');
    const offsets = [];
    let pos = 0;
    lines.forEach((line) => {
      offsets.push({ start: pos, end: pos + line.length });
      pos += line.length + 1;
    });
    return offsets;
  }

  function jumpToLine(lineNumber) {
    const offset = lineOffsets[lineNumber - 1];
    if (!offset) return;
    docInput.focus();
    docInput.setSelectionRange(offset.start, offset.end);
    const lineHeight = 21; // approx, matches textarea font-size/line-height
    docInput.scrollTop = Math.max(0, (lineNumber - 3) * lineHeight);
  }

  function renderFindings(findings) {
    findingCount.textContent = String(findings.length);
    exportCsvBtn.disabled = findings.length === 0;
    if (findings.length === 0) {
      findingsList.innerHTML = '<p class="empty-state">No findings. Either this document is clean, or try the ' +
        'example document to see the checker in action.</p>';
      return;
    }
    findingsList.innerHTML = '';
    findings.forEach((f) => {
      const card = document.createElement('div');
      card.className = `finding type-${f.type}`;
      const jumpButtons = f.lines.map((ln) =>
        `<button type="button" class="jump-btn" data-line="${ln}">Line ${ln}</button>`).join('');
      card.innerHTML = `
        <div class="finding-head">
          <span class="finding-type">${escapeHtml(f.typeLabel)}</span>
          <span class="finding-section">Section ${escapeHtml(f.section)}</span>
        </div>
        <p class="finding-text"><q>${escapeHtml(f.text)}</q></p>
        <p class="finding-fix">Suggested fix: ${escapeHtml(f.fix)}</p>
        <div>${jumpButtons}</div>
      `;
      findingsList.appendChild(card);
    });
    findingsList.querySelectorAll('.jump-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ln = Number(btn.dataset.line);
        jumpToLine(ln);
      });
    });
  }

  function runCheck() {
    const text = docInput.value;
    lineOffsets = computeLineOffsets(text);
    if (!text.trim()) {
      currentFindings = [];
      renderFindings(currentFindings);
      runStatus.textContent = 'Paste a document first.';
      return;
    }
    const { findings } = analyze(text);
    currentFindings = findings;
    renderFindings(findings);
    runStatus.textContent = `Checked ${text.split('\n').length} lines — ${findings.length} finding(s).`;
  }

  function csvEscape(value) {
    const s = String(value);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportCsv() {
    const rows = [['Finding type', 'Section', 'Line', 'Text', 'Suggested fix']];
    currentFindings.forEach((f) => {
      rows.push([f.typeLabel, f.section, f.lines.join(' & '), f.text, f.fix]);
    });
    const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clause-collision-findings.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const EXAMPLE_AI_FINDINGS = [
    {
      label: 'Example finding (no API key provided)',
      text: 'Section 3 treats late supplier treatment records as an immediate contract risk, while Section 10 ' +
        'implies incomplete records are simply filed away for seven years — the handbook does not say which rule wins.',
      fix: 'Add a line clarifying that the Section 3 escalation applies before the Section 10 retention rule, or merge the two.',
    },
    {
      label: 'Example finding (no API key provided)',
      text: 'Section 2 scopes the handbook to "slaughter floor personnel" while Section 5 refers to "floor ' +
        'supervisors" — it is not clear if supervisors are covered by the Section 2 scope statement.',
      fix: 'Confirm whether supervisors fall under the Section 2 scope and say so explicitly.',
    },
  ];

  function renderAiExamples() {
    aiResults.innerHTML = '';
    const note = document.createElement('p');
    note.className = 'ai-label';
    note.textContent = 'Example findings — no API key was provided, so these are illustrative, not from your text';
    aiResults.appendChild(note);
    EXAMPLE_AI_FINDINGS.forEach((f) => {
      const card = document.createElement('div');
      card.className = 'finding';
      card.innerHTML = `
        <p class="finding-text"><q>${escapeHtml(f.text)}</q></p>
        <p class="finding-fix">Suggested fix: ${escapeHtml(f.fix)}</p>
      `;
      aiResults.appendChild(card);
    });
  }

  async function runAiPass() {
    const key = apiKeyInput.value.trim();
    if (!key) {
      renderAiExamples();
      return;
    }
    const text = docInput.value;
    if (!text.trim()) {
      aiResults.innerHTML = '<p class="ai-error">Paste or load a document first.</p>';
      return;
    }
    aiResults.innerHTML = '<p class="ai-label">Running AI contradiction pass…</p>';
    const numbered = text.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
    const prompt = `You are reviewing an internal company policy handbook for editorial contradictions only. ` +
      `Do not give legal advice or interpret law. Find places where two passages give conflicting guidance, ` +
      `define the same term differently, or otherwise contradict each other in wording. ` +
      `Ignore anything already about broken "Section N" references, numeric deadlines, or date ranges — ` +
      `those are checked separately. Reply with ONLY a JSON array (no prose, no code fences), each item: ` +
      `{"text": "short quote or paraphrase of the contradiction, naming both lines", "fix": "one sentence suggested fix"}. ` +
      `Return at most 5 items. If none, return [].\n\nDocument (line numbers added):\n${numbered}`;

    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-5-5',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`API returned ${resp.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`);
      }
      const data = await resp.json();
      const raw = (data.content || []).map((c) => c.text || '').join('').trim();
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      const items = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
      aiResults.innerHTML = '';
      const note = document.createElement('p');
      note.className = 'ai-label';
      note.textContent = 'AI findings from your document';
      aiResults.appendChild(note);
      if (!Array.isArray(items) || items.length === 0) {
        const p = document.createElement('p');
        p.className = 'finding-fix';
        p.textContent = 'No additional semantic contradictions found.';
        aiResults.appendChild(p);
        return;
      }
      items.forEach((f) => {
        const card = document.createElement('div');
        card.className = 'finding';
        card.innerHTML = `
          <p class="finding-text"><q>${escapeHtml(String(f.text || ''))}</q></p>
          <p class="finding-fix">Suggested fix: ${escapeHtml(String(f.fix || ''))}</p>
        `;
        aiResults.appendChild(card);
      });
    } catch (err) {
      aiResults.innerHTML = `<p class="ai-error">Could not run the AI pass (${escapeHtml(err.message)}). ` +
        `Check your API key, or leave it blank to see example findings.</p>`;
    }
  }

  async function loadExample() {
    try {
      const resp = await fetch('data/example-document.txt');
      const text = await resp.text();
      docInput.value = text;
      runCheck();
    } catch (err) {
      runStatus.textContent = 'Could not load the example document.';
    }
  }

  loadExampleBtn.addEventListener('click', loadExample);
  clearBtn.addEventListener('click', () => {
    docInput.value = '';
    currentFindings = [];
    renderFindings(currentFindings);
    runStatus.textContent = '';
    aiResults.innerHTML = '';
  });
  runCheckBtn.addEventListener('click', runCheck);
  exportCsvBtn.addEventListener('click', exportCsv);
  runAiBtn.addEventListener('click', runAiPass);

  renderFindings([]);
})();
