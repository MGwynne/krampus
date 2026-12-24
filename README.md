# Krampus's Christmas Stronghold

A five-floor Christmas dungeon game in Three.js, made to be rebuilt in Scratch.

## Play

    ./play.sh

It prints the address to open on the iPad (over Tailscale) and on this computer. Only Python 3 is
needed. Nothing is downloaded while playing. `--port 8124` changes the port, `--local` keeps it on
this computer, `--lan` also opens it to other networks.

- Game: `/`. Slide guide for building it in Scratch: `/guide/`. (On GitHub Pages: `game/` and `guide/`.)
- Keys: WASD or arrows, Space (sword), E (item), F (open/use), Esc or P (pause), M (sound).
- No keyboard? The gamepad button at the top shows on-screen controls.
- The game saves at the start of each floor, in that browser only.
- To look around: `/?floor=3` starts on floor 3; add `&room=boss`, `&item=snowball` or `&mode=easy`. This never touches the save.

## Give it to somebody

`share/Krampus-Christmas-Stronghold.html` is the whole game in one file. On a computer, double-click
it: no server or internet needed. `share/How-Would-You-Build-It.pdf` is the guide as a PDF.

Both are built files, so they are not in git. Make them (after `npm install` in `tests/`) with:

    node tools/make-single-file.mjs
    node tools/make-pdf.mjs          # needs ./play.sh running

## Files

| Where | What |
|---|---|
| `game/js/config.js` | All the numbers: health, damage, speeds, XP |
| `game/js/floors.js` | Every room, drawn with letters |
| `game/js/` | The rest, one job per file. See `docs/DESIGN.md` |
| `guide/` | The slides, plus `guide/sprites/`: PNGs to upload to Scratch. These are in git because the guide shows them |
| `tools/make-sprites.mjs` | Redraws those PNGs from the game |
| `tests/` | `cd tests && npm install && npx playwright install chromium webkit && npm test` |

Three.js (MIT) and the fonts Mountains of Christmas (Apache 2.0) and Fredoka (OFL) are included. Their
licences are in `game/lib/` and `game/fonts/`.
