# Christmas games

`index.html` is the front page, where you choose a game:

- **Krampus's Christmas Stronghold** (`game/`, with its guides in `guide/`): everything below, except the next section.
- **Pip & Pom Save Christmas** (`pip-and-pom/`): a gentler game for one or two players.

## Pip & Pom

Open `/pip-and-pom/` and choose 1 or 2 players. The two choices have separate saved games.

In a VR headset (Meta Quest and others), open the page in the headset's browser and press "🥽 Play in VR" on the title page. It is for one player,
and uses the 1 player saved game. You are the elf; in the films you stand where the camera is; and the games that are only played from above (the castle,
Baddie Mode, the ring) become a dolls' house on a table. The Workshop and My progress stay on the normal page.
Your own levels and Robot Wars work in VR too: start them on the normal page, pause, and press "🥽 Back into VR". Two robots fight while you stand at the ropes.
In the mini games you point with your right hand: the sleigh flies there, the catapult aims there, and in Krampus's Castle you pull the trigger on a
golden ring to put a baddie on it. Hacker Elves works too. Before every mini game, and when you pause, a board says which button does what.

**✨ High res** (title page, pause page, or the ✨ button) gives the game soft cloth, real snow, shiny gold, coloured light, and characters with proper faces,
hands, knees and hooves. You see it through the elf's eyes, in VR, in the films and in the mini games. The view from above stays as it is.
It is about 28 KB, and is only downloaded when somebody presses the button, because nothing is a picture or a model file: it is all worked out on your device.
`fine.js` has the surfaces and the light, `clay.js` turns soft lumps into a smooth skin, and `finemen.js` has the characters. `tests/pippom-fine.test.mjs` tests it.

| Left hand | | Right hand | |
|---|---|---|---|
| Stick | walk, or steer | Stick | turn; push it in to fit your height again |
| Trigger | magic | Trigger, or swing your arm | sword |
| Squeeze | snowman friend | Squeeze | next spell |
| X / Y | Jingle Boom / pause, or skip | A / B | use, open / special item |
| Push the stick in | wardrobe | | |

If the headset goes back to its browser, press "🥽 Back into VR" on the paused page.
The button only shows when there is a headset, and the page must be `https` (GitHub Pages is). `pip-and-pom/js/vr.js` is only downloaded then.
What both games share is in `game/js/headset.js`. `tests/pippom-vr.test.mjs` plays it in Meta's headset simulator.

| | Move | Sword | Special item | Use, open, help | Wardrobe | Snowman friend |
|---|---|---|---|---|---|---|
| Pip | WASD | F | G | E | Q | R |
| Pom | arrows | Enter | Right Shift or comma | / | full stop | L |

Esc pauses. With one player, both sets of keys move Pip. Keys can be changed on the title screen.

The 👁 button (or V for Pip, K for Pom) looks through that elf's own eyes, and goes back again: left and right turn, up walks.
Each player chooses for themselves, and it works in Workshop levels too.
Game controllers and touch buttons (🎮) work too. Ctrl and Alt are not used, because Ctrl+W closes the tab.

There are four modes: Easy, Normal, Hard and Extreme. Extreme opens after finishing floors 1 to 5 on Hard or above.
The snowman friend is learned from a level-up card (from level 3), or from The Snowman's chest.
From level 8 there is the Jingle Boom 🔔 (T for Pip, ; for Pom): a ring of bells that hits everybody round you, and reaches further at higher levels.

Playing again keeps your levels, so the baddies grow too: more of them, more health, harder hits, and more stars. It depends on how far
you are above the usual level for the floor, so the first time through is not changed. The numbers are in `game/js/stronger.js`.
Every level takes longer than the one before. On replays each floor also has a surprise, such as giant or tiny baddies
(`game/js/twists.js`, used by both games), and the best time for each floor is kept.

Magic and new weapons start on the second game: the chests on floors 1, 3 and 5 hold three new things each time (`AGAIN_GIFTS` in `config.js`),
from a wand and Magic Missile up to Time Stop. Spells (`spells.js`) use mana, the purple bar. C (Pip) or O (Pom) does a spell, X or I
picks the next one. The wardrobe changes your weapon. On floor 2 of the second game there is a cat (`pet.js`). It follows its elf, helps a
little, and cannot be hurt. Walk up to it and press USE to stroke it; the wardrobe puts it away and brings it back. There are new costumes on replays too, and in the secret floors.

**Spoiler:** there are three secret floors, called the Tanglewood. The way in is on floor 4, in the room to the left of the
start. Clear that room, then look at the top wall for a purple crack that flickers between two trees, and press USE.
The clues: a whisper when floor 4 starts, fairy lights that turn purple, and dark roots that creep out once the room is clear.

