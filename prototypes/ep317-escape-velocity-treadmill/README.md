# Escape Velocity Treadmill

A toy simulator of "longevity escape velocity": set how many months of life expectancy medicine
adds per year, and watch a runner either get caught by aging or outrun it on a treadmill, with a
chart marking the exact year it happens.

## Origin

From Moonshots [#317, "Can the GLP-1 Market Outpace the AI Market? Inside the Coming Longevity
Boom With David Sinclair"](https://podscripts.co/podcasts/moonshots-with-peter-diamandis/can-the-glp-1-market-outpace-the-ai-market-inside-the-coming-longevity-boom-with-david-sinclair-317),
around 00:43:33. David Sinclair said today's medicine adds roughly three months of life
expectancy per calendar year, and that "escape velocity" — where each year of science adds back
more life than the year itself takes away — needs twelve months gained per year. Alex
Wissner-Gross suggested escape velocity could already be "spiky": some subgroups reaching it
before the general population.

## How to use it

- Drag **Starting age** and **Months of life expectancy gained per year** (default 3, the rate
  from the episode). At 12+ months/year, the runner reaches escape velocity immediately.
- Turn on **Accelerating gains** to make the gain rate climb year over year instead of staying
  flat, and see the calendar year it crosses the 12-month threshold.
- Turn on **Spiky escape velocity** to race three illustrative cohorts with different gain and
  acceleration rates side by side.
- Watch the treadmill: the runner drifts toward "CAUGHT" if the gain rate stays below 12
  months/year, or toward "ESCAPE" once it reaches or passes it. The chart below plots the gain
  rate over time against the 12-month threshold and marks the crossing or end point.

## Real vs. simulated

- **Real, from the episode:** the "~3 months gained per year today" and "12 months per year
  needed for escape velocity" figures (both timestamped and quoted in `IDEA.json`).
- **Simulated / illustrative:** the starting life expectancy baseline (85 years, an assumption),
  every acceleration rate, and the three spiky-mode cohort profiles ("Average pace", "Early
  adopters", "Research frontier"). None of these are measurements — they're toy inputs to make the
  mechanic visible. A banner and footnote on the page make this explicit; this is a simulation,
  not a personal forecast or medical advice.

## v2 ideas

- Let visitors name and tune their own custom cohort instead of only the three presets.
- Add a short annotated timeline of real historical gains in life expectancy for context.
- Let the acceleration rate itself decelerate (an S-curve) instead of growing without bound.

## Changelog

### v1
- Initial release: gain-rate slider, optional acceleration, spiky three-cohort mode, animated
  treadmill race, and a crossing/caught chart.

---

Inspired by Moonshots #317, "Can the GLP-1 Market Outpace the AI Market?", around 00:43:33.
Fan-made prototype, not affiliated with the show.
