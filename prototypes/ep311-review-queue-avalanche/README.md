# Review Queue Avalanche

## What it is
A single-screen simulation of the moment human code review stops scaling. Pull requests fall
like snow into a canvas "slope," pile up in front of a row of human reviewers, and occasionally
avalanche over the sides when a bin overflows. Sliders control AI output (model instances,
tokens per second, a productivity multiplier) and human review capacity (reviewers, review
speed). A gauge shows the share of AI-generated changes that actually get human eyes on them,
and once that share drops below a threshold the page flags the loop as "closed by default."

## Origin
From Moonshots #311 ("Jensen's Departure, NVIDIA's succession plan, AI doomer response, and
Demis talks RSI"), around 01:04:23. Demis Hassabis argued that in today's early recursive
self-improvement, humans still review AI-written code while engineers get roughly 3–5x more
productive (00:58:03). Emad Mostaque pushed back: no human can review output from "a 10,000
token a second model, then there's a hundred thousand" instances of it. This prototype lets you
feel the gap between those two positions by turning the dials yourself.

## How to use
- Drag **AI productivity multiplier**, **model instances**, and **tokens per second** up to
  increase AI output; drag **human reviewers** and **human review speed** to change review
  capacity.
- Watch the canvas: pull-request blocks fall faster and pile higher as AI output grows, and
  spill into neighboring stacks (an "avalanche") when a column fills up.
- Watch the **human-reviewed share** gauge and the red threshold marker on it (now labelled with
  the exact percentage). When the share drops below your chosen **threshold** slider, a "Closed
  loop by default" banner appears and the blocks turn red.
- Use the preset buttons to jump straight to **Demis's** scenario (3–5x productivity, loop still
  open) or **Emad's** scenario (10,000 tokens/sec × 100,000 instances, loop closed almost
  instantly). **Reset** returns to the baseline. A **"Scenario: …"** indicator above the buttons
  always shows which one (if any) is currently loaded, and the active button is highlighted.
- Hit **⚡ Max it out** to auto-ramp the productivity multiplier, instances, and tokens/sec to
  their maximum over a few seconds and watch the avalanche bury the queue and the banner flip,
  hands-free.
- Toggle **"What if a master agent helped?"** to layer a separate, purely hypothetical mitigation
  on top: a master AI agent periodically sweeps in and clears part of the backlog on its own,
  independent of the human-reviewed share above. This isn't from the episode or anywhere else —
  it's just a dial to play with an idea.

## Real vs. simulated
- **Real, from the episode** (see the "episode:" tags and preset buttons): the 3–5x productivity
  range Demis cited, and the 10,000 tokens/second and 100,000 model instances Emad cited.
- **Labelled assumption**: human review speed (PRs reviewed per reviewer per hour) is a made-up,
  editable number — the episode gives no figure for human review throughput.
- **Labelled illustrative**: the number of human reviewers on duty (a dial you set yourself), the
  conversion of "~50,000 tokens of model output ≈ one reviewable pull request" used to turn token
  throughput into a PR count, the closed-loop percentage threshold itself (which you can move).
- Everything else (the falling-block animation's pacing, bin layout, avalanche visuals) is a
  stylised illustration, not a measurement — it's scaled logarithmically so the demo stays
  watchable even at 100,000+ instances, not a literal one-block-per-PR count (a caption under the
  canvas says as much).
- **"What if a master agent helped?" toggle**: a pure hypothetical, invented for this prototype —
  not a claim, quote, or figure from the episode or any other source. It dramatizes the idea of a
  periodic sweep that clears part of the backlog, but its wake timing and clear-fraction are made
  up for the demo, and it deliberately does not change the honest human-reviewed-share math above.

## v2 ideas
- Let a second gauge show a rolling "review debt" (PRs skipped entirely vs. just delayed).
- Give the "master agent" toggle its own accuracy slider (e.g. what fraction of its triage is
  actually correct), so it becomes a genuine trade-off rather than a pure relief valve.
- Swap the log-scaled animation for a literal per-second counter so power users can audit the
  exact math driving the visuals.

## Changelog
### v3
- Rewrote the "master agent" toggle as a plainly-labelled hypothetical (no claimed source
  episode, no named people, no token-count figure) — it was previously attributed to an invented
  "later episode" and named speakers who never said those things.
- Made the default scenario busier (10 model instances instead of 1) so the canvas shows visible
  queue activity in the first few seconds instead of two blocks drifting down an empty pile.
- Added a caption under the canvas noting the animation pace is log-scaled for watchability, not
  a literal blocks-per-second count.
- Rounded the human-reviewed-share readout to a whole percent below 1% instead of showing
  false-precision decimals like "0.02%".
- "⚡ Max it out" now also ramps the productivity multiplier slider, not just instances and
  tokens/sec.

### v2
- Added a "⚡ Max it out" button that auto-ramps instances and tokens/sec to their maximum over a
  few seconds, so the avalanche and banner-flip moment is dramatic without manual slider dragging.
- Added a "Scenario: …" indicator and active-button highlighting so it's always clear which
  preset (if any) is currently loaded, versus a manually-adjusted "custom" state.
- Gave the gauge's threshold marker a visible, always-current text readout (and an `aria-label`)
  instead of a bare 2px div with no text alternative.
- Tagged the "human reviewers on duty" slider as `illustrative` (user-set), matching the other
  dials that already carried a tag.
- Added a "master agent" toggle: a clearly-illustrative, separate mitigation layered on the
  queue, where a master agent wakes periodically to clear part of the backlog.

### v1.1
- Fixed the on-page note to say ~50,000 tokens per PR (matching the actual `TOKENS_PER_PR`
  constant and this README, instead of a stale ~3,000 figure).
- Corrected the "four episode figures" claim to "three" (the figures shown as tags), and added
  a labelled note surfacing the fourth verified `IDEA.json` figure (Emad's "about an hour"
  DeepSeek V4 training claim) so every verified figure appears somewhere on the page.
- Added an `illustrative` tag to the "Effectively closed loop" threshold slider, matching this
  README's own description of it.
- Marked the "closed loop" banner as an `aria-live="polite"` status region so screen readers
  announce it when the loop flips.

### v1
- Initial build: sliders for productivity multiplier, model instances, tokens/sec, reviewers,
  and review speed; animated avalanche canvas; human-reviewed-share gauge with threshold
  banner; Demis/Emad presets; mobile-responsive layout.