**Another spoiler:** once Krampus is beaten there are five more, the glitch world. Robots have taken over from the elves, Santa 2.0 thinks
that everybody wants socks, and at the very end you fall into a broken video game and meet GAME OVER. The way in is on floor 2,
in the room to the left of the start: clear it, then look for a floor tile near the bottom right that flickers and buzzes, and press USE twice.
It is made for elves of about level 17 and up. Its characters are in `glitch.js`, and its films in `skits.js`.

**One more spoiler:** behind a Spanish flag there are five floors where everything is in Spanish. The way in is on floor 3: look for the flag
on the wall near a door, and say hello. It opens once Christmas has been saved. A little donkey teaches the words with pictures, and then you
need them: fetch three red stars, hit the piñata on the left, give the hungry log the milk, answer the camels, and open the gold doors.
A wrong answer only gives a hint, it never hurts. The bosses shout a word, and you run to the right picture. The small English under the
Spanish goes away after a few visits. 🇪🇸 My Spanish words on the title page shows every word, and says it if the device has a Spanish voice.
There is a mystery as well: somebody stole the Christmas Star. Inspector Gazpacho has one clue on every floor. Fill in the missing verb, read
about the six people, cross off who it cannot be, and name the thief on the last floor. It is somebody else every time. The gold doors, the camels
and the bells ask for whole sentences: the missing word, the right form of the verb (yo soy, tú eres), or the words in the right order. The donkey shows one verb on
each floor, and the last one is about yesterday. A wrong answer says why it is wrong.
It is the Spanish of Spain. The words and what the game says are in `words.js`, the sentences, verbs and the mystery in `frases.js` (easy to add to), and
the characters and puzzles in `spain.js`.

**And two more:** the big silver dish on floor 1 smells of gravy. Under it is the Christmas dinner: five floors of puddings, potatoes, pigs in
blankets and sprouts (`dinner.js`). The first boss drops the Gravy Blaster, which really covers the baddies in gravy (`coat.js`) and slows them down.
Brussel Muscle, on the fourth floor, has the Stinky Sprout Suit: everything you do is poison.
The very big die on floor 5 goes to the dungeon: seven floors with goblins, mimics, The Eye Demon, a lich, a demogorgon, a red dragon, and
Dungeon Master Santa (`dungeon.js`). A gnome lets you choose a class: fighter, wizard, cleric or rogue. Each has its own power, on USE
(`classes.js`), and the suits are yours to keep. In the inns there are a shop, small quests, and people you can talk round by rolling a die that really
rolls (`inn.js`, `die.js`). Both places open once Christmas has been saved.

**And one for thinking:** on floor 4 there is a blackboard with a sum that is not finished. Behind it is the Number Kingdom: five floors, and each has a
lesson that explains first and then lets you find out. Scales show what x is, price lists need two clues for x and y, angles knock down a tower with a catapult,
a casino has a cheating die to catch, and in the last castle everybody tells the truth or lies. The numbers are different every time. A wrong answer says why it cannot be right, never
what is right. The bosses shout a sum, and you run to the answer. The thinking is in `sums.js` (no drawing, easy to test), the pages in `desk.js`, and the
people and lessons in `numbers.js`.
**The Lucky Snowflake** (`casino.js`) is there too, and once you have sat at a table it is one of the games on the title page: blackjack, poker with Bluffing Bob, and
roulette, all properly random. The coins are chocolate and have nothing to do with the rest of the game. "What are my chances?" helps you count, and "100 quick
turns" shows why the house always wins in the end.

**Santa's battle** (`santawar.js`, for whoever has Santa's castle; also on the map table in the throne room): a real-time strategy game on a big snowy land, new every time.
You start at your castle and do not know where the fake Santa's is. Walk there, or send the robin, and the map fills in. Drag to look about, pinch or use the wheel to zoom, tap to walk.
Build on the gold rings, let your helpers fetch candy and wood (the big crystals and trees further away give three times as much), and train an army:
guards beat reindeer, reindeer beat throwers, throwers beat guards, robots smash buildings, tanks hit many at once, and sleighs fly over the woods. Barracks or Snow School, then Stable, Toy Factory (tanks with a star), and Sleigh Port.
Snow Towers and Candy Cannons go on the square guard posts. Three orders: guard home, follow me, attack. Three battles; with two players Mrs Claus comes too.
The rules are in `war.js` and the land in `warland.js`; they need no graphics, so the tests can let two computers play.

