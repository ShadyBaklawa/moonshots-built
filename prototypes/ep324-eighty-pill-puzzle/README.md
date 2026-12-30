# Eighty-Pill Puzzle

A small puzzle about finding what works when everything changes at once. A simulated person takes 80 invented capsules; you switch them on and off, advance month by month, and try to name the few that help. Then you can compare your guess with three testing methods.

All capsules and effects are fictional. This is not health advice.

## Origin

Moonshots EP #324, "Holiday Special: Answering the Hardest Questions We've Ever Asked", around 01:37:13. Paraphrased: Salim asks how Peter knows which of many longevity interventions works. Peter admits not knowing and says the proper method would be to stop everything and add things back one at a time.

As stated on the podcast (01:34:50): Peter says they take 80 different supplements or meds combined, and get blood tests probably once a month when optimizing.

## How to use

1. Press **Stop all**, then **Advance 1 month** and watch both charts.
2. Switch capsules on, one or many at a time, and keep advancing.
3. Look back with the **month log** (‹ ›) or by tapping a chart. The cabinet shows what was taken that month, and ▲ on the charts marks months where the set changed. **Use this set next month** restores it.
4. Change the tap mode to **flag as helper** and star your suspects.
5. Press **Reveal** to label all 80 capsules, score your flags and compare them with the three methods on the same person.
6. Run a method below to see its month-by-month chart, or average all three over 100 simulated people.
7. **New person** deals a fresh set of hidden effects.

## Real vs simulated

**From the episode:** the number of capsules (80) and the monthly testing rhythm.

**Invented (everything else):** capsule names, hidden effects, noise, carry-over, the person, and the methods' settings. Each person has 6 helpers (two of which only work as a pair), 4 harmful capsules (one only cancels a helper), 6 that move the blood marker without helping, and 64 that do nothing. These counts are illustrative choices, not claims about real supplements. The simulated person is not Peter or any real person.

**The methods** judge only by the function test (a noisy monthly reading) and ignore the blood marker. Each is graded against the hidden answers, which it never sees:

- *Take everything:* 1 baseline month, then 5 months with all 80. It singles out nothing.
- *One at a time:* 3 months off, then one added per month (83 months). A capsule stays if the function test rose by more than a fixed threshold. It can credit the pair only by a lucky wobble, because each half is removed before the other is tried.
- *Split into random groups:* 48 months, a random 40 on each month, then a stepwise regression of function on last month's function and which capsules were on.

Month counts divided by 12 are shown as derived years. The results reflect this toy model and its decision rules; they are not evidence about real testing methods.

## Ideas for v2

- Let the visitor choose how long each test lasts and the keep threshold.
- Washout periods and longer delayed effects.
- An adaptive group-testing method that narrows down suspects.
- Testing many people at once and showing how individual responses differ.

## Changelog

- **v1.1** (2026-12-28): corrected the description of what the methods read; added the month log with chart change marks and set restore; side-by-side score on Reveal; renamed "True function" to "Function test"; fixed the month-0 hint; larger capsule names on phones.
- **v1** (2026-12-28): first version with the 80-capsule cabinet, monthly charts, flag and reveal scoring, and three testing methods.
