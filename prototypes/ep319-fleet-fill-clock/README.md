# Fleet Fill Clock

An animated robotaxi assembly line with a speed-adjustable simulated clock that
races toward the production milestones discussed on the podcast: replacing
every taxi in New York, then every taxi and ride-hail car in the US, with a
20-million comparison bar for scale.

## Origin

Moonshots EP #319, around 00:24:28. Emad Mostaque discussed robotaxi
production: cars "coming off the line every 10 seconds, with a goal of every
five seconds" (00:15:09), that pace being "3 million a year" (00:24:28),
40,000 robotaxis replacing every taxi and Uber in New York, and half a million
to a million covering the whole US (00:25:16), alongside Elon's claim of 20
million robots replacing every US manual worker.

## How to use

- Drag **Seconds per robotaxi off the line** between 5s and 10s to change the
  production rate.
- Toggle **24/7 nonstop** vs **Realistic shifts** (the latter unlocks a
  **Plant uptime** slider, explicitly labeled as an assumption).
- Press **Run clock** to fast-forward a simulated calendar at the speed set by
  **Simulated clock speed**; watch the milestone bars fill and flip to
  "✓ Reached" with the date they crossed.
- Click **Jump clock here** on any bar to skip straight to the moment that
  milestone is reached at the current rate.

## Real vs. simulated

- Real, as stated on the podcast: the 5s/10s interval figures, the "3 million
  a year" figure, the 40,000 New York figure, the 500k–1M US range, and the
  20 million robots figure — all listed with timestamps in the citations
  section.
- Calculated, not measured: cars-per-year and every milestone date are simple
  math from the stated interval and uptime, not real production data.
  Nothing here reflects actual robotaxi output.
- Illustrative / simulated: the cars gliding across the assembly line animate
  at a comfortable visual pace that loosely tracks the interval slider — they
  are not timed to the real interval. The simulated calendar clock is an
  accelerated, user-controlled playback, not real time.
- Assumption: plant uptime below 100% is a value you choose, not a reported
  figure, and is labeled as such in the UI.

## v2 ideas

- Let users compare two interval/uptime scenarios side by side.
- Add a scrubber to replay the whole race and pause exactly at each milestone crossing.
- Surface a running tally of how many "New Yorks" worth of taxis have been replaced.

## Changelog

### v1.1
- Fixed the comparison bar's unit label: it showed "20,000,000 robotaxis" even
  though that figure is Elon's claim about worker-replacement robots, which
  contradicted the bar's own "(comparison, not taxis)" title. The label now
  reads "robots (comparison, not robotaxis)" for that milestone only.
- Added a short caption under the comparison bar clarifying it reuses the
  robotaxi production rate purely as a scale reference.
- Added a brief glow pulse on a bar's track the moment it flips to reached
  while the clock is running.
- The assembly-line animation pace now loosely tracks the interval slider
  instead of a fixed 900ms.

### v1
- Initial build: assembly line animation, interval/uptime/clock-speed controls,
  four milestone bars with live fill and reached/projected dates, mismatch
  explanation note, and podcast figure citations.
