# Christmas games

`index.html` is the front page, where you choose a game:

- **Krampus's Christmas Stronghold** (`game/`, with its guides in `guide/`): everything below, except the next section.
- **Pip & Pom Save Christmas** (`pip-and-pom/`): a gentler game for one or two players.

## Pip & Pom

Open `/pip-and-pom/` and choose 1 or 2 players. The two choices have separate saved games.

| | Move | Sword | Special item | Use, open, help | Wardrobe |
|---|---|---|---|---|---|
| Pip | WASD | F | G | E | Q |
| Pom | arrows | Enter | Right Shift or comma | / | full stop |

Esc pauses. With one player, both sets of keys move Pip. Keys can be changed on the title screen.
Game controllers and touch buttons (🎮) work too. Ctrl and Alt are not used, because Ctrl+W closes the tab.

The spec is `docs/PIP-AND-POM-SPEC.md`. Every number is in `pip-and-pom/js/config.js` and the maps are in
`floors.js`. It borrows three.js, the fonts and a few models from `game/`, so keep the folders side by side.
To look around without touching the save: `?floor=3`, `&players=1`, `&outfit=ginger`. To watch only the ending film: `?ending` or `?ending&players=1`.
Master Santa's voice was made with `tools/make-voice.py` (espeak-ng), and saved in `pip-and-pom/sound/`.

# Krampus's Christmas Stronghold

A five-floor Christmas dungeon game in Three.js, made to be rebuilt in MakeCode Arcade (or Scratch).

## Play

    ./play.sh

It prints the address to open on the iPad (over Tailscale) and on this computer. Only Python 3 is
needed. Nothing is downloaded while playing. `--port 8124` changes the port, `--local` keeps it on
this computer, `--lan` also opens it to other networks.

- Game: `/`. (On GitHub Pages: `game/`.)
- Ideas guide, "How would YOU build it?": `/guide/`
- Workshop, "Build your first level" in MakeCode Arcade: `/guide/first-level.html`
- Workshop, "Grow your game" (many monsters, a bag, objects, tidy files, your own blocks): `/guide/grow.html`
- Keys: WASD or arrows, Space (sword), E (item), F (open/use), Esc or P (pause), M (sound).
- No keyboard? The gamepad button at the top shows on-screen controls.
- The game saves at the start of each floor, in that browser only.
- To look around: `/?floor=3` starts on floor 3; add `&room=boss`, `&item=snowball` or `&mode=easy` (or `hard`, `extreme`). This never touches the save.

## Give it to somebody

`share/Krampus-Christmas-Stronghold.html` is the whole game in one file. On a computer, double-click
it: no server or internet needed. The PDFs beside it are the three guides.

These are built files, so they are not in git. Make them (after `npm install` in `tests/`) with:

    node tools/make-single-file.mjs
    node tools/make-pdf.mjs          # needs ./play.sh running

## Files

| Where | What |
|---|---|
| `game/js/config.js` | All the numbers: health, damage, speeds, XP |
| `game/js/floors.js` | Every room, drawn with letters |
| `game/js/` | The rest, one job per file. See `docs/DESIGN.md` |
| `guide/` | The slides, plus their pictures, which are in git because the pages show them |
| `guide/lesson/` | The MakeCode programs and pixel art shown in the guides |
| `tools/make-blocks.mjs` | Draws those programs as MakeCode blocks, using MakeCode's own drawer (needs internet) |
| `tools/make-own-blocks.mjs` | Loads the "your own blocks" code into the real MakeCode editor and photographs it (needs internet) |
| `tools/make-sprites.mjs` | Redraws those PNGs from the game |
| `tests/` | `cd tests && npm install && npx playwright install chromium webkit && npm test` |

`cd tests && npm run lesson` builds every MakeCode program with the real compiler and plays them
in the real simulator (needs internet).

Three.js (MIT) and the fonts Mountains of Christmas (Apache 2.0) and Fredoka (OFL) are included. Their
licences are in `game/lib/` and `game/fonts/`.
