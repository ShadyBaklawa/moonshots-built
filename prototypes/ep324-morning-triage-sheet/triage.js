// Rule-based triage. Everything here is plain pattern matching, run in the browser.

export const CHECKS = [
  { id: "number", label: "Number", missing: "a number", ask: "State the size of the effect as a number, with its unit and what it is compared to." },
  { id: "source", label: "Source", missing: "a source", ask: "Give the source: a link, file path, log, paper or commit that a person can open." },
  { id: "test", label: "Test", missing: "a test", ask: "Say how this was tested and what the result was. If it was not tested, say so and propose the smallest test." },
  { id: "action", label: "Next action", missing: "a next action", ask: "Name one next action a person could take or approve." },
];

const FIELD_START = /^(sources?|refs?|evidence|test|tested|method|next|next steps?|next actions?|action|recommendation|why it matters|impact|details)\s*:/i;
const LIST_MARK = /^(?:\d{1,3}[.)]\s+|[-*•+]\s+|(?:finding|insight|result|idea)\s*#?\d+\b)/i;
// Placed after a field label: the value must not start by saying the thing is absent.
const NOT_ABSENT = String.raw`(?!\s*(?:(?:(?:was|were|has been|have been)\s+)?(?:none|no|not|never|n\/?a|unknown|tbd|pending|untested|skipped)\b|[-–—]))`;

