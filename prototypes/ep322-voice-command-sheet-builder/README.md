# Voice Command Sheet Builder

A tool for anyone setting up hands-free, voice-driven computer control. Pick the apps you use,
describe your normal day, tick any mobility limits, and get a printable command sheet: exact
phrases to say per app, the expected result for each, a confirmation phrase for anything
destructive, a mic/environment checklist, and a practice-first order — one page per app.

## Where this came from

Moonshots episode 322 ("OpenAI's GPT-6.3 Astra"), around 00:47:36. After discussing OpenAI's
Skydive computer-use agent, the hosts watch a man with little hand use edit video in Premiere
purely by voice — Peter Diamandis calls it a godsend for disabled people, and Alex says it moved
him to tears. The gap the episode points at: these tools are powerful but generic, and someone
with limited mobility needs a person to map them to their own apps and tasks. This prototype is
that mapping step, made self-serve.

## How to use it

1. Pick every app you want a sheet for (Premiere Pro, Excel, Gmail, Word, Outlook, Slack, Zoom,
   Chrome, PowerPoint).
2. List your daily tasks, one per line, in your own words.
3. Tick any mobility limits that apply — this reorders the practice steps and checklist.
4. Optionally paste your own Anthropic API key to have the phrases reworded around your exact
   wording.
5. Click "Generate my command sheet", then "Print" — each app lands on its own printed page.

## Real vs. simulated

- The command phrases and expected results come from a bundled template library written for
  this prototype (`data/apps.json`), not a live product — the sheet is marked **Example**
  whenever no AI key is used.
- If you paste your own Anthropic API key, the same template phrases are sent to Anthropic's
  API (directly from your browser, using your key) to be reworded around your own task
  descriptions; that output is labeled "Personalized with your AI key" instead of Example. The
  key is kept only in the page's memory for that tab — never stored or sent anywhere else — and
  is optional.
- The mic/environment checklist and practice order are general good-practice guidance, not
  measured data.
- The only sourced figure in `IDEA.json` (OpenAI's claimed 5x speed-up for Skydive) is
  background context for the opportunity brief and isn't shown on this page.

## v2 ideas

- Let visitors save a sheet and come back to edit it as their apps or tasks change.
- Add more apps and let people request one that's missing.
- Offer a "tune-up" mode that diffs a new app version's menus against the saved sheet.

## Changelog

**v1.1** — Fixed a reflected self-XSS: task text and AI-personalized phrases were interpolated
unescaped into the command sheet's HTML, so a crafted task or AI response could run as live
script in the visitor's own page. All user-entered and AI-derived strings are now escaped before
rendering. Also made the app picker collapse to a single column on narrow phone widths.

**v1** — Initial release: app picker, task list, mobility-limit checklist, example command
sheets for 9 apps with destructive-action confirmations, optional AI personalization with a
user-supplied key, and print-to-one-page-per-app.
