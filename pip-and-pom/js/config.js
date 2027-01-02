// ---------------------------------------------------------------------------
// config.js: every number in the game. Change one, reload, and see what happens.
// Distances are in floor tiles, times are in seconds.
// ---------------------------------------------------------------------------
export const PLAYER = { health: 100, speed: 4.3, radius: 0.34, sword: 10, swordWait: 0.5, swordReach: 0.95, swordRadius: 0.95, safeTime: 1.1 };
export const REVIVE = { hold: 1.4, range: 1.8, health: 0.5, wakeAfter: 25, wakeHealth: 0.3 };  // after 25 s an elf wakes up alone

// Playing alone: nobody can help you up, so you get up by yourself this many times on each floor. Bosses are a bit weaker too.
export const SOLO = { getUps: 2, after: 3, bossHealth: 0.7 };

// How hard is it? Every number here multiplies the ones further down (1 = the same).
//   hp, damage, speed: the baddies   windup: how long the warnings last   boss: how quickly bosses act
//   extra: more baddies in each room   shots: more things thrown at once   storm: seconds between icicles
export const MODES = {
  easy: { name: 'Easy', icon: '🍪', text: 'Gentle baddies', hp: 0.75, damage: 0.6, speed: 0.9, windup: 1.3, rest: 1.25, boss: 0.9, extra: 0, shots: 0, clearHeal: 1.6, getUps: 4 },
  normal: { name: 'Normal', icon: '🎄', text: 'Just right', hp: 1, damage: 1, speed: 1, windup: 1, rest: 1, boss: 1, extra: 0, shots: 0, clearHeal: 1, getUps: SOLO.getUps },
  hard: { name: 'Hard', icon: '🔥', text: 'More baddies, and quicker', hp: 1.3, damage: 1.4, speed: 1.12, windup: 0.86, rest: 0.8, boss: 1.15, extra: 1, shots: 0, clearHeal: 0.7, getUps: 1 },
  extreme: { name: 'Extreme', icon: '⚡', text: 'A crowd of baddies, extra shots and falling icicles', hp: 1.6, damage: 1.8, speed: 1.22, windup: 0.74, rest: 0.6, boss: 1.3, extra: 2, shots: 1, clearHeal: 0, getUps: 0, storm: 5 },
};
export const MODE_ORDER = ['easy', 'normal', 'hard', 'extreme'];      // extreme opens after finishing the game on hard

export const HEROES = [
  { name: 'Pip', color: 0xff8a1f, css: '#ff9a3c' },
  { name: 'Pom', color: 0x2f8bff, css: '#5ab0ff' },
];

// All the XP you need for each level-up. Up to level 9 each one takes 150 more. After that every level takes longer than
// the one before (162 for level 11, about 380 for level 20, 1040 for level 30), so playing again never gets faster and faster.
export const xpFor = level => 100 + 150 * (level - 1) + 12 * Math.max(0, level - 9) ** 2 + 25 * Math.max(0, level - 20) ** 2;

// The usual level on each floor, the first time you play. Play again with a higher level, and the baddies are stronger too:
// see growth() in game/js/stronger.js. On a floor you have never finished you may be a few levels ahead before that starts.
export const USUAL = [1, 2, 4, 6, 9, 11, 14, 17, 19, 21, 23, 25, 27, 9, 10, 11, 12, 14, 10, 11, 12, 13, 15, 12, 13, 14, 15, 16, 17, 19], SPARE = 5;

export const ITEMS = {
  snowball: { name: 'Magic Snowball', text: 'Throw it at them!', icon: '❄️', wait: 3, damage: 22 },
  heart: { name: 'Christmas Heart', text: 'Feel better', icon: '💖', wait: 10, heal: 30 },
  shield: { name: 'Star Shield', text: 'Nothing can hurt you', icon: '🌟', wait: 12, time: 4 },
  bomb: { name: 'Peppermint Bomb', text: 'Throw, then BOOM', icon: '🍬', wait: 6, damage: 30, radius: 2 },
  boomerang: { name: 'Candy Boomerang', text: 'It flies out and comes back!', icon: '🪃', wait: 2.6, damage: 13, reach: 5.5, speed: 10 },
  treesword: { name: 'Christmas Tree Sword', text: 'A giant sword for a little while', icon: '🎄', wait: 15, time: 6, damage: 2, reach: 1.45, radius: 1.45 },
};

// The snowman who comes to help. You learn it from a level-up card (from level 3), or from The Snowman's chest.
export const FRIEND = { fromLevel: 3, time: 10, wait: 22, throwEvery: 1.1, damage: 8, better: 4, range: 8, speed: 3.6, most: 3 };

// A pet helps a little, but only for fun: a small hit now and then, never more than a part (most) of yours.
export const PET = { damage: 2, level: 0.35, most: 0.3, wait: 2.6 };
// Magic. You start to find it when you play again: see AGAIN_GIFTS. damage = times your own strength.
export const MANA = { back: 4.5, level: 5 };                                    // mana that comes back every second, and how much more you can hold for each level
export const SPELLS = {
  missile: { name: 'Magic Missile', text: 'It finds the nearest baddie', icon: '✨', mana: 12, damage: 1.5, reach: 8, color: 0xb48cff },
  ice: { name: 'Ice Ring', text: 'Freezes everybody round you', icon: '❄️', mana: 32, damage: 0.4, reach: 3.2, time: 3, color: 0x9fe8ff },
  sleep: { name: 'Sleepy Song', text: 'They sleep until you hit them', icon: '😴', mana: 35, reach: 4.5, time: 6, color: 0x8a7bff },
  fire: { name: 'Fireball', text: 'Flies, then BOOM', icon: '🔥', mana: 30, damage: 2.2, reach: 1.9, color: 0xff7a2c },
  bolt: { name: 'Chain Lightning', text: 'Jumps to five baddies', icon: '⚡', mana: 45, damage: 2, reach: 6, most: 5, color: 0xffe14a },
  time: { name: 'Time Stop', text: 'Every baddie stands still, even a boss', icon: '⏳', mana: 80, time: 5, color: 0xfff1a8 },
  giant: { name: 'Giant Pet', text: 'Your pet gets ENORMOUS!', icon: '🐾', mana: 60, damage: 1.1, reach: 1.7, time: 10, every: 0.9, color: 0xff8a1f },     // on floor 4 when you play again, if you have a pet
};
export const ARMS = ['wand', 'boomerang', 'staff', 'gravy'], LATE_ARMS = ['gravy'];      // the weapons you can find, and the ones from places that came after the castle
// In the chests of floors 1, 3 and 5, a bit more each time you play again.
export const AGAIN_GIFTS = ['weapon:wand', 'spell:missile', 'spell:ice', 'weapon:boomerang', 'spell:sleep', 'spell:fire', 'weapon:staff', 'spell:bolt', 'spell:time'];

