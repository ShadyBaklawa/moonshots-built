# Patron Gap Planner

## What it is
A one-screen planning tool for a principal investigator whose grant was cut or delayed. Enter
your annual funding gap, the headcount at risk, and three to four gift tiers, plus your own guess
at how many prospects convert into donors. The page shows, per tier, how many donors it would take
to close the whole gap with that tier alone, how many prospects you'd need to contact at your
guessed conversion rate, and how many staff-months a single gift at that size funds. It also builds
a 12-month donor-engagement calendar (WhatsApp-style updates, a lab tour, an annual meetup) that
you can copy as plain text to paste into your own notes.

## Where the idea came from
Moonshots #317 (David Sinclair / Peter Diamandis), around 01:10:01. Sinclair described his federal
funding being cut to zero; Peter had pledged $50K on an earlier episode, about 50 people joined a
donor circle with gifts from $50K to $1M, and the lab now runs on WhatsApp updates, lab tours and a
yearly meetup. Salim (on the episode) called it a template other labs could copy.

## How to use it
1. Enter your annual funding gap and the headcount you'd lose without it.
2. Edit the gift-tier amounts (leave Tier 4 at $0 if you only want three tiers).
3. Drag the conversion-rate slider to your own best guess of how many people you ask actually give.
4. Read the results table: each row is an independent "what if I closed the whole gap with only
   this tier" scenario, so donors × gift size always covers the gap.
5. Scroll to the 12-month calendar and hit "Copy as text" to paste it into an email, doc or notes app.

## What's real vs simulated
Every number in the results table and calendar comes from what you typed in — nothing is faked or
pre-filled as a real answer. The default values in the form are example starting points, each
labelled "example" or "optional," not a recommendation. The only fixed, non-editable content is the
"Anecdote from the podcast" box, which quotes Sinclair and Diamandis directly and is labelled as a
single lab's story, not a benchmark (Sinclair even gave two different headcounts for his lab in the
same episode, 25 and 30, which the box notes).

## Ideas for v2
- Per-tier conversion rates (a $250K ask usually converts differently than a $25K ask).
- Save/share a planner link via URL parameters so a PI can send their plan to a colleague.
- A simple donor CRM view: track real prospects by name against each tier.
- Let a PI import their own calendar dates (board meetings, conference travel) around the touchpoints.

## Changelog
### v1
- Initial build: gap/headcount/tier inputs, conversion-rate slider, per-tier donor/prospect/
  staff-months table, 12-month copyable engagement calendar, and the cited podcast anecdote.
