# COZY TILE: CAFE MATCH

A warm little triple-tile matching puzzle. Tap the pastries stacked in layers, drop them
into the 7-slot tray, and pop three of a kind.

- **Genre**: tile-matching / mahjong-style triple match puzzle
- **Platforms**: mobile web and desktop browsers (portrait-first, works on any screen)
- **Build**: plain HTML + CSS + JavaScript, no libraries, no build step
- **Assets**: every icon is an inline SVG drawn for this game; all sound is synthesised at
  runtime with the Web Audio API. There are no image, font or audio files.

## Play

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000/
```

For itch.io, upload this folder zipped with `index.html` at the root
(project type: HTML, embed in page, 480 x 854 or "mobile friendly" enabled).

## How to play

1. **Tap** a bright tile — it flies into the tray at the bottom.
2. Three identical treats in the tray **pop** and score points. Chaining matches without a
   break builds a **combo** multiplier.
3. Dimmed tiles are **covered** by a tile on a higher layer. Clear the layer above and they
   light up.
4. If all **7 tray slots** fill with no possible match, the round ends. A booster can save
   you, or the stage can be retried.
5. Clear every tile to finish the stage.

### Boosters

| Booster | What it does |
| --- | --- |
| **Undo** | Rewinds your last tile — board, tray and score all go back a step. |
| **Pocket** | Parks up to 3 tiles from the left of the tray in a side pocket to free space. Tap a pocket tile to take it back. |
| **Shuffle** | Re-deals the icons on the tiles still on the board. |

Each stage starts with a small supply. Clearing a stage adds +1 to each kind for the
following stages (up to +3), so a good run gets a little cushion.

## Stages

- **12 designed stages** with a gentle ramp: stage 1 is 30 tiles over 2 layers with 5 kinds;
  stage 12 is 90 tiles over 6 layers with all 12 kinds.
- **Endless Run** continues past stage 12 with fresh randomised 90-tile boards.
- Progress (unlocked stage, stars, best score, booster bonus, sound setting) is saved in
  `localStorage`.

### Fairness

Every stage is generated so that the total tile count **and** the count of every single tile
kind is a multiple of three. A stage can therefore always be cleared — no dead boards, no
"impossible" layouts.

## Files

```
index.html        markup and all screens
css/style.css     the whole look
js/icons.js       12 hand-written SVG coffee-shop icons
js/audio.js       Web Audio sound effects (no sound files)
js/levels.js      stage shapes, tile generation, type distribution
js/game.js        board, tray, matching, boosters, progress saving
```

## Technical notes

- Rendering: DOM tiles positioned on a unit grid; occlusion is an area-overlap test against
  tiles on higher layers, so a half-tile offset correctly blocks the tile underneath.
- Animation: CSS transitions; tiles fly to the tray with a fixed-position clone (FLIP-style),
  so layout never shifts.
- Audio starts on the first tap (mobile autoplay rules) and can be muted from the title or
  in-game speaker button.
- Tested at 390 x 844 (iPhone-class portrait) and on desktop; safe-area insets are respected.

## Credits

Design, code and illustrations made for this project. No third-party assets.