**The rocket builder** (`rocket.js`, open after your first win): choose who flies, a nose, a slim or a fat body, fins, one to five engines on each stage, up to three stages,
boosters and the paint. The way it flies is in `flight.js` and is close to the real thing: push against weight, the rocket equation, wind in front of or behind the weight, and
7.8 km a second sideways for an orbit. During a flight the 📊 button (or USE) brings up live numbers, fuel, a dial and three graphs (`dials.js`), in a headset too. After every
flight it says what happened and asks a question. The clouds, space and an orbit each give you new parts. The last place is the Moon.

**Ghost mode:** beat Master Santa once more after Krampus is beaten, and everybody comes back as a ghost. A button on the title page turns
ghost mode on and off, and it uses the same saved game. A faded ghost cannot be hit with a sword, but magic, special items, bells, cocoa and
the cat each do something else to it (`ghost.js`). The first four boss ghosts guard
the element suits (`elements.js`): fire that spreads, a blizzard that slows, a tornado that throws baddies in the air, and lightning that jumps. The ghost of
Master Santa has the Ghost Suit. To look around: `?floor=1&ghost`.

### More games

Winning the story opens extra games (`extras.js` has the list), on the title page under 🎁 More games. Each win opens the next step, however often you had won before:

| When | Games |
|---|---|
| 1st win | 🏠 Your house, ❄️ Snowball fight, 🥊 Brothers' ring: one of you is an elf and the other is any boss you have beaten, with pillows, 🌙 Christmas Eve: a quiet ride before bed, with no baddies and no hurry (and the Giant Pet spell, on floor 4 of the next go) |
| 2nd | 🛷 Sleigh chase, 🗼 Endless tower |
| 3rd | 🎭 The Mask, 💻 Hacker Elves |
| Krampus is beaten | 😈 Baddie Mode, 🏰 Krampus's Castle (tower defence), 🎅 The real Santa |

In Hacker Elves every computer has a small program with mistakes in it, and you have to mend all three to win (`hackcode.js`: steps, a loop, and if/else). Krampus's Castle starts with a catapult (`catapult.js`). Its snake does not stand still: it goes back and forth along the path and bites every elf it touches.

Each has its own file, and little films before and after it (`skits.js`). The films, and the three big ones of the story, change every time you see them, and your cat is in them. The title page comes up first; then `later.js` downloads the Workshop, films, games and voices in the background (or at once, if you open one).
To look at one without touching a saved game: `?game=castle&players=1&cat` (`house`, `duel`, `brothers`, `eve`, `sleigh`, `tower`, `mask`, `hack`, `baddie`, `catapult`, `castle`, `sack`). `&take=2` shows the films as they are the third time, also with `?ending`.

### Robot Wars

In the Workshop, 🤖 Robot Wars is a tab of its own (`robots.js`). A robot looks like any monster you make there, but everybody gets the same 15 points to share between health, strength and speed. It has up to three attacks and two gadgets (shield, rocket boost, dash, repair, teleport, magnet, freeze), and your blocks say when to use them. Robots have a few blocks of their own: "use my gadget", "get out of the way", "something is flying at me" and "my target is about to attack". There are five ready-made programs to start from.

Then choose who stands in the red corner and who in the blue one. Two robots fight by themselves, and after 75 seconds the healthier one wins. Or stand in the red corner yourself. 🧩 shows their code while they fight. Robots and their wins are saved with the Workshop game, in this browser and in a file. Your own bosses and robots also come to the boxing ring in Santa's castle.

### The camera and the monster book

The chest of the first boss you beat has a camera in it. Look through your elf's eyes, face a baddie, and press Z (Pip), J (Pom) or 📷. Up to three stars for a good picture. The monster book (`photos.js`, on the title page and the pause page) keeps the best one of everybody, with a silly fact; whoever is missing is a shadow, with a hint. In ghost mode there is a page of ghosts to collect as well, and the flash makes a faded ghost solid.
All the pictures together are about a megabyte. They are in "Save to a file". To try it: `?floor=1&camera`.

### Mission Control

🚀 Mission Control on the title page shows everything you did as charts: minutes and baddies for each day, how long every floor took and whether you are getting faster, tries for each boss (with your level, the difficulty and the time round), maps of where you got hurt, a week clock with the hours you play, costumes and weapons compared, Pip against Pom, and silly numbers. "Guess first!" asks before it tells. In "My charts" you choose the two sides of a chart yourself, or take the numbers to a spreadsheet.
The robot lab (also 📊 in Robot Wars) lets two robots, or two versions of the same robot, fight 20 times very fast, and says whether the winner is really better or could just be lucky.