export const UPGRADES = {
  heart: { name: 'Bigger Heart', text: 'More health', icon: '❤️', use: s => { s.maxHealth += 20; s.health += 20; } },
  sword: { name: 'Sharper Candy Cane', text: 'Hit harder', icon: '🍭', use: s => { s.sword += 3; } },
  magic: { name: 'Magical Power', text: 'Stronger special items', icon: '✨', use: s => { s.power *= 1.2; } },
  quick: { name: 'Quick Recovery', text: 'Special items come back sooner', icon: '⏱️', use: s => { s.wait *= 0.85; } },
  tough: { name: 'Tough Elf', text: 'Get hurt less', icon: '🛡️', use: s => { s.tough += 1; } },
  mana: { name: 'Deeper Magic', text: 'More mana for your spells', icon: '🔮', use: s => { s.mana += 25; } },
  friend: { name: 'Snowman Friend', text: 'He throws snowballs for you!', icon: '⛄', use: s => { s.friend = Math.min(FRIEND.most, (s.friend || 0) + 1); } },
};

export const OUTFITS = {
  plain: { name: 'Adventurer', text: 'Your first outfit', icon: '🧝' },
  explorer: { name: 'Snow Explorer', text: 'Snow hurts half as much. Less slipping!', icon: '🧣' },
  master: { name: 'Master Elf', text: 'Your sword hits harder', icon: '🎩', sword: 1.2 },
  reindeer: { name: 'Reindeer Rider', text: 'Press USE to dash and bump!', icon: '🦌', dashTime: 0.28, dashSpeed: 14, wait: 3 },
  snowman: { name: 'Snowman Suit', text: 'Freezes baddies who hurt you', icon: '⛄', range: 3.2, time: 2.5, wait: 7 },
  ginger: { name: 'Gingerbread Armour', text: 'More health, less ouch', icon: '🍪', health: 20, tough: 1 },
  guardian: { name: 'Christmas Guardian', text: 'A gold shield stops one hit', icon: '👑', wait: 10 },
  // Only in the golden chests when you play again
  toy: { name: 'Toy Soldier', text: 'Your sword reaches further', icon: '💂', reach: 1.25 },
  pirate: { name: 'Candy Pirate', text: 'More stars from everybody', icon: '🏴‍☠️', xp: 1.25 },
  clock: { name: 'Clockwork Elf', text: 'Your special item is ready sooner', icon: '⚙️', itemWait: 0.7 },
  frost: { name: 'Frost Royal', text: 'Every fourth hit freezes', icon: '❄️', every: 4, time: 1.4 },
  dragon: { name: 'Candy Dragon', text: 'Every third swing is fire!', icon: '🐲', every: 3, damage: 1.6 },
  unicorn: { name: 'Rainbow Unicorn', text: 'Hearts help you much more', icon: '🦄', heal: 1.6 },
  // Only on the dark floors
  lantern: { name: 'Lantern Keeper', text: 'A big light in the dark', icon: '🏮', light: 13 },
  mushroom: { name: 'Mushroom Hat', text: 'You slowly get better by yourself', icon: '🍄', every: 3 },
  bramble: { name: 'Bramble Knight', text: 'Ouch! Your thorns prick whoever hurts you', icon: '🌵', damage: 10, range: 1.6 },
  moth: { name: 'Moon Moth', text: 'You are faster', icon: '🦋', speed: 1.15 },
  owl: { name: 'Night Owl', text: 'Nobody can make you dizzy', icon: '🦉' },
  krampus: { name: 'Krampus Suit', text: 'Everything hits harder! Your chain spins on every 4th swing', icon: '😈', sword: 1.5, power: 1.5, every: 4, range: 2.4, damage: 0.8 },
  // Only in the glitch world
  robot: { name: 'Robot Suit', text: 'Items and magic hit harder, and items are ready much sooner. Beep!', icon: '🤖', itemWait: 0.6, power: 1.3 },
  sock: { name: 'Sock Champion', text: 'So cosy! Hearts help much more, and you never slip', icon: '🧦', heal: 1.8, speed: 1.05 },
  jet: { name: 'Rocket Boots', text: 'Whoosh! Nobody is as fast as you', icon: '🚀', speed: 1.25 },
  arcade: { name: 'High Score', text: 'You hit harder, and get more stars', icon: '🕹️', sword: 1.3, xp: 1.3 },
  glitch: { name: 'Glitch Suit', text: 'Hits hard! Every 5th swing, a copy of you jumps out and fights too', icon: '👾', sword: 1.45, every: 5, time: 4, hit: 0.7 },
  // Only in ghost mode: the ghosts of the first four bosses have the four elements (elements.js), and the last one has a sheet
  flame: { name: 'Flame Suit', text: 'You are on fire! So is everybody you hit, and it spreads', icon: '🔥', sword: 1.1 },
  blizzard: { name: 'Blizzard Suit', text: 'Baddies near you are slow. Every third hit freezes', icon: '🌨️', sword: 1.15 },
  tornado: { name: 'Tornado Suit', text: 'Your hits throw baddies up in the air, and shots are blown back', icon: '🌪️', speed: 1.15 },
  storm: { name: 'Lightning Suit', text: 'Every hit jumps on to two more baddies. Zap!', icon: '⚡', sword: 1.15, speed: 1.08 },
  ghost: { name: 'Ghost Suit', text: 'Boo! Normal baddies cannot touch you: everything goes right through. But ghosts can!', icon: '👻' },
  // Only in the Spanish world, behind the flag
  king: { name: 'Three Kings Cloak', text: 'Hearts help you more, and you get more stars', icon: '🤴', heal: 1.6, xp: 1.25 },
  sombrero: { name: 'Sombrero Suit', text: 'Every 4th swing you shake your maracas, and everybody has to dance!', icon: '💃', sword: 1.35, every: 4, range: 3.4, time: 2 },
  // Only at the Christmas dinner
  chef: { name: 'Head Chef', text: 'Hearts help you more, and your special item is ready sooner', icon: '👨‍🍳', sword: 1.1, heal: 1.5, itemWait: 0.7 },
  stinky: { name: 'Stinky Sprout Suit', text: 'Pooh! Everything you do poisons them: your weapon, your items and your magic', icon: '🥬', sword: 1.15 },
  blanket: { name: 'Pig in a Blanket', text: 'So snug! Much more health, and much less ouch', icon: '🐷', health: 35, tough: 2 },
  pudding: { name: 'Christmas Pudding Suit', text: 'Hits hard! Every 4th swing you burst into blue flames', icon: '🍮', sword: 1.4, every: 4, range: 2.6, damage: 0.9 },
  // Only in the dungeon. These are your class: each one can do something nobody else can, with USE (classes.js)
  fighter: { name: 'Fighter', text: 'Strong and tough. Press USE to spin your sword round and round!', icon: '⚔️', sword: 1.35, tough: 2, use: 'whirl', wait: 5, range: 2.4, damage: 0.8 },
  wizard: { name: 'Wizard', text: 'Strong magic. Press USE for three magic missiles, for free!', icon: '🧙', power: 1.4, use: 'missiles', wait: 4, damage: 1.1 },
  cleric: { name: 'Cleric', text: 'Hearts help you more. Press USE for a healing circle, for your friend too!', icon: '✨', sword: 1.1, heal: 1.4, use: 'bless', wait: 12, range: 3.4, amount: 30 },
  rogue: { name: 'Rogue', text: 'Fast! Press USE to vanish. Your next hit is a sneaky one: three times as hard!', icon: '🗡️', speed: 1.15, use: 'vanish', wait: 8, time: 3, damage: 3 },
  master20: { name: "Dungeon Master's Cloak", text: 'Press USE to roll the big die. Something happens. A 20 is VERY good!', icon: '🎲', sword: 1.4, power: 1.2, use: 'roll', wait: 7 },
  // Only in the Number Kingdom, behind the blackboard
  double: { name: 'Times Two Suit', text: 'Every 3rd swing counts TWICE. That is multiplying!', icon: '✖️', sword: 1.15, every: 3, times: 2 },
  roller: { name: 'High Roller', text: 'Each swing rolls a die. A 6 hits three times as hard, and a 1 only half. Is that a good deal?', icon: '🎰', sword: 1.15, low: 0.5, high: 3 },
  infinity: { name: 'Infinity Suit', text: 'Every 3rd swing echoes: a half more, then a quarter, then an eighth... It never quite stops', icon: '♾️', sword: 1.4, every: 3, range: 2.3, echoes: 5 },
  // Mixed out of two other suits, in the washing tub in Santa's castle (tub.js). They are extra: they are not in the % of what you found
  firenado: { name: 'Fire Tornado', text: 'Baddies fly up AND catch fire. Every 5th hit sends out a whirl of flames', icon: '🌋', mix: ['flame', 'tornado'], sword: 1.25, speed: 1.12, every: 5 },
  snowstorm: { name: 'Snowstorm', text: 'Lightning jumps from baddie to baddie, and freezes them', icon: '🌩️', mix: ['blizzard', 'storm'], sword: 1.25, speed: 1.08 },
  blueflame: { name: 'Spooky Blue Flame', text: 'Cold blue fire that jumps a long way. Every second ouch goes right through you', icon: '💙', mix: ['ghost', 'flame'], sword: 1.2 },
  // For finding everything (100%) and finishing on Extreme as well. It is a prize on top, so it is not in the % either
  gold: { name: 'Golden Star Suit', text: 'You shine! Nothing in the whole world can hurt you', icon: '🌟', sword: 1.3, bonus: true },
  santa: { name: 'Santa Suit', text: 'You get more stars', icon: '🎅', xp: 1.25 },          // from the real Santa: see sack.js
};
export const OUTFIT_ORDER = ['explorer', 'master', 'reindeer', 'snowman', 'ginger', 'guardian'];
export const AGAIN_ORDER = ['toy', 'pirate', 'clock', 'frost', 'dragon', 'unicorn'];           // in the same chests as the ones above, after you have won
export const DARK_ORDER = ['lantern', 'mushroom', 'bramble', 'moth', 'owl', 'krampus'];
export const GLITCH_ORDER = ['robot', 'sock', 'jet', 'arcade', 'glitch'];
export const GHOST_ORDER = ['flame', 'blizzard', 'tornado', 'storm', 'ghost']; // from the ghosts of the bosses, in ghost mode
export const SPAIN_ORDER = ['king', 'sombrero'];                                                 // only in the Spanish world
export const DINNER_ORDER = ['chef', 'blanket', 'stinky', 'pudding'], DUNGEON_ORDER = ['fighter', 'wizard', 'cleric', 'rogue', 'master20'], CLASSES = DUNGEON_ORDER.slice(0, 4), MATHS_ORDER = ['double', 'roller', 'infinity'];      // at the Christmas dinner, in the dungeon, and in the Number Kingdom
export const MIX_ORDER = Object.keys(OUTFITS).filter(id => OUTFITS[id].mix), COSTUMES = Object.keys(OUTFITS).filter(id => id !== 'plain' && !OUTFITS[id].mix && !OUTFITS[id].bonus);      // COSTUMES = all the ones you can find
export const BONUS_ORDER = Object.keys(OUTFITS).filter(id => OUTFITS[id].bonus);
export const GAME_ORDER = ['santa'];                                                           // won in the extra games

