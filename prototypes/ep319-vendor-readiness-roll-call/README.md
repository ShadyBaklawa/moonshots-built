# Vendor Readiness Roll Call

A working tool for ops and security leads at mid-size companies (roughly 50–500 staff, 30–150
SaaS vendors) who have to answer customer or auditor security questionnaires and have no idea
which of their own vendors are ready for post-quantum encryption. Paste your vendor list and get
a ranked outreach plan, a ready-to-send questionnaire for each vendor, and a tracker you can
update and export.

## Where this came from

From Moonshots episode #319, "AI vs. Encryption: Are We Entering the Post-Encryption Era?"
(around 00:42:14). Peter Diamandis described the NSA and the White House cyber office telling
national security systems to speed up the move to post-quantum cryptography, backed by the big
AI and cloud companies — and Alex noted that even today's post-quantum schemes feel uncertain.
The business idea behind this prototype ("Quantum Roll Call") is a fixed-fee service that polls
a company's vendors about their post-quantum plans and tracks the gaps.

## How to use it

1. Paste your vendors, one per line, as `Vendor name: what they handle` — using `payments`,
   `logins`, `customer data` or `internal only` (comma-separate more than one). No example at
   hand? Click **Load 10 example vendors**.
2. Click **Rank my vendors**. You get a table ranked by exposure (payments and login vendors
   rank above internal-only tools), with an exposure badge per vendor.
3. For each vendor, click **Copy questionnaire** to copy a ready-to-send email naming that
   vendor and listing the fixed 6-question rubric. Paste it into your email client.
4. As replies come in, update each vendor's **Status** and **Last contacted** date. Marking a
   vendor "Answered: no plan" turns its row red and updates the "Not ready" count.
5. Click **Export CSV** any time for a vendor / exposure rank / status / last-contacted sheet.
6. Optionally, paste a vendor's actual reply into the **Grade a vendor's reply** panel with your
   own Anthropic API key to have it graded question-by-question against the rubric. Without a
   key, click **Show example grading** to see how the grading works on a bundled sample reply.

## What's real vs. simulated

- The vendor list, exposure ranking, questionnaire emails, statuses and CSV export all run on
  whatever you paste — nothing here is canned.
- The 6-question rubric is a fixed, bundled question set written for this tool (paraphrased
  from the kind of questions a post-quantum audit would ask), not the podcast transcript.
- AI grading of a pasted vendor reply only runs if you supply your own Anthropic API key; the
  key is kept only in this browser (localStorage) and sent only to Anthropic's API for that
  request.
- With no API key, "Show example grading" loads a bundled sample vendor reply and a bundled
  example grading, clearly labeled "Example — not AI-graded." It never claims to be a real
  vendor's answer.
- The "four papers" figure in the episode is referenced only in `IDEA.json`'s figures list, not
  shown in this tool, since it isn't part of this flow.

## Ideas for v2

- Let a visitor save and reload their vendor list and statuses (e.g. via a shareable link or
  local file), since everything currently resets on reload.
- Auto-draft a follow-up nudge email for vendors stuck at "Questionnaire sent" past some number
  of days.
- A lightweight public status page per company, matching the "$300/month quarterly re-polling"
  idea in the business brief.

## Changelog

### v1
- Initial release: vendor paste-and-rank flow, exposure scoring, per-vendor questionnaire copy,
  editable status/last-contacted tracker with CSV export, and an optional AI-graded (or
  example-graded) vendor reply panel.