`stats.js` writes things down, `control.js` is the page and `charts.js` draws. It only counts from the day you first have it. Everything stays on the device, and goes along in "Save to a file". It cannot grow past about half a megabyte: when a list is full, its oldest rows are added up, so tries, wins, minutes and best times stay right and only the separate dots of long ago go. Every device keeps its own part, so opening a file never counts anything twice.

### Nothing you earn is ever lost

`store.js` is the only file that touches the browser's storage, and `keep.js` is the only one that reads and writes a saved game. Three things are written down apart from each other: the saved game, every item each elf has ever had, and every milestone ("beat Krampus", "opened this chest") with what it was worth. Each time the game is loaded or saved they are compared, and whatever is missing is put back. Important values are written twice, and a spare copy of everything is kept in another part of the browser (IndexedDB). An old page that is still open can only add, never take away.

A new game, a cheat or going back to an older copy starts a new "run", which is exactly what was asked for. The old items wait: My progress, 🎒 Bring back. It also brings what the same elf has in the game for the other number of players.

To add a reward: a line in `REWARDS`, and `game.award('its name')` where it is won. To give anything else: `give(elf, 'outfit:owl')`. `tests/pippom-keep.test.mjs` plays thousands of random histories against these rules (no browser needed, a second), and checks that no other file breaks them; `tests/pippom-safe.test.mjs` does it in the real game. Never rename an item: that would take it away from somebody.

### The Golden Elf

