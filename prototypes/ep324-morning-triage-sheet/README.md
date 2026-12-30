# Morning Triage Sheet

For R&D and product leads whose agents work overnight. Paste the findings, say how many minutes you have, and get a ranked reading queue, a list of what each finding still lacks, and a brief to copy. It runs entirely in the browser.

## Origin

Moonshots EP #324, around 00:29:24. Dave says their agents now return more insights each night than anyone can absorb, that unsorted agents run down rabbit holes, and that translating AI ideas for humans is an emerging job. The sheet is a first tool for that job, and a sketch of the service idea behind it, an "Overnight Findings Desk" (a concept, not a live service).

## How to use

1. Press **Clear and paste mine** and paste your agents' findings, with a blank line between them. Text with no blank lines is split on numbered or bulleted items. **Undo** brings back the text and marks you replaced.
2. Optionally list **What matters this week**. A finding that mentions one of the words gets +50 in the ranking; its score does not change.
3. Set **Minutes I have**. Findings above the "Read today" line fit in that time.
4. Each card shows the four checks as chips. Tap the chips to see the text that triggered each one, then tap a check to correct it, **Pin to top** what you know matters, or press **Not duplicates** to split a wrong group.
5. Copy the **Morning brief**, the **Send back to agents** request for weak findings, or the **Format for tonight** instructions for your agents.
6. Optional: add your own Anthropic API key to draft a plain-language explanation of a finding.

On a narrow screen, example mode folds the paste box away; **Show example and settings** opens it.

## What is real and what is not

- **Your results** come from your own text and visible rules in `triage.js`. Each finding gets 25 points each for a number (digits), a source, a stated test and a next action.
- **Scores measure support on paper, not truth.** The rules do not open sources, check numbers or judge importance. They can be fooled and they can miss things.
- **Duplicates** are a word-overlap guess. Findings that say the same thing in different words are missed; templated findings about different things may be grouped.
- **Reading time** is an illustrative assumption: 200 words a minute plus 2 minutes of thought per finding (editable). It is a first pass, not full understanding.
- **Example mode** (shown on load) uses made-up findings from `data/example.js`, tagged "Fictional example". The `example.com` links are placeholders.
- **AI drafts** happen only when you press the button. That one finding goes to `api.anthropic.com` with your key. The key is kept in this browser's storage only if you tick "Remember". Pasted findings are never stored.

## Ideas for v2

- Remember which findings were seen on earlier nights and flag repeats.
- Team-specific priorities and checks (for example, "has a cost estimate" or "names a material").
- Record act / send back / drop decisions, and show which agents' findings are acted on.
- Import a folder of agent output files.

## Changelog

- **v1.1** (2026-12-28): checks now read through Markdown emphasis, backticks and quotes, and treat "untested" and "skipped" as absent; bold or bulleted field lines stay with their finding. Checks fold into a chip row and the default time is now 5 minutes, so the "Read today" line shows sooner. Narrow screens fold the example text away. Added a "What matters this week" ranking boost and a one-tap Undo.
- **v1** (2026-12-28): paste and split, four-check scoring with overrides, duplicate grouping with number-mismatch warning, time-budget line, brief and follow-up templates, optional AI drafts, fictional example mode.