// Drops Markdown emphasis and backticks, leaving bullets, identifiers (customer_id, __init__.py) and globs alone.
export const unmark = (s) => s
  .replace(/`/g, "")
  .replace(/\*\*(?=\S)(.*?\S)\*\*/g, "$1")
  .replace(/(?<![\w/])__(?=\S)(.*?\S)__(?!\w|\.\w)/g, "$1")
  .replace(/(?<![\w*/.])\*(?=[^\s*])(.*?[^\s*])\*(?![\w*/]|\.\w)/g, "$1")
  .replace(/(?<![\w/])_(?=[^\s_])(.*?[^\s_])_(?!\w|\.\w)/g, "$1");

// What the checks read: no emphasis and no quotation marks, but apostrophes stay ("isn't").
const plain = (s) => unmark(s).replace(/["“”«»]/g, "").replace(/(?<![\p{L}\p{N}])['‘’]|['‘’](?![\p{L}\p{N}])/gu, "");

const isField = (s) => FIELD_START.test(unmark(s).replace(/^\s*(?:>\s*)*(?:#{1,6}\s*|[-*•+]\s+)?/, ""));

function isHeadingOnly(raw) {
  const block = unmark(raw);
  if (block.includes("\n") || block.length > 80) return false;
  return /^#{1,6}\s/.test(block) || /:$/.test(block) || /^(?:finding|insight|result|idea)\s*#?\d+$/i.test(block);
}

export function splitFindings(raw) {
  const text = raw.replace(/\r\n?/g, "\n").replace(/^[ \t]*(?:-{3,}|={3,}|\*{3,}|_{3,})[ \t]*$/gm, "").trim();
  if (!text) return [];
  let blocks = text.split(/\n(?:[ \t]*\n)+/).map((b) => b.trim()).filter(Boolean);

  // No blank lines at all: fall back to numbered or bulleted items.
  if (blocks.length === 1) {
    const lines = blocks[0].split("\n");
    const startsItem = (l) => LIST_MARK.test(unmark(l)) && !isField(l);
    if (lines.filter(startsItem).length >= 2) {
      const out = [];
      for (const line of lines) {
        if (!out.length || startsItem(line)) out.push(line);
        else out[out.length - 1] += "\n" + line;
      }
      blocks = out.map((b) => b.trim()).filter(Boolean);
    }
  }

  const merged = [];
  let heading = "";
  for (const block of blocks) {
    if (isHeadingOnly(block)) { heading += block + "\n"; continue; }
    if (!heading && merged.length && isField(block)) { merged[merged.length - 1] += "\n" + block; continue; }
    merged.push(heading + block);
    heading = "";
  }
  if (heading && !merged.length) merged.push(heading.trim());
  return merged;
}

const stripMarks = (s) => s.replace(/^\s*(?:>\s*)*(?:#{1,6}\s*|\d{1,3}[.)]\s+|[-*•+]\s+)?(?:(?:finding|insight|result|idea)\s*#?\d+\s*[:.\-–—]?\s*)?/i, "");

export function titleOf(text) {
  const lines = text.split("\n").map((l) => stripMarks(unmark(l)).replace(/^(?:finding|insight|result|idea)\s*:\s*/i, "").trim()).filter(Boolean);
  let line = lines.find((l) => !/:$/.test(l)) || lines[0] || text;
  const first = line.split(/(?<=[.!?])\s+/)[0];
  return first.length > 120 ? first.slice(0, 117).replace(/\s+\S*$/, "") + "…" : first;
}

const URL_RE = /\bhttps?:\/\/[^\s)\]>"']+/gi;
// Verbs that are rarely nouns count on their own. The rest ("Build times rose") need an object after them.
const IMPERATIVE = /^(?:(?:try|add|replace|ask|remove|enable|disable|rerun|re-run|compare|assign|revert|upgrade|adopt|verify|confirm|investigate|rewrite|send|buy|approve|fix|move)\s+\S|(?:run|switch|check|test|ship|review|open|file|order|update|pin|roll|measure|schedule|merge|patch|drop|build|prototype|contact|email|benchmark|cache|set|audit|start|stop)\s+(?:the|a|an|this|that|these|those|it|its|our|your|each|every|all|one|two|them|both|another|with|on|off|out|up|to|for|\d+)\b)/i;
const ACTION_FIELD = /\b(?:next(?:\s+(?:step|action))?s?|action|recommendation|todo|to do)\s*:/i;

function sentences(text) {
  return text.split(/(?<=[.!?])\s+|\n+/).map((s) => stripMarks(s).trim()).filter(Boolean);
}

const clip = (s, n = 48) => (s.length > n ? s.slice(0, n - 1).trim() + "…" : s.trim());

export function numbersIn(text) {
  const cleaned = plain(text)
    .replace(URL_RE, " ")
    .split("\n").map((l) => stripMarks(l)).join("\n")
    .replace(/\b(?:next(?:\s+(?:step|action))?s?|action|recommendation|todo|sources?|refs?)\s*:.*$/gim, " ")
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, " ")
    .replace(/\barxiv:\s*\S+/gi, " ")
    .replace(/\bv\d+(?:\.\d+)*\b/gi, " ")
    .replace(/\b(?:PR|issue|ticket|commit)\s*#?\s*[0-9a-f]+\b/gi, " ")
    .replace(/[\w./-]+\.[a-z][a-z0-9]{0,6}(?::\d+)?\b/gi, " ");
  const re = /(?<![A-Za-z0-9_.#\-])[$€£~≈+−-]?\d(?:[\d,]*\d)?(?:\.\d+)?(?:\s?(?:%|percent\b|x\b|×|ms\b|seconds?\b|sec\b|s\b|minutes?\b|min\b|hours?\b|days?\b|[KMGT]B\b|°C|MPa\b|GPa\b|mm\b|µm\b|nm\b|kg\b|mAh\b|Wh\b|k\b|M\b|points?\b))?/g;
  return (cleaned.match(re) || []).map((s) => s.trim());
}

function findSource(text) {
  const url = text.match(URL_RE);
  if (url) return clip(url[0]);
  const patterns = [
    /\b10\.\d{4,}\/\S+/,
    /\barxiv:\s*\d\S+/i,
    /\bcommit\s+[0-9a-f]{7,40}\b/i,
    /\b(?:PR|issue|ticket)\s*#?\d+/i,
    new RegExp(String.raw`\b(?:sources?|refs?|reference|citation|log)\s*:` + NOT_ABSENT + String.raw`\s*\S(?:(?!\.(?:\s|$))[^\n]){0,60}`, "i"),
    /\b(?:according to|as reported in|documented in|cited in)\s+[^\n.,;]{3,40}/i,
    /\b(?!(?:node|next|vue|react|d3|three)\.js\b)[\w\/-]*[\w-]\.(?:py|js|ts|tsx|go|rs|java|cpp|md|csv|json|ya?ml|log|ipynb|pdf|xlsx|parquet|txt|sql)\b(?::\d+)?/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return clip(m[0]);
  }
  return null;
}

function findTest(text) {
  const positive = /\b(?:tested|re-?tested|benchmark(?:ed|s)?|a\/b test(?:ed)?|experiments?|measured|reproduced|replicated|simulat(?:ed|ions?)|trials?|trialled|back-?test(?:ed)?|load[- ]tested|unit tests?|tests? (?:passed|failed)|all tests pass|(?:verified|validated) (?:by|with|on|against)|ran (?:a|an|the|it|this|on|\d+)|held[- ]out|holdout)\b/gi;
  const hedge = /(?:\bskipped\s+(?:\w+\s+){0,2}$|\b(?:not|no|never|untested|without|yet to|needs?|should|could|would|will|to be|pending|plan(?:ned)? to|worth|if)\b|n['’]t\b)/i;
  const field = new RegExp(String.raw`\b(?:test|tested|method)\s*:` + NOT_ABSENT + String.raw`\s*\S.*`, "i");
  for (const s of sentences(text)) {
    const stated = s.match(field);
    if (stated) return clip(stated[0]);
    if (ACTION_FIELD.test(s) || IMPERATIVE.test(s)) continue;
    for (const m of s.matchAll(positive)) {
      const before = s.slice(0, m.index).split(/[,;]/).pop().slice(-60);
      const after = s.slice(m.index + m[0].length, m.index + m[0].length + 30);
      if (hedge.test(before) || /^\W*(?:\w+\s+){0,2}(?:not\b|never\b|pending\b|skipped\b|untested\b|\w+n['’]t\b)/i.test(after)) continue;
      return clip(m.index > 24 ? "…" + s.slice(m.index - 16).replace(/^\S*\s/, "") : s);
    }
  }
  return null;
}

function findAction(text) {
  const field = new RegExp(ACTION_FIELD.source + NOT_ABSENT + String.raw`\s*\S.*`, "i");
  for (const s of sentences(text)) {
    const stated = s.match(field);
    if (stated) return clip(stated[0]);
    const phrase = s.match(/\b(?:we should|you should|recommend(?:s|ed|ing)?|suggest(?:s|ed)?|propos(?:e|es|ed)|next step is)\b/i);
    if (phrase && !/(?:\b(?:no|not|nothing)\b|n['’]t\b)/i.test(s.slice(0, phrase.index))) return clip(s.slice(phrase.index));
    if (IMPERATIVE.test(s)) return clip(s);
  }
  return null;
}

export function checkFinding(raw) {
  const text = plain(raw);
  const nums = numbersIn(text);
  return {
    number: nums.length ? nums.slice(0, 3).join(", ") : null,
    source: findSource(text),
    test: findTest(text),
    action: findAction(text),
  };
}

const STOP = new Set("a an and are as at be been but by can could for from has have in into is it its may might of on or our should so than that the their then there these this those to was we were which will with would finding insight result source sources next step action test tested".split(" "));

export function tokens(text) {
  const words = text.toLowerCase().replace(URL_RE, " ")
    .replace(/\b(?:finding|insight|result|idea)\s*#?\d+/g, " ")
    .match(/[a-z0-9\u00c0-\u024f]+(?:\.\d+)?/g) || [];
  return new Set(words.filter((w) => !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(?:ing|ed|es|s)$/, "") : w)));
}

export function similarity(a, b) {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  const union = a.size + b.size - shared;
  const small = Math.min(a.size, b.size);
  return { jaccard: union ? shared / union : 0, contain: small ? shared / small : 0, small };
}

export function isDuplicate(a, b) {
  const s = similarity(a, b);
  if (s.small < 4) return s.jaccard >= 0.8;
  return s.jaccard >= 0.6 || (s.small >= 8 && s.contain >= 0.8);
}

// findings: [{ text, checks }]. `apart` holds indexes the user marked as not duplicates.
export function groupFindings(findings, apart = new Set()) {
  const groups = [];
  findings.forEach((f, i) => {
    f.index = i;
    f.tokens = tokens(f.text);
    let best = null, bestScore = 0;
    if (!apart.has(i)) {
      for (const g of groups) {
        const seed = g.members[0];
        if (apart.has(seed.index) || !isDuplicate(seed.tokens, f.tokens)) continue;
        const s = similarity(seed.tokens, f.tokens).jaccard;
        if (s >= bestScore) { best = g; bestScore = s; }
      }
    }
    if (best) best.members.push(f);
    else groups.push({ members: [f] });
  });
  return groups;
}

// "What matters this week": each comma-separated entry matches from the start of a word ("cost" finds "costs").
export const BOOST = 50;
export function keywordHits(text, input) {
  const hay = plain(text);
  const words = input.split(/[,;\n]/).map((w) => w.trim()).filter((w) => w.length > 1);
  return words.filter((w) => new RegExp(String.raw`(?<![\p{L}\p{N}])` + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu").test(hay));
}

export const scoreOf = (checks) => CHECKS.filter((c) => checks[c.id]).length * 25;

export const wordCount = (text) => (text.match(/\S+/g) || []).length;

export function readMinutes(text, decide, wpm = 200) {
  return wordCount(text) / wpm + decide;
}

// Strict order: the line falls before the first finding that does not fit.
export function cutIndex(minutesList, budget) {
  let used = 0, i = 0;
  while (i < minutesList.length && used + minutesList[i] <= budget + 1e-9) used += minutesList[i++];
  return { index: i, used };
}