For somebody who gets sad when the elf falls down: My progress, Cheats, 🌟 Golden elf. That elf glows, and nothing can hurt it, anywhere (`golden.js`). With two players you choose who. The Golden Star Suit does the same (see Santa's castle), but the cheat works with any costume. It is a setting, so a new game keeps it. Only the two games against each other, Snowball fight and Brothers' ring, are played without it. To look: `?floor=1&golden`.

### The Advent calendar

`advent.js`. In December (from 2027) the title page has a 🗓️ Advent calendar: one door a day, with a toy, a joke or a visitor behind it. A missed door waits. Every door hangs a bauble on a tree, which also stands in your house. The doors you have opened are saved with the rest of your progress. To see it before December: My progress, Cheats, 🗓️ Look at the Advent calendar, or `?advent=5`, as if it were the 5th. Nothing you open there is kept.

### Your own drawings

Workshop, 🖍️ Draw (`drawpage.js`, `drawn.js`): draw a monster on white paper with thick pens, take a photo, and the game cuts it out like a paper doll. Fight it straight away, make it a monster or a boss for your levels, or hang it on the wall of your house and of the castle. Your own ones come to the boxing ring too. The photo never leaves the device: only the small cut-out (about 15 kB, at most 12 of them) is kept, in this browser and in "Save to a file". A monster that you save to a file takes its drawing along.

### Santa's castle

Find everything, all 100%, and your house turns into Santa's castle (`santahome.js`). It has a throne room with Santa back on his throne, a costume hall, a treasure room, a cosy room, and a boxing ring where you can fight any baddie or boss: a fair fight, a stronger one, three at once, or its ghost. Nothing that happens in the ring changes the saved game, except the list of who you have beaten.

In the throne room is a washing tub (`tub.js`). Put two of your elemental suits in: three of the mixes make a new suit (fire and wind, snow and lightning, ghost and fire), and the others make something silly. The new suits are yours in the story too, and are extra: they are not in the %.
Finishing on Hard is enough for the 100% (it counts for Easy and Normal too). Whoever finishes on Extreme as well gets the Golden Star Suit, and nothing can hurt somebody who wears it.
To look at it without finding everything: `?game=house&hundred&players=1&cat`.

### Keeping your progress

💾 My progress (`safe.js`) shows how much you have found, in %. It saves everything from both games to one file and opens it again, on any device. The game saves at the start of a floor, when you get something important, and when the page closes. A copy is kept every day, and before a new game, a cheat or opening a file. 🔑 Cheats, on the same page, sets the saved game to anything you like: the password is `mincepie`.

The spec is `docs/PIP-AND-POM-SPEC.md`. Every number is in `pip-and-pom/js/config.js` and the maps are in
`floors.js`. It borrows three.js, the fonts and a few models from `game/`, so keep the folders side by side.
To look around without touching the save: `?floor=3`, `&players=1`, `&outfit=ginger`, `&mode=extreme`, `&friend`, `&again` (as if you have won before),
`&cat`, `&magic`, `&level=15`, and `&boss` (start in the boss's room). The secret floors are 6, 7 and 8, the glitch world is 9 to 13,
the Spanish world is 14 to 18, the Christmas dinner is 19 to 23, the dungeon is 24 to 30, the Number Kingdom is 31 to 35, and
`?floor=8&stage=krampus` is the last battle. To watch only the ending film: `?ending` or `?ending&players=1`,
`?ending=dark` for the film in the Tanglewood, and `?ending=krampus` for the last film of all.
The voices of Master Santa and Krampus were made with `tools/make-voice.py` (espeak-ng), and are in `pip-and-pom/sound/`.

### The Workshop

🛠️ on the title screen. Make your own elves, monsters, bosses and levels by choosing parts, then play them with one or two
players. It is separate from the story and never touches a saved game. Everything is saved on the device after every change.

A game can have many levels, and a level many rooms. 💾 Save asks for the name of the game, and "My games" lists them all, changes the
order of the levels, and starts new ones. "All levels" plays them one after another, and the elves keep what they won.
"Save to file" saves one design, or in "My games" the whole game; a level takes its monsters and its boss with it. 📂 opens a file,
here or on another device.

A game has up to 12 heroes. 👥 "Who plays?" (`team.js`) picks the two who play, their costumes, and who is in charge: a player or code.
Heroes can have spells and mana. Each hero can have a pet: choose the animal, its hat, its numbers and its magic, or give it code. Every baddie and boss from the main game can be put in a level too, just as it is.

Elves, monsters and bosses can run on code: the 🧩 Code page snaps blocks together by tapping (`brain.js` is the blocks and what
they do, `coder.js` is how they look, `help.js` is the words behind ❓, and
`script.js` writes the same program as JavaScript, only to read). 🧪 Advanced adds variables, sums, loops, modes and messages.
Big blocks such as "stay safe" do a whole job, and can be opened up or replaced by your own. A monster or boss shows what it does by itself in blocks,
as a place to start. You can make your own blocks and use them anywhere in the game. With two players and one elf on code, the
other player gets the whole screen and a robot friend 🤖. During a game nothing shows until you press 🧩 or B. Then you see the blocks of one of
them, with the running block lit up; tap a monster, or use the arrows, to pick another.

The choices are lists in `pip-and-pom/js/parts.js`: add a line there and it turns up in the Workshop. `makers.js` draws the
parts, `weapons.js` and `monsters.js` say how they behave, `custom.js` draws the rooms, and `workshop.js` is the screens.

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
- Bug workshop, "Which one did I hit?" (names that move, kinds and sprites, whose health is whose, the debugger): `/guide/who.html`
- Keys: WASD or arrows, Space (sword), E (item), F (open/use), Esc or P (pause), M (sound), V (👁: from above, or through the elf's eyes).
- From level 8, Q is the Jingle Boom. After winning you can play again with the same elf, and the monsters are tougher (`game/js/stronger.js`).
- No keyboard? The gamepad button at the top shows on-screen controls.
- In a VR headset (Meta Quest and others), open the page in the headset's browser and press 🥽. You stand in the elf's shoes. Left stick walks, right stick turns,
  right trigger or a real swing of your arm is the sword, A or a squeeze opens things, B is the item, X the Jingle Boom, Y pause. Press the right stick in to fit your height again.
  The button only shows when there is a headset, and the page must be `https` (GitHub Pages is). It is in `game/js/vr.js` and `game/js/headset.js`; `tests/vr.test.mjs` plays it in Meta's headset simulator.
- The game saves at the start of each floor, in that browser only.
- To look around: `/?floor=3` starts on floor 3; add `&room=boss`, `&item=snowball` or `&mode=easy` (or `hard`, `extreme`). This never touches the save.

## Give it to somebody

`share/Krampus-Christmas-Stronghold.html` is the whole game in one file. On a computer, double-click
it: no server or internet needed. The PDFs beside it are the four guides.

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
| `tools/make-debug-shots.mjs` | Photographs MakeCode's debugger, stopped at the bug in "Which one did I hit?" (needs internet) |
| `tools/make-sprites.mjs` | Redraws those PNGs from the game |
| `tests/` | `cd tests && npm install && npx playwright install chromium webkit && npm test` |

`cd tests && npm run lesson` builds every MakeCode program with the real compiler and plays them
in the real simulator (needs internet).

This is a family project, just for fun and for personal use: please do not copy it or pass it on. Any likeness to
people, characters or brands is coincidental. See [LICENSE](LICENSE).

Three.js (MIT) and the fonts Mountains of Christmas (Apache 2.0) and Fredoka (OFL) are included. Their
licences are in `game/lib/` and `game/fonts/`.
