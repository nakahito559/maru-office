# CHERRY ON: RHYTHM STAGE 🍒

A 4-lane browser rhythm game for the virtual K-POP girl group **CHERRY ON**.

**Play:** https://nakahito559.github.io/maru-office/cherryon-rhythm/
(intended home: `https://nakahito559.github.io/cherryon-rhythm/`)

## Tracks
| # | Song | BPM | NORMAL | HARD |
|---|------|-----|--------|------|
| 1 | First Love (내겐 너무 눈부신) | 106.0 | 373 | 642 |
| 2 | CHERRY BOMB! | 128.0 | 368 | 619 |
| 3 | VELVET SECRET | 129.9 | 467 | 787 |

Every chart is generated from the master audio itself: spectral-flux onset detection
(5.8 ms resolution) + phase-locked beat tracking, then notes are snapped onto the real
onsets at beat / 8th / 16th subdivisions. No random placement — the BPM drifts inside
these Suno masters, and the grid follows the drift.

## Controls
- **Mobile:** tap the 4 wide lanes (multi-touch, chords need two fingers)
- **Desktop:** `D` `F` `J` `K` · pause with `Esc` / `Space`

## Features
- PERFECT ±45 ms · GREAT ±90 ms · GOOD ±135 ms · MISS
- Note speed 1.0x–2.0x, sync offset ±100 ms, Web Audio hit SFX on/off (saved locally)
- Combo, live accuracy, S/A/B/C ranks and best score per song & difficulty (`localStorage`)
- Casual mode — no life gauge, every stage can be finished
- Responsive canvas: 9:16 phones and 16:9 / 21:9 desktop, 60 fps `requestAnimationFrame`

## Files
```
index.html      entry point (itch.io: ZIP with index.html at the root)
css/ js/        UI + game engine (js/charts.js holds the note data)
audio/          128 kbps MP3 masters
img/            512x512 jackets
charts/         raw chart JSON (reference)
fonts/          subset display + body fonts
```

## Credits
Music & artwork © 2026 SoonStudio / CHERRY ON. Built with vanilla HTML5 canvas + Web Audio.