// brain: swing = walk up and hit, lob = throw something that lands on a marked spot,
//        shoot = throw in a straight line, spin = hit everything close by, pounce = jump onto a marked spot.
// circles = walks round you instead of standing still. dizzy = your left and right swap over for a moment.
export const MINIONS = {
  santaSwing: { family: 'santa', brain: 'swing', hp: 25, damage: 5, speed: 1.8, windup: 0.8, rest: 1.2, xp: 10 },
  santaThrow: { family: 'santa', brain: 'lob', hp: 25, damage: 5, speed: 1.5, windup: 0.5, rest: 2.2, xp: 12, what: 'present', blast: 1.2 },
  elfSword: { family: 'elf', brain: 'swing', hp: 30, damage: 6, speed: 2.7, windup: 0.65, rest: 1.1, xp: 12 },
  elfBow: { family: 'elf', brain: 'shoot', hp: 30, damage: 6, speed: 1.9, windup: 0.8, rest: 1.9, xp: 13, what: 'arrow', shotSpeed: 7 },
  elfBauble: { family: 'elf', brain: 'shoot', hp: 30, damage: 6, speed: 1.9, windup: 0.8, rest: 2.3, xp: 13, what: 'bauble', shotSpeed: 5, bounces: 2 },
  splitSanta: { family: 'santa', brain: 'swing', hp: 40, damage: 7, speed: 1.7, windup: 0.8, rest: 1.2, xp: 12, size: 1.25, splits: 'miniSanta' },
  miniSanta: { family: 'santa', brain: 'swing', hp: 12, damage: 3, speed: 2.6, windup: 0.6, rest: 1.1, xp: 5, size: 0.68 },
  snowThrow: { family: 'snowman', brain: 'shoot', hp: 40, damage: 8, speed: 1.6, windup: 0.8, rest: 1.9, xp: 16, what: 'snowball', shotSpeed: 6, snow: true },
  snowIce: { family: 'snowman', brain: 'lob', hp: 40, damage: 8, speed: 1.6, windup: 0.6, rest: 2.6, xp: 16, what: 'snowball', blast: 1.3, ice: 5, snow: true },
  snowShield: { family: 'snowman', brain: 'shoot', hp: 40, damage: 8, speed: 1.7, windup: 0.9, rest: 2.1, xp: 18, what: 'snowball', shotSpeed: 6, blocks: 0.45, snow: true },
  treeBauble: { family: 'tree', brain: 'lob', hp: 50, damage: 10, speed: 1.3, windup: 0.6, rest: 2.3, xp: 18, what: 'bauble', blast: 1.35 },
  treeStar: { family: 'tree', brain: 'shoot', hp: 50, damage: 10, speed: 1.3, windup: 0.9, rest: 2.3, xp: 18, what: 'star', shotSpeed: 5.5, fan: 3 },
  treeSpin: { family: 'tree', brain: 'spin', hp: 50, damage: 10, speed: 1.7, windup: 0.9, rest: 1.6, xp: 18, blast: 1.9 },
  // on every floor: a present that is not a present, and a card that is very cross
  giftHop: { family: 'gift', brain: 'pounce', hp: 28, damage: 6, speed: 1.6, windup: 0.85, rest: 1.5, xp: 13, blast: 1.05, leap: 3.4 },
  crossCard: { family: 'card', brain: 'shoot', hp: 22, damage: 5, speed: 2.1, windup: 0.75, rest: 1.7, xp: 13, what: 'envelope', shotSpeed: 5.5, fan: 2, circles: true },
  // the Tanglewood
  thornpup: { family: 'thorn', brain: 'pounce', hp: 34, damage: 8, speed: 3, windup: 0.7, rest: 1.1, xp: 16, blast: 0.95, leap: 3.2 },
  thornhound: { family: 'thorn', brain: 'pounce', hp: 62, damage: 11, speed: 2.7, windup: 0.75, rest: 1.2, xp: 24, blast: 1.25, leap: 4.2, size: 1.35, splits: 'thornpup' },
  sporecap: { family: 'puff', brain: 'lob', hp: 46, damage: 9, speed: 1.1, windup: 0.7, rest: 2.2, xp: 20, what: 'spore', blast: 1.4 },
  dreamling: { family: 'dream', brain: 'shoot', hp: 48, damage: 8, speed: 2, windup: 0.9, rest: 1.9, xp: 24, what: 'moonbeam', shotSpeed: 5, circles: true, dizzy: true },
  // the glitch world. roll = rushes along a marked line. lag = stands still, and is suddenly closer. Their looks are in glitch.js.
  robotElf: { family: 'robot', brain: 'swing', hp: 95, damage: 14, speed: 2.5, windup: 0.7, rest: 1.1, xp: 26, radius: 0.4, colors: [0xb9c4d6, 0x39f3ff] },
  sockBot: { family: 'robot', brain: 'lob', hp: 85, damage: 12, speed: 1.6, windup: 0.6, rest: 2.1, xp: 26, radius: 0.4, what: 'sock', blast: 1.3, colors: [0xe06a2a, 0xffffff] },
  loader: { family: 'wheel', brain: 'roll', hp: 80, damage: 14, speed: 2, windup: 0.85, rest: 1.4, xp: 26, radius: 0.45, leap: 6, colors: [0x39f3ff, 0x2f9fd0] },
  bug: { family: 'bug', brain: 'pounce', hp: 100, damage: 15, speed: 2.8, windup: 0.7, rest: 1.1, xp: 28, radius: 0.45, blast: 1.15, leap: 3.8, splits: 'miniBug', colors: [0x7a2fd0, 0x39f3ff] },
  miniBug: { family: 'bug', brain: 'pounce', hp: 34, damage: 9, speed: 3.2, windup: 0.6, rest: 1, xp: 9, radius: 0.3, size: 0.6, blast: 0.85, leap: 3, colors: [0x7a2fd0, 0xff3fd0] },
  popup: { family: 'popup', brain: 'shoot', hp: 95, damage: 12, speed: 1.9, windup: 0.8, rest: 1.9, xp: 28, radius: 0.5, what: 'errorbox', shotSpeed: 5.5, blocks: 0.4, colors: [0xdfe4f2, 0x2f6bff] },
  lagGhost: { family: 'lag', brain: 'swing', hp: 95, damage: 16, speed: 2.4, windup: 0.75, rest: 1.1, xp: 30, radius: 0.42, lag: 0.8, floats: true, colors: [0x8a7bff, 0x39f3ff, 0xff3fd0] },
  cursor: { family: 'cursor', brain: 'pounce', hp: 90, damage: 16, speed: 2.6, windup: 0.8, rest: 1.3, xp: 30, radius: 0.4, blast: 1.1, leap: 5.5, floats: true, colors: [0xffffff, 0x171230] },
  invader: { family: 'invader', brain: 'shoot', hp: 85, damage: 12, speed: 2.4, windup: 0.75, rest: 1.6, xp: 30, radius: 0.45, what: 'pixel', shotSpeed: 6, fan: 2, circles: true, floats: true, colors: [0x4dffb0, 0xffffff] },
  // the Spanish world. Their looks are in spain.js.
  churro: { family: 'churro', brain: 'roll', hp: 48, damage: 9, speed: 2, windup: 0.9, rest: 1.5, xp: 18, radius: 0.42, leap: 5.5, colors: [0xd9964a, 0xffffff] },
  turroncito: { family: 'turron', brain: 'lob', hp: 50, damage: 8, speed: 1.5, windup: 0.6, rest: 2.3, xp: 18, radius: 0.42, what: 'almendra', blast: 1.2, colors: [0xfff1dc, 0xa8632f] },
  castanuela: { family: 'clack', brain: 'pounce', hp: 46, damage: 8, speed: 2.4, windup: 0.8, rest: 1.3, xp: 19, radius: 0.4, blast: 1.05, leap: 3.4, colors: [0xb3202f, 0xffc93c] },
  pinata: { family: 'pinata', brain: 'pounce', hp: 58, damage: 9, speed: 2.3, windup: 0.8, rest: 1.4, xp: 20, radius: 0.45, blast: 1.1, leap: 3.6, splits: 'caramelo', colors: [0xff5fa8, 0xffc93c, 0x39c8e8] },
  caramelo: { family: 'sweet', brain: 'swing', hp: 16, damage: 5, speed: 2.8, windup: 0.6, rest: 1.1, xp: 7, radius: 0.3, size: 0.8, colors: [0xff5fa8, 0xffc93c] },
  abanico: { family: 'fan', brain: 'spin', hp: 56, damage: 9, speed: 2, windup: 0.9, rest: 1.5, xp: 20, radius: 0.42, blast: 1.8, colors: [0xe2273b, 0xffc93c] },
  tioncito: { family: 'log', brain: 'lob', hp: 60, damage: 9, speed: 1.6, windup: 0.8, rest: 2.3, xp: 21, radius: 0.45, what: 'present', blast: 1.25, colors: [0x8a5a34, 0xe2273b] },
  cactus: { family: 'cactus', brain: 'shoot', hp: 58, damage: 9, speed: 1.3, windup: 0.85, rest: 2, xp: 21, radius: 0.4, what: 'espina', shotSpeed: 5.5, fan: 3, colors: [0x2f9d5a, 0xffffff] },
  camellito: { family: 'camel', brain: 'shoot', hp: 66, damage: 10, speed: 2.2, windup: 0.8, rest: 1.8, xp: 23, radius: 0.48, what: 'baba', shotSpeed: 5.5, circles: true, colors: [0xd9b07a, 0xe2273b] },
  racimo: { family: 'grape', brain: 'swing', hp: 72, damage: 10, speed: 1.9, windup: 0.8, rest: 1.2, xp: 23, radius: 0.45, splits: 'uvita', colors: [0x7a2f8a, 0x23a558] },
  uvita: { family: 'grape', brain: 'swing', hp: 20, damage: 6, speed: 2.7, windup: 0.6, rest: 1.1, xp: 8, radius: 0.3, size: 0.8, colors: [0x7a2f8a, 0x23a558] },
  campanita: { family: 'bell', brain: 'spin', hp: 64, damage: 10, speed: 2.3, windup: 0.85, rest: 1.5, xp: 23, radius: 0.42, blast: 1.75, floats: true, colors: [0xffc93c, 0xffffff] },
  // the Christmas dinner. Their looks are in dinner.js.
  yorkie: { family: 'yorkie', brain: 'pounce', hp: 46, damage: 8, speed: 2.3, windup: 0.8, rest: 1.3, xp: 18, radius: 0.42, blast: 1.05, leap: 3.4, colors: [0xd9964a, 0x6b3a1e] },
  gravyBlob: { family: 'gravy', brain: 'lob', hp: 48, damage: 8, speed: 1.5, windup: 0.6, rest: 2.3, xp: 18, radius: 0.42, what: 'gravy', blast: 1.25, colors: [0x6b3a1e, 0x9a5a30] },
  spud: { family: 'spud', brain: 'roll', hp: 52, damage: 9, speed: 2, windup: 0.9, rest: 1.5, xp: 19, radius: 0.42, leap: 5.5, colors: [0xe0a83c, 0xfff1c4] },
  carrot: { family: 'carrot', brain: 'shoot', hp: 48, damage: 8, speed: 2, windup: 0.8, rest: 1.9, xp: 19, radius: 0.38, what: 'carrotShot', shotSpeed: 6, colors: [0xff8a1f, 0x3fae5a] },
  piglet: { family: 'piglet', brain: 'swing', hp: 56, damage: 9, speed: 2.5, windup: 0.7, rest: 1.1, xp: 20, radius: 0.4, colors: [0xffb0b8, 0xb3402f] },
  cracker: { family: 'cracker', brain: 'spin', hp: 54, damage: 9, speed: 2.1, windup: 0.9, rest: 1.6, xp: 20, radius: 0.42, blast: 1.85, colors: [0xe2273b, 0xffc93c] },
  sprout: { family: 'sprout', brain: 'swing', hp: 60, damage: 9, speed: 2, windup: 0.8, rest: 1.2, xp: 20, radius: 0.42, splits: 'sproutlet', colors: [0x5fae35, 0xb8e07a] },
  sproutlet: { family: 'sprout', brain: 'swing', hp: 18, damage: 5, speed: 2.8, windup: 0.6, rest: 1.1, xp: 7, radius: 0.28, size: 0.62, colors: [0x5fae35, 0xb8e07a] },
  parsnip: { family: 'parsnip', brain: 'shoot', hp: 58, damage: 9, speed: 1.6, windup: 0.85, rest: 2.1, xp: 21, radius: 0.4, what: 'pea', shotSpeed: 5.5, fan: 3, colors: [0xf3e0b0, 0x5fae35] },
  custard: { family: 'custard', brain: 'lob', hp: 66, damage: 10, speed: 1.6, windup: 0.6, rest: 2.2, xp: 22, radius: 0.42, what: 'custardBlob', blast: 1.3, colors: [0xffe06a, 0xffffff] },
  mincepie: { family: 'pie', brain: 'pounce', hp: 68, damage: 10, speed: 2.3, windup: 0.75, rest: 1.3, xp: 22, radius: 0.42, blast: 1.1, leap: 3.6, colors: [0xe0b070, 0x5a2436] },
  // the dungeon. Their looks are in dungeon.js.
  goblin: { family: 'goblin', brain: 'swing', hp: 58, damage: 9, speed: 2.6, windup: 0.65, rest: 1.1, xp: 20, radius: 0.38, colors: [0x6fbf3f, 0x8a5a34] },
  goblinSling: { family: 'goblin', brain: 'shoot', hp: 54, damage: 9, speed: 2.1, windup: 0.8, rest: 1.9, xp: 20, radius: 0.38, what: 'pebble', shotSpeed: 6, colors: [0x6fbf3f, 0x7a2f8a] },
  mimic: { family: 'mimic', brain: 'pounce', hp: 70, damage: 11, speed: 2.4, windup: 0.75, rest: 1.3, xp: 23, radius: 0.45, blast: 1.15, leap: 3.8, colors: [0x9a6236, 0xffc93c] },
  jelly: { family: 'jelly', brain: 'swing', hp: 74, damage: 10, speed: 1.5, windup: 0.85, rest: 1.3, xp: 23, radius: 0.48, splits: 'jellyBit', colors: [0x7ee07a, 0xd8ffd0] },
  jellyBit: { family: 'jelly', brain: 'pounce', hp: 20, damage: 6, speed: 2.4, windup: 0.65, rest: 1.1, xp: 8, radius: 0.28, size: 0.55, blast: 0.8, leap: 2.8, colors: [0x7ee07a, 0xd8ffd0] },
  eyebat: { family: 'eyebat', brain: 'shoot', hp: 64, damage: 10, speed: 2.4, windup: 0.8, rest: 1.8, xp: 24, radius: 0.38, what: 'glare', shotSpeed: 5.5, circles: true, floats: true, dizzy: true, colors: [0x8a4fd1, 0xffffff] },
  skeleton: { family: 'bones', brain: 'swing', hp: 72, damage: 11, speed: 2.1, windup: 0.75, rest: 1.2, xp: 24, radius: 0.4, blocks: 0.35, colors: [0xf3ecd8, 0x8a8fa8] },
  hoodie: { family: 'hoodie', brain: 'lob', hp: 76, damage: 11, speed: 1.6, windup: 0.7, rest: 2.2, xp: 26, radius: 0.4, what: 'gloom', blast: 1.35, colors: [0x5a2f8a, 0xff5fa8] },
  cavebat: { family: 'cavebat', brain: 'pounce', hp: 70, damage: 11, speed: 3, windup: 0.7, rest: 1.1, xp: 26, radius: 0.36, blast: 1, leap: 4, floats: true, colors: [0x4a3a6a, 0xff7a9a] },
  lich: { family: 'lich', brain: 'shoot', hp: 96, damage: 13, speed: 1.5, windup: 0.95, rest: 2, xp: 34, radius: 0.4, what: 'gloom', shotSpeed: 5, fan: 3, circles: true, floats: true, colors: [0xd8cfae, 0x6af0e0] },
  owlbear: { family: 'owlbear', brain: 'swing', hp: 98, damage: 13, speed: 2.3, windup: 0.8, rest: 1.2, xp: 29, radius: 0.5, colors: [0x7a5233, 0xd8b88a] },
  redDragon: { family: 'dragon', brain: 'shoot', hp: 100, damage: 14, speed: 1.9, windup: 0.95, rest: 1.9, xp: 34, radius: 0.5, what: 'ember', shotSpeed: 6, fan: 3, colors: [0xc22a22, 0xffb040] },
  soulgem: { family: 'gem', brain: 'swing', hp: 55, damage: 0, speed: 0, windup: 1, rest: 1, xp: 0, radius: 0.4, colors: [0x6af0e0, 0xffffff] },
  diceling: { family: 'dice', brain: 'roll', hp: 84, damage: 12, speed: 2.3, windup: 0.85, rest: 1.4, xp: 28, radius: 0.42, leap: 6, colors: [0xe2273b, 0xffffff] },
  figurine: { family: 'figurine', brain: 'swing', hp: 90, damage: 13, speed: 2.2, windup: 0.75, rest: 1.1, xp: 28, radius: 0.42, blocks: 0.3, colors: [0xb9c4d6, 0xffc93c] },
  // the Number Kingdom. Their looks are in numbers.js.
  plus: { family: 'sign', brain: 'pounce', hp: 54, damage: 9, speed: 2.4, windup: 0.8, rest: 1.3, xp: 20, radius: 0.42, blast: 1.05, leap: 3.5, colors: [0xe2273b, 0xffffff] },
  minus: { family: 'minus', brain: 'shoot', hp: 52, damage: 9, speed: 2.1, windup: 0.8, rest: 1.9, xp: 20, radius: 0.42, what: 'minusShot', shotSpeed: 6, floats: true, colors: [0x2f8bff, 0xffffff] },
  multiply: { family: 'sign', brain: 'swing', hp: 66, damage: 10, speed: 2.1, windup: 0.8, rest: 1.2, xp: 21, radius: 0.42, splits: 'timeslet', colors: [0x9a5fe0, 0xffffff] },
  timeslet: { family: 'sign', brain: 'swing', hp: 20, damage: 6, speed: 2.8, windup: 0.6, rest: 1.1, xp: 8, radius: 0.28, size: 0.62, colors: [0x9a5fe0, 0xffffff] },
  divide: { family: 'sign', brain: 'lob', hp: 64, damage: 10, speed: 1.7, windup: 0.6, rest: 2.2, xp: 21, radius: 0.42, what: 'dotShot', blast: 1.25, colors: [0x23a558, 0xffffff] },
  nine: { family: 'sign', brain: 'swing', hp: 70, damage: 11, speed: 2.3, windup: 0.75, rest: 1.2, xp: 22, radius: 0.42, colors: [0xff8a1f, 0xffffff] },
  setsquare: { family: 'square', brain: 'roll', hp: 72, damage: 11, speed: 2.1, windup: 0.9, rest: 1.5, xp: 23, radius: 0.45, leap: 5.5, colors: [0x6fe0d8, 0x2a1a2e] },
  compass: { family: 'compass', brain: 'spin', hp: 74, damage: 11, speed: 2.2, windup: 0.9, rest: 1.5, xp: 24, radius: 0.42, blast: 1.85, colors: [0xb9c4d6, 0xffc93c] },
  chip: { family: 'chip', brain: 'roll', hp: 76, damage: 11, speed: 2.3, windup: 0.85, rest: 1.4, xp: 25, radius: 0.42, leap: 6, colors: [0xe2273b, 0xffffff] },
  cardman: { family: 'cardman', brain: 'shoot', hp: 78, damage: 11, speed: 2, windup: 0.8, rest: 1.9, xp: 25, radius: 0.42, what: 'cardShot', shotSpeed: 6, fan: 2, colors: [0xffffff, 0xe2273b] },
  joker: { family: 'joker', brain: 'pounce', hp: 82, damage: 12, speed: 2.7, windup: 0.75, rest: 1.2, xp: 26, radius: 0.4, blast: 1.15, leap: 4, circles: true, colors: [0x9a5fe0, 0x23a558] },
  pawn: { family: 'pawn', brain: 'swing', hp: 86, damage: 12, speed: 2.2, windup: 0.75, rest: 1.1, xp: 27, radius: 0.42, blocks: 0.3, colors: [0xfff1d0, 0xffc93c] },
  knave: { family: 'pawn', brain: 'lob', hp: 88, damage: 12, speed: 1.9, windup: 0.65, rest: 2, xp: 28, radius: 0.42, what: 'lieShot', blast: 1.35, colors: [0x4a3a6a, 0xffc93c] },
  snake: { family: 'snake', brain: 'snake', hp: 480, damage: 15, speed: 2.4, windup: 1, rest: 1, xp: 90, radius: 0.5, colors: [0x4be07a, 0xe2273b] },
};

