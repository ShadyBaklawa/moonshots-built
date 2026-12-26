# Restore Clock

A tool for the owner who signs off on backups, not just the IT ticket: list your systems and
how they're backed up, and get them ranked by restore risk — with a reason for every rank — plus
a printable drill checklist and quarterly test schedule.

## Origin

From Moonshots episode 323 ("2027 Predictions: AI Cracks Physics, Quantum Computing Is Cooked,
and Bitcoin Hits $200K"), around 00:23:12. Peter Diamandis described AI-assisted intrusions
rising sharply and recovery firms already saturated, so victims often can't get help getting
back up and running. Salim Ismail gave examples of a central bank and a trillion-dollar asset
manager that were each offline for about two weeks after an attack. The idea: rehearse the
restore *before* an attacker forces the question, because nobody will be free to help you figure
it out live.

## How to use it

1. For each system (email, accounting app, client files, etc.), fill in how it's backed up, when
   a full restore was last tested, how long the business can survive without it (your tolerance),
   and an estimated restore time.
2. Press "Add system" to add it to the list — add as many as you need.
3. The "Ranked by restore risk" table updates live, worst first, with a plain-language reason for
   every rank.
4. Press "Print drill plan" for a clean, printable page: one checklist per system (timed restore
   steps) plus a quarterly schedule of drill dates going forward.
5. Press "Load example firm" to see it fully populated without typing anything.

## What's real vs. simulated

- **Real:** the ranking logic, the red-flag rules (never tested; backup on the same network as
  the original; no real backup), the gap calculation between your tolerance and your estimated
  restore time, and the printable checklist/schedule — all computed live from whatever you type in.
- **Your own input only:** every system, backup type, test date and tolerance comes from you.
  Nothing is sent anywhere; everything stays in the page.
- **Labelled estimates:** the default "estimated restore time" per backup type is an editable
  starting assumption, not a measurement of your actual systems — it's marked as an estimate in
  the form and in the printed plan.
- **Labelled example:** "Load example firm" fills in a fictional example firm so you can see every
  part of the tool without typing; it is marked as an example, not a real company.
- **Episode figures:** the "Why this matters" note quotes the podcast's own figures (AI-assisted
  intrusion growth, attack-rate trends, and the two outage examples), each marked "as stated on the
  podcast." They're informational only and don't feed into your ranking.

## v2 ideas

- Let a user save their system list in the browser (localStorage) so it persists between visits.
- Export the drill plan as a PDF, not just a print dialog.
- Add a "drill result" log per system so the next quarter's plan shows trend (did restore time
  improve?).
- Optional calendar-file (.ics) export for the quarterly schedule.

## Changelog

### v1
- Initial release: add/remove systems, live risk ranking with red flags and reasons, printable
  drill plan with per-system checklist and quarterly schedule, example-firm loader, episode
  figures note.
