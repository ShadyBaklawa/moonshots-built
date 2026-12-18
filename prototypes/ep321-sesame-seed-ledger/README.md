# The Sesame Seed Ledger

## What it is
A one-screen calculator that turns "how many AI queries do I run a day?" into something
you can picture: a jar filling with sesame seeds (water), a retro TV ticking up a timer
(energy), and a side-by-side comparison against one hamburger and one shower. A second
view lets you type in a task AI did for you and see the same energy/TV numbers framed
around it.

## Origin
From Moonshots EP#321, "The Year of Dario Amodei: TIME's Person of the Year and the Race
to Superintelligence," around 00:39:48–00:42:16. Peter Diamandis says a single AI query
uses about 0.33 watt hours of electricity and 0.002 milliliters of onsite water — roughly
a sesame seed's worth — and about 15 seconds of TV-watching worth of energy. He compares
that to an average hamburger, which takes 2,400 liters of water to produce (about 1.2
billion times more water than one query), and says it takes about 30 million queries to
equal one shower. Salim separately notes that golf courses use about 50 times the water
that data centers do, with no baseline given, so that's shown only as a quote.

## How to use it
Drag the "AI queries you run per day" slider. The seed jar, the TV timer, and the
hamburger/shower comparisons all update together. Tap the ⓘ buttons next to any figure to
see the exact line from the episode and its timestamp. Switch to "Value per energy" to
type in a task AI did for you and see the same energy total framed around it. Two small
number inputs (seed size, shower size) let you adjust assumptions the podcast didn't
pin down.

## Real vs. simulated
- **Real, from the episode (verified in `IDEA.json`):** energy per query (0.33 Wh), onsite
  water per query (0.002 mL), TV-seconds per query (15s), hamburger water (2,400 L), the
  1.2-billion ratio, the "30 million queries per shower" framing, and the golf-course quote.
- **Editable assumptions, not podcast figures:** the volume of one sesame seed (defaults to
  0.002 mL, so one seed ≈ one query's water) and the size of a shower in liters (defaults
  to 65 L). Both are labeled as assumptions in the UI and can be changed.
- **Illustrative only:** the "Value per energy" view's task text is whatever the visitor
  types — it carries no dollar figure or real-world value estimate, only the same real
  energy/TV numbers relabeled.
- The onsite-water note is shown persistently: the water figure excludes the water used
  upstream to generate the electricity, a distinction raised during the episode.

## v2 ideas
- Let visitors compare a whole year of their own query habits against a running total of
  hamburgers or showers, rendered as a timeline instead of a single ratio.
- Add a few more everyday comparisons (a load of laundry, a cup of coffee) if verified
  figures for them turn up in a future episode.

## Changelog

### v1.1
- Raised the `.info-btn` (ⓘ source) and `.inline-input` number-input touch targets to at
  least 40px so they're reliably tappable on a phone.
- Seed count and the TV clock now animate over ~400ms on every slider move instead of
  snapping instantly (skipped when `prefers-reduced-motion` is set).
- Bumped caption/annotation font sizes (assumptions, checksum math, tooltip popovers, the
  task label) for readability, especially on mobile.
- Moved the jar's "+N more" overflow label outside the seed field with a solid pill
  background so it no longer overlaps the seed dots at high query counts.
- Added a one-time dismissible tip pointing at the ⓘ buttons on first load, since the
  tooltip affordance wasn't obvious otherwise.
- Fixed a crash where typing an out-of-range value into the seed/shower size inputs could
  send the seed count negative and throw on render; those inputs now clamp to their
  declared min/max.

### v1
- Initial build: query slider, seed jar, TV timer, hamburger/shower comparison cards,
  value-per-energy toggle, source tooltips, onsite-water note.
