# Query Footprint Statement Builder

A one-page tool for sustainability and procurement-response leads: list the AI tools your
company uses and how many queries each gets per month, and get back energy and water totals,
everyday comparisons, and a ready-to-paste disclosure paragraph for a customer questionnaire or
sustainability report.

## Origin

From Moonshots episode 321, "The Year of Dario Amodei," around 00:39:48. Peter walks through
OpenAI's report on average electricity and water per query, says those numbers need to reach
people who fear data centers, and compares a query to things like a hamburger and a shower.
Salim pushes back that the better measure is value created per unit of energy, not the raw
footprint. This tool takes the per-query numbers Peter cited and turns them into a statement a
company can actually hand to a customer or auditor.

## How to use it

1. Replace the three example rows under "Your AI tools" with your own tools and monthly query
   counts (or add/remove rows with "+ Add tool" and the &times; button).
2. Check the assumptions on the left — the energy and water defaults come from OpenAI's report
   as described on the podcast. Edit either one if you have a better source; every total and the
   disclosure paragraph update immediately.
3. Read the generated statement on the right: a per-tool table, monthly/yearly electricity and
   water totals, two everyday comparisons, and a disclosure paragraph.
4. Click "Copy disclosure" to put the paragraph on your clipboard, or "Print" for a one-page
   printable version of the whole statement.

## What's real vs. simulated

- The 0.33 Wh and 0.002 mL per-query defaults are the figures Peter cites from OpenAI's report,
  as stated on the podcast — labelled as defaults and editable.
- The 15-second TV comparison and the "30 million queries per shower" comparison are the
  illustrative comparisons used in that same discussion, labelled "illustrative comparisons" in
  the UI, not measured equivalencies.
- All query counts, tool names, and totals come from what you type in — nothing is fetched or
  guessed. The three starter rows are example data, clearly described as such, meant to be
  replaced before you print or copy the statement.
- No data leaves your browser; there is no server, API key, or tracking.

## v2 ideas

- Save/load a named statement (e.g. via a shareable URL or local file) so a team can keep last
  quarter's version on hand.
- Let a user attach a source note/link for a custom energy or water figure, and carry that
  citation into the disclosure paragraph automatically.
- Add a "value per unit of energy" framing next to the footprint numbers, echoing Salim's point
  in the episode, so the statement can show business value alongside resource use.

## Changelog

### v1
- Initial release: editable tool/query table, editable energy and water assumptions, live
  totals (monthly/yearly Wh and mL), TV and shower comparisons, disclosure paragraph with copy
  button, print-friendly one-page statement, responsive card layout on phone widths.
