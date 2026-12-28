# StageMD — Offline Stage Chord Book, NNS, Metronome & MD Cues

A zero-dependency, installable **Progressive Web App (PWA)** built for **Android tablets** (and any phone or laptop) with 100% offline storage.

## Key Features

- **One-Tap Stage Role Presets (Collapsible Panels)**
  - **Singer**: Clean, centered lyrics only — hides chords, beat bar, metronome, and MD cue dock.
  - **Player**: Lyrics + chords/numbers + visual beat bar.
  - **# Chords**: Compact chords/numbers-only sheet.
  - **MD**: Full Music Director view with metronome, bar counter, and live cue pads.
  - Plus individual collapse buttons (`Chords`, `Lyrics`, `Beats`, `MD Dock`, `Zen` fullscreen).
- **Dual Numbering System**
  - **Nashville Number System (NNS)**: Toggle live between `ABC` (letters), `123` (numbers), or `Both`. Works in both directions—enter letter chords (`[G]`, `[D/F#]`) or Nashville numbers (`[1]`, `[5/7]`) and transpose freely.
  - **Songbook `#` Numbers**: Assign numbers like `#001`, `#042` and jump instantly with the numeric keypad.
- **Lookahead Metronome & Music Director (MD) Voice Cues**
  - Sample-accurate Web Audio click (`Woodblock`, `Beep`, `Soft Tick`, or `Silent` visual-only) with per-song BPM, time signature (`4/4`, `3/4`, `6/8`, etc.), tap tempo, and count-in.
  - **Spoken MD Cues**: Configurable pattern — default **`"3, 2, 1, Bridge"`**, `"Bridge, 3, 2, 1"`, section-only, or count-only.
  - **Auto-Cue**: Uses each section's bar count (e.g., `{section: Bridge | bars: 8}`) to automatically count into the next section and highlight/scroll the chart.
  - **Manual Cue Pads**: One-tap live pads (`Intro`, `Verse`, `Pre-Chorus`, `Chorus`, `Bridge`, `Tag`, `Repeat`, `Solo`, `Hold`, `Outro`, `All Out`) locked to the upcoming bar transition.
  - **In-Ear Monitor (IEM) Stereo Routing**: Pan the click track and custom recorded voice clips Hard Left / Hard Right / Center for Y-splitter stage cables.
  - **Custom Voice Recorder**: Record your own `"3"`, `"2"`, `"1"`, `"Chorus"`, `"Bridge"` clips straight from the tablet mic (or upload `.mp3`/`.wav`) for zero-latency sample-accurate stereo-panned playback.
- **Setlists, Editor & Offline Backup**
  - Gig setlists with per-setlist key overrides and Previous/Next song buttons.
  - Live-preview ChordPro editor with quick-insert buttons.
  - Export/Import full JSON backups or individual `.cho` ChordPro files.
  - Pure OLED black mode + Screen Wake Lock + Bluetooth foot-pedal / keyboard support (`Space`, arrow keys, `PageUp`/`PageDown`).

## Run Locally / Open on Your Android Tablet

```bash
cd /Users/hatsonnadar/.gemini/antigravity/scratch/stage-md
python3 -m http.server 8080
```

- Open `http://localhost:8080` on this computer, or `http://<your-computer-ip>:8080` on your Android tablet over the same Wi-Fi.
- For full **offline PWA installation** (`Add to Home screen` / `Install app`) and microphone recording on Android Chrome, host this static folder over HTTPS (e.g., free on GitHub Pages, Netlify, or Cloudflare Pages).

## Important Stage Tip (In-Ears & Backgrounding)

Android Chrome can throttle audio timers if the tablet screen turns off or the app is switched to the background. StageMD enables **Screen Wake Lock** automatically while playing in **pure OLED black** mode so the screen stays dim/awake and timing stays rock-solid throughout your set.