export const BOSSES = {
  megaElf: { name: 'Mega Elf', hp: 160, xp: 75, radius: 0.95, speed: 1.5, damage: 10 },
  smallSanta: { name: 'Small Santa', hp: 190, xp: 100, radius: 0.55, speed: 2.8, damage: 10 },
  snowman: { name: 'The Snowman', hp: 230, xp: 125, radius: 1.1, speed: 1.2, damage: 12, snow: true },
  reindeer: { name: 'The Reindeer', hp: 280, xp: 150, radius: 1.05, speed: 1.9, damage: 13 },
  masterSanta: { name: 'Master Santa', hp: 400, xp: 250, radius: 1.05, speed: 1.7, damage: 14, phases: 2, change: ['Master Santa is glowing!', 'Now he uses magic!'] },
  gnarlwick: { name: 'Gnarlwick', hp: 420, xp: 200, radius: 1, speed: 1.9, damage: 13 },
  mamaBramble: { name: 'Mama Bramble', hp: 520, xp: 250, radius: 1.15, speed: 1.5, damage: 14, phases: 2, change: ['Mama Bramble is furious!', 'She can dig under the ground!'] },
  nightwhisper: { name: 'The Nightwhisper', hp: 600, xp: 300, radius: 1.1, speed: 1.7, damage: 14, phases: 2, change: ['The Nightwhisper found a hat!', 'Ho ho... oh no.'], dizzy: true },
  krampus: { name: 'Krampus', hp: 560, xp: 400, radius: 1, speed: 2.2, damage: 15, phases: 2, change: ['Krampus is really cross!', 'The last bit. You can do it!'] },
  foreman: { name: 'Robo-Foreman', hp: 1250, xp: 300, radius: 1, speed: 1.8, damage: 19, colors: [0xe09a1c, 0xb9c4d6] },
  washer: { name: 'The Sock Machine', hp: 1450, xp: 330, radius: 1.05, speed: 1.6, damage: 19, colors: [0xf3f6fc, 0xe2273b] },
  santa2: { name: 'Santa 2.0', hp: 1900, xp: 400, radius: 1.05, speed: 1.9, damage: 20, phases: 2, change: ['Santa 2.0 is now Santa 2.1!', 'New: rocket boots. Still no presents, only socks.'], colors: [0xe2273b, 0x39f3ff] },
  kingPixel: { name: 'King Pixel', hp: 1750, xp: 420, radius: 1.15, speed: 2, damage: 20, colors: [0xff3fd0, 0xffc93c] },
  donTurron: { name: 'Don Turrón', hp: 480, xp: 180, radius: 1, speed: 1.6, damage: 12, colors: [0xfff1dc, 0xa8632f] },
  granPinata: { name: 'La Gran Piñata', hp: 560, xp: 210, radius: 1.05, speed: 1.9, damage: 12, colors: [0xff5fa8, 0xffc93c] },
  granTio: { name: 'El Gran Tió', hp: 660, xp: 240, radius: 1.05, speed: 1.7, damage: 13, colors: [0x8a5a34, 0xe2273b] },
  reyCamello: { name: 'El Rey Camello', hp: 760, xp: 270, radius: 1, speed: 2.1, damage: 14, colors: [0xd9b07a, 0xffc93c] },
  medianoche: { name: 'Doña Medianoche', hp: 1200, xp: 420, radius: 1.05, speed: 1.9, damage: 15, phases: 3, change: ['¡Son las once!|It is eleven o\'clock!', '¡Más música! ¡Más rápido!|More music! Faster!'], change2: ['¡Medianoche!|Midnight!', '¡Doce campanadas y doce uvas!|Twelve bells and twelve grapes!'], colors: [0xe2273b, 0xffffff, 0xffc93c] },
  gravyBoat: { name: 'Captain Gravy', hp: 500, xp: 190, radius: 1.05, speed: 1.7, damage: 12, colors: [0x6b3a1e, 0xffffff] },
  kingEdward: { name: 'King Edward', hp: 580, xp: 215, radius: 1.05, speed: 1.7, damage: 12, colors: [0xe0a83c, 0xffc93c] },
  bigPig: { name: 'Lord Snorington', hp: 680, xp: 245, radius: 1.05, speed: 1.8, damage: 13, colors: [0xffb0b8, 0xb3402f] },
  brusselMuscle: { name: 'Brussel Muscle', hp: 780, xp: 275, radius: 1, speed: 2.1, damage: 14, colors: [0x5fae35, 0xb8e07a] },
  baronPudding: { name: 'Baron von Pudding', hp: 1250, xp: 430, radius: 1.1, speed: 1.8, damage: 15, phases: 3, change: ['Somebody lit the pudding!', 'Blue flames! Keep away from the fire!'], change2: ['The Baron wants seconds!', 'And thirds. And custard.'], colors: [0x4a2418, 0xffffff, 0x2f8bff] },
  goblinKing: { name: 'The Goblin King', hp: 660, xp: 220, radius: 0.95, speed: 2, damage: 13, colors: [0x6fbf3f, 0xffc93c] },
  megaMimic: { name: 'The Grand Mimic', hp: 780, xp: 260, radius: 1.1, speed: 1.9, damage: 14, colors: [0x9a6236, 0xffc93c] },
  beholder: { name: 'The Eye Demon', hp: 900, xp: 310, radius: 1.05, speed: 1.7, damage: 14, colors: [0xe2273b, 0xffc93c] },
  archlich: { name: 'Vexamon the Lich', hp: 960, xp: 350, radius: 0.85, speed: 1.6, damage: 14, phases: 2, change: ['Vexamon has lost his place!', 'Now he has to start the book AGAIN.'], colors: [0xd8cfae, 0x6af0e0] },
  cinderclaw: { name: 'Cinderclaw the Red Dragon', hp: 1150, xp: 420, radius: 1.25, speed: 1.9, damage: 16, phases: 2, change: ['Cinderclaw takes a VERY deep breath!', 'Is it getting warm in here?'], colors: [0xc22a22, 0xffb040] },
  demogorgon: { name: 'The Demogorgon', hp: 1080, xp: 380, radius: 1.1, speed: 1.9, damage: 15, phases: 2, change: ['Demi and Gorgon stopped arguing!', 'Now they BOTH want to eat you.'], colors: [0x4a7a6a, 0xff5fa8] },
  dungeonSanta: { name: 'Dungeon Master Santa', hp: 1650, xp: 520, radius: 1.05, speed: 1.8, damage: 17, phases: 3, change: ['"Roll for initiative!"', 'The Dungeon Master turned the page.'], change2: ['"Ho ho ho! NATURAL TWENTY!"', 'The last page. It is VERY big.'], colors: [0x5a2f8a, 0xffc93c] },
  bigX: { name: 'Big X', hp: 760, xp: 210, radius: 1, speed: 1.8, damage: 13, colors: [0xff7a1f, 0xffc93c] },
  exwhy: { name: 'X and Y', hp: 900, xp: 250, radius: 1.1, speed: 1.9, damage: 13, colors: [0xff6fa8, 0x39b8e8] },
  triangus: { name: 'Tri-Angus MacSlope', hp: 1020, xp: 290, radius: 1.05, speed: 1.9, damage: 14, colors: [0x2fa89a, 0xb3202f] },
  theHouse: { name: 'The House', hp: 1160, xp: 340, radius: 1.1, speed: 1.8, damage: 14, colors: [0x1f8a52, 0xffc93c] },
  infinity: { name: 'Infinity', hp: 1800, xp: 480, radius: 1.15, speed: 1.8, damage: 16, phases: 3, change: ['"Infinity minus one is... INFINITY!"', 'He says that it did not hurt at all.'], change2: ['"Now for BOTH infinities!"', 'There is a bigger one? That is not fair.'], colors: [0xffc93c, 0x9a5fe0] },
  gameOver: { name: 'GAME OVER', hp: 2700, xp: 600, radius: 1.05, speed: 1.9, damage: 21, phases: 3, change: ['LEVEL 2!', 'It says: "That was only the easy bit!"'], change2: ['CONTINUE? 3... 2... 1...', 'It put another coin in!'], colors: [0x39f3ff, 0xff3fd0] },
};

export const ROOM_CHEST_CHANCE = 0.45, HEART_DROP = { chance: 0.22, heal: 12 }, ROOM_CLEAR_HEAL = 15, STAR_XP = 30;
export const TENDRILS = { every: 4.5, damage: 7, r: 0.95, warn: 1.3 }, STORM = { damage: 8, r: 1.1, warn: 1.2 }, BLOCKS = { damage: 12, r: 1.2, warn: 1.3 }, DIZZY = 1.7;
