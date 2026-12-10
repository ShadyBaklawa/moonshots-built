# Clause Collision Checker

A browser-only tool for a compliance or ops lead who has to keep a company handbook or SOP
consistent: paste the document in and get a line-by-line list of broken cross-references,
conflicting deadlines and impossible date ranges, exportable as a CSV fix list.

## Origin

From Moonshots EP#320, "Why Elon Musk's Tesla–SpaceX Merger Collapsed (and When It Comes Back)",
around 01:23:34. Peter Diamandis described a legal AI firm that turned roughly 300,000 sections of
US federal law into checkable code, tested over 1.2 million cross-references, and flagged 65,000
faults — including a rule that gives two different antibiotic withdrawal periods for livestock
(5 days in one sentence, 24 hours in the next) and a date range that can't exist. This prototype
takes that same checking idea and applies it to one company's handbook instead of federal law.

## How to use it

1. Click **Load example document** to see a fictional handbook ("Bramblewood Foods") that
   reproduces the episode's examples, or paste your own policy text. Use headings like
   `Section 1. Purpose` so the checker can resolve references like "see Section 9".
2. Click **Run check**. The findings panel lists every:
   - **Missing target** — a "Section N" reference to a section that doesn't exist in the text.
   - **Deadline conflict** — two sentences about the same subject (withdrawal periods, notice,
     reimbursement, appeals, cancellations, response times) giving different time limits.
   - **Impossible date range** — a "from X to Y" / "between X and Y" range where Y comes before X.
3. Click a finding's **Line N** button to jump to and select that line in the text box.
4. Click **Export CSV** for a fix list with finding type, section, line text and suggested fix.
5. Optionally paste your own Anthropic API key (kept only in your browser) and click **Run AI
   pass** to have a model look for subtler, wording-based contradictions the rules above can't
   catch. Without a key, the panel shows clearly labelled example findings instead of an error.

## What's real vs. simulated

- The three rule-based checks (missing targets, deadline conflicts, date ranges) run entirely in
  your browser against whatever text you paste or the bundled example — nothing is simulated.
- The bundled example document is fictional and clearly offered as an example; it is written to
  mirror the kinds of faults described on the podcast (a withdrawal-period conflict and an
  impossible date range), not copied from any real company or statute.
- The figures in the intro paragraph refer to the podcast's own numbers about federal law, not to
  this tool's output on your document.
- The AI contradiction pass only runs on your own text if you supply your own API key. Without a
  key it shows two labelled example findings about the bundled sample document, not your text.

## v2 ideas

- Detect numbered-list and markdown-style headings (not just "Section N") for documents that
  don't use that exact wording.
- Distinguish "business days" from "calendar days" explicitly instead of normalizing both to 24
  hours, and let the user flag which subjects are genuinely equivalent.
- Group and de-duplicate findings when the same two lines turn up in more than one check.
- Let a team mark a finding as "accepted" or "false positive" and keep that state across visits.

## Changelog

### v1
- Initial release: rule-based cross-reference, deadline-conflict and date-range checks; bundled
  example document; CSV export; optional AI contradiction pass with example-mode fallback.
