# Digest Window

## What it is
A toy simulation of the "60–90 day study pause" that Dario's essay proposes between
self-improving AI model generations. Two curves race over three simulated years: a **paused
lab** that steps up in capability only after each digest window, and an **unpaused rival** that
climbs continuously. Four sliders control the pause length, the capability gain per step, how
much compute goes to alignment, and the rival's head start, so you can explore the trade-off the
hosts argue about rather than just reading their positions.

## Origin
From Moonshots EP #318, "Can AI Hack Everything? Inside Cybersecurity's COVID Moment," around
00:28:37. Dario's essay proposes studying an improved model for 60–90 days before using it to
build the next one. Salim argues that's unworkable with China racing ahead; Alex calls it a
"safety cartel"; Peter frames it as trading overnight, repeated self-improvement for time to
digest what changed. A second exchange around 00:44:31 debates how much compute should go to
alignment work — OpenAI's original plan was 20%, and Alex suggests Anthropic could spend as much
as 80%.

## How to use
- **Study pause length** — how many days the paused lab studies a model before building the
  next one. Drag toward 60–90 to match the podcast's proposal, or down to 0 to remove the pause
  entirely.
- **Capability gain per step** — how much capability the paused lab unlocks at the end of each
  digest window.
- **Alignment share of compute** — moving from 20% to 80% slows the paused lab's climb but
  shrinks the shaded risk band around its curve.
- **Rival head start** — how many days ahead the unpaused rival already is when the clock
  starts.

The summary line under the chart reports the final capability gap and how many human review
windows the paused lab completed in three simulated years.

## Real vs. simulated
- **Real (stated on the podcast):** the 60–90 day proposed pause, the "thousands of times"
  overnight self-improvement claim, and the 20% / 80% alignment compute figures — all pulled from
  `IDEA.json`'s verified figures and labeled with their timestamps in the slider hints.
- **Simulated:** the chart itself. Capability growth, the gain-per-step default, the risk-band
  math, and the rival's head start are a made-up exponential toy model built only to make the
  trade-off visible — not a forecast of any real lab, model, or country. The persistent banner
  above the chart says so at all times.

## v2 ideas
- Let visitors toggle a "China never pauses" vs. "all labs pause" scenario side by side.
- Add a second rival curve so three parties can be compared at once.
- Surface the underlying formula and its assumptions in an expandable "how this works" panel.

## Changelog
### v1
- Initial build: log-scale chart racing a stepped paused-lab curve against a continuous rival
  curve, four sliders, shrinking risk band, persistent simulation banner, and a live summary of
  the final gap and review windows completed.
