// ---------------------------------------------------------------------------
// areas.js: the secret places, one line of facts each. The title page, the saved game, My progress, the cheat page and the
// monster book all look here, so a new secret place is: an entry here, its floors (floors.js), its numbers (config.js), its
// films (skits.js) and a file for the people who live there (later.js).
//
//   from, to      its floors: from the first one, up to (but without) the last one
//   best, won, found   what the three things are called in the saved game
//   done          the milestone for finishing it (REWARDS in keep.js says what that is worth)
//   part, song    the file it needs, and its music
//   gate          the letter on the map where you go in
//   films         at: before which floor (the first is 0), and the name of the film. end: the last one, and after: one more
//   late          it came after the castle did, so nobody needs it for the castle
// ---------------------------------------------------------------------------
import { DARK_ORDER, GLITCH_ORDER, SPAIN_ORDER, DINNER_ORDER, DUNGEON_ORDER, MATHS_ORDER } from './config.js';
import { FLOORS, MAIN, GLITCH, SPAIN, DINNER, DUNGEON, MATHS } from './floors.js';

export const AREAS = [
  { id: 'dark', from: MAIN, to: GLITCH, best: 'darkBest', won: 'darkWon', found: 'found', done: 'krampus', song: 'dark', costumes: DARK_ORDER, icons: ['🌀', '🌿', '🌙'], css: ['dark'], banner: (n, all) => `Dark floor ${n} of ${all}`,
    row: ['🌀', 'Secret floors', 'Something secret'], cheat: ['krampus', '😈 Krampus beaten'], where: ['In the Tanglewood', 'Somewhere secret'], films: {},
    look: '🌀 A dark door is hidden on one of the floors. Look for something that flickers purple.', waiting: '🌀 The Tanglewood is still waiting behind the dark door on floor 4...' },
  { id: 'glitch', part: 'glitch', from: GLITCH, to: SPAIN, best: 'glitchBest', won: 'glitchWon', found: 'glitchFound', done: 'glitch', song: 'glitch', gate: 'Z', costumes: GLITCH_ORDER, icons: ['🤖', '🧦', '🎅', '🕹️', '👾'], css: ['dark', 'glitchy'], banner: (n, all) => `Glitch floor ${n} of ${all}`,
    row: ['👾', 'Glitch floors', 'Something else'], cheat: ['glitch', '👾 Glitch world beaten'], where: ['In the glitch world', 'Somewhere secret'], films: { in: 'glitch-in', 1: 'glitch-socks', 3: 'glitch-fall', 4: 'glitch-over', end: 'glitch-end', after: 'glitch-glass' },
    clue: 'Bzzt! ...Is the floor broken?', sound: ['bzzt'], look: '📺 Bzzt... something is wrong with the floor on floor 2. It flickers.', waiting: '🤖 The robots are still down there, under floor 2...', suit: '👾 New costume: the Glitch Suit! Every 5th swing, a copy of you helps.' },
  { id: 'spain', part: 'spain', late: true, from: SPAIN, to: DINNER, best: 'spainBest', won: 'spainWon', found: 'spainFound', done: 'spain', song: 'spain', gate: 'F', costumes: SPAIN_ORDER, icons: ['⭐', '🪅', '🪵', '🐪', '🕛'], css: ['dark', 'ole'], banner: (n, all) => `Piso ${n} de ${all}|Floor ${n} of ${all}`,
    row: ['🇪🇸', 'Spanish floors', 'Something far away'], cheat: ['spain', '🇪🇸 Spanish world beaten'], where: ['In the Spanish world', 'Somewhere far away'], films: { in: 'es-in', 2: 'es-tio', 3: 'es-reyes', 4: 'es-uvas', end: 'es-end' },
    clue: '🎵 ...Is that a guitar?', sound: ['drum1', 'drum2'], look: '🎵 Somebody is playing the guitar on floor 3. Look for a flag on the wall.', waiting: '🇪🇸 The little donkey is waiting behind the flag on floor 3. ¡Hola!', suit: '💃 New costume: the Sombrero Suit! Every 4th swing you shake your maracas, and everybody has to dance.',
    win: ['¡Feliz <span>Año Nuevo!</span>', 'That means: Happy New Year! You ate the twelve grapes, you talked to three camels, and you did it all in Spanish. ¡Olé!'] },
  { id: 'dinner', part: 'dinner', late: true, from: DINNER, to: DUNGEON, best: 'dinnerBest', won: 'dinnerWon', found: 'dinnerFound', done: 'dinner', song: 'dinner', gate: 'E', costumes: DINNER_ORDER, icons: ['🥧', '🥔', '🐷', '🥬', '🍮'], css: ['dark', 'yum'], banner: (n, all) => `Course ${n} of ${all}`,
    row: ['🍽️', 'Christmas dinner', 'Something tasty'], cheat: ['dinner', '🍽️ Christmas dinner beaten'], where: ['At the Christmas dinner', 'Somewhere that smells good'], films: { in: 'din-in', 1: 'din-king', 2: 'din-pigs', 3: 'din-sprouts', 4: 'din-pudding', end: 'din-end' },
    clue: '👃 Sniff, sniff... is that GRAVY?', sound: ['pop', 'heal'], look: '👃 Something smells of gravy on floor 1. Look for a big silver dish.', waiting: '🥬 Russell Sprout is still waiting under the silver dish on floor 1. He is getting hungry.', suit: '🍮 New costume: the Christmas Pudding Suit! Every 4th swing you burst into blue flames.',
    win: ['What a <span>lovely dinner!</span>', 'The gravy is back in the jug, the pigs are asleep in their blankets, and everybody had some pudding. Even the sprouts got eaten. (By the cat. Nobody saw.)'] },
  { id: 'dungeon', part: 'dungeon', late: true, from: DUNGEON, to: MATHS, best: 'dungeonBest', won: 'dungeonWon', found: 'dungeonFound', done: 'dungeon', song: 'dungeons', gate: 'D', costumes: DUNGEON_ORDER, icons: ['👺', '🧰', '👁️', '📚', '🐙', '🐉', '🎲'], css: ['dark', 'dicey'], banner: (n, all) => `Chapter ${n} of ${all}`,
    row: ['🎲', 'Dungeon floors', 'Something very old'], cheat: ['dungeon', '🎲 Dungeon beaten'], where: ['In the dungeon', 'Somewhere under a die'], films: { in: 'dun-in', 1: 'dun-chests', 2: 'dun-eyes', 3: 'dun-lich', 4: 'dun-heads', 5: 'dun-dragon', 6: 'dun-table', end: 'dun-end' },
    clue: '🎲 Rattle, rattle... who is rolling dice?', sound: ['drum2', 'drum3', 'drum1'], look: '🎲 Somebody is rolling dice on floor 5. Look for a VERY big one.', waiting: '🎲 The Dungeon Master is still waiting for your turn, under the big die on floor 5.', suit: '🎲 New costume: the Dungeon Master\'s Cloak! Press USE to roll the die. A 20 is VERY good.',
    win: ['You rolled <span>a 20!</span>', 'The goblins are your friends, the chests only bite on Tuesdays, and Dungeon Master Santa wants to know: same time next week?'] },
  { id: 'maths', part: 'maths', late: true, from: MATHS, to: FLOORS.length, best: 'mathsBest', won: 'mathsWon', found: 'mathsFound', done: 'maths', song: 'numbers', gate: 'N', costumes: MATHS_ORDER, icons: ['✖️', '⚖️', '📐', '🎰', '♾️'], css: ['dark', 'sums'], banner: (n, all) => `Lesson ${n} of ${all}`,
    row: ['🔢', 'Number Kingdom', 'Something you can count on'], cheat: ['maths', '🔢 Number Kingdom beaten'], where: ['In the Number Kingdom', 'Somewhere behind a blackboard'], films: { in: 'num-in', 1: 'num-market', 2: 'num-hills', 3: 'num-casino', 4: 'num-castle', end: 'num-end' },
    clue: '✏️ Scratch, scratch... who is writing with chalk?', sound: ['tick', 'tick', 'tick'], look: '✏️ Somebody left a sum on a blackboard on floor 4. It is not finished.', waiting: '4️⃣ Fourbert is still waiting behind the blackboard on floor 4. He has counted to nine thousand.', suit: '♾️ New costume: the Infinity Suit! Every 3rd swing echoes: a half, a quarter, an eighth...',
    win: ['You beat <span>INFINITY!</span>', 'You found x AND y, you knocked down a tower with an angle, you caught a cheating die, and you did it all by THINKING. Fourbert is so proud that he feels like a 5.'] },
];
export const areaOf = i => AREAS.find(A => i >= A.from && i < A.to) || null, areaBy = id => AREAS.find(A => A.id === id), long = A => A.to - A.from;
export const FLAGS = AREAS.flatMap(A => [A.won, A.found]), BESTS = AREAS.map(A => A.best);
export const floorIcon = i => { const A = areaOf(i); return A ? A.icons[i - A.from] : String(i + 1); };
