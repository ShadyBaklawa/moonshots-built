# Keystroke Eavesdrop Lab

## What it is
A browser-only toy that tries to guess a secret word you type using nothing but the timing
between your keystrokes. You first type a training sentence so the page learns your personal
typing rhythm (average time between letters), then you type one word from a bundled list of 20
without revealing which one. The page ranks all 20 candidates by how closely your trained rhythm
predicts each one's typing time, and shows a top-5 guess list with confidence bars. An optional
microphone mode draws a live waveform and marks loud sound spikes (like key clicks) using a
simple volume threshold.

## Origin
Inspired by Moonshots EP #322 ("OpenAI's GPT-6.3 Astra"), around 00:49:13, where Imad Mostaque
describes Astra listening to someone typing (or writing with a pencil) and inferring what they
wrote, and earlier locating tennis players on a court from sound alone — prompting the hosts to
conclude privacy is "cooked." This prototype paraphrases that anecdote as a small, honest,
timing-only guessing game; it does not reproduce or claim the ability described on the show.

## How to use
1. Type the training sentence shown ("the quick brown fox jumps over the lazy dog") at your
   normal pace. The progress bar fills as you go.
2. Once training is complete, optionally click "Show the 20 possible words," pick one, then type
   it into the secret-word box and click "Guess my word" (or press Enter).
3. Read the ranked top-5 guesses and their confidence bars. Click "Reveal what I actually typed"
   to check yourself.
4. Optionally click "Enable microphone mode" to see a live amplitude waveform with a marker drawn
   at each detected sound spike.

## Real vs simulated
- **Real:** all keystroke timing capture, the per-letter speed model, the ranking math, and the
  microphone waveform/amplitude-spike detection happen live in your own browser using the Web
  Audio API and `performance.now()` timestamps.
- **Simulated / illustrative:** the "guessing" is a simple heuristic (predicted typing time from
  your trained per-letter speed vs. each candidate word's letter count and spelling) — it is not
  a sound-to-text or sound-to-letter AI model, and it is not the capability described on the show.
  The microphone mode only detects loud amplitude spikes; it does not identify which key was
  pressed from the sound.
- **Never leaves your device:** no keystrokes, audio, or timing data are transmitted anywhere.
  There is no backend and no network calls other than loading the bundled word list file.

## v2 ideas
- Let the model learn per-letter-pair (bigram) timing instead of per-letter, for sharper guesses.
- Combine microphone click timing with the typing-timing model for a true audio+timing demo.
- Let visitors add their own word list and see how dictionary size changes guess confidence.

## Changelog
### v1.1
- Fixed the "Reveal what I actually typed" button's touch target (was 36px, now meets the 40px
  minimum).
- Replaced the blocking `alert()` on an incomplete guess with an inline, dismissible error message
  styled like the rest of the terminal UI.
- Added a "Turn off microphone" control that stops the media stream tracks and closes the audio
  context, instead of leaving the mic live for the rest of the session.
- Added an on-page explanation of why same-length words are the hardest to distinguish (keystroke
  count narrows to a word length; per-letter timing then picks among same-length words, which is
  noisier).

### v1
- Initial release: training sentence, 20-word hidden list, top-5 ranked guesses with confidence
  bars, optional microphone waveform + click-spike detection, phone-responsive stacked layout.
