# Century Squeeze

## What it is
An interactive timeline that squeezes a century of invention (1925–2025) into a much
shorter calendar window — 10, 3, or 1 year — and shows a second "absorption" track
running at society's fixed real-world pace underneath it. A live counter tracks how
many breakthroughs have already happened but haven't been fully absorbed yet.

## Origin
From Moonshots EP#320 ("Why Elon Musk's Tesla–SpaceX Merger Collapsed (and When It
Comes Back)"), around 00:12:22. Peter Diamandis cites Ray Kurzweil's claim that
2025–2035 will match the progress of 1925–2025, and says that could compress to three
years starting 2027, and to a single year by 2029. Salim Ismail counters that society
takes about 19 years to fully metabolize each breakthrough — the gap this prototype
visualizes.

## How to use
1. Pick a compression window (10, 3, or 1 year) — the milestone dots bunch together
   into that span on the calendar.
2. Drag the lag slider to change how long society takes to absorb each breakthrough
   (default 19 years, per Salim's estimate).
3. Hit Play, or drag the scrub slider by hand, to move the playhead across time.
   Breakthrough dots light up as they occur; absorption dots light up (and turn green)
   once that breakthrough has been fully metabolized.
4. Watch the "unabsorbed breakthroughs" counter — it grows the more you compress the
   window, because the breakthroughs arrive faster but absorption still takes the same
   19 (or however many) real years.

## Real vs. simulated
- **Real (from the episode, labelled as hosts' forecasts):** the three compression
  windows (2025–2035, 2027–2030, 2028–2029) and the default 19-year absorption lag.
  These are Peter Diamandis's and Salim Ismail's stated predictions/estimates, not
  measured outcomes — the UI calls this out directly.
- **Illustrative / simulated:** the 15-item milestone list (Television, Penicillin,
  Apollo 11, iPhone, etc.) is a hand-picked set of well-known inventions for
  demonstration purposes only. It was not generated from the podcast and its spacing
  is approximate. This is labelled in-page and in `data/milestones.json`.

## v2 ideas
- Let visitors add their own milestone and see where it lands when compressed.
- Compare two lag values side-by-side (e.g. "optimist" vs "pessimist" absorption rate).
- Add a second scrubber representing a person's working lifetime, to show how many
  compressed centuries a single career could span.

## Changelog
### v1
- Initial build: compression picker (10/3/1 year), lag slider, scrubber/playhead,
  dual milestone/absorption tracks, unabsorbed-breakthroughs counter.
