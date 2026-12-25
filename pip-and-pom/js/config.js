// ---------------------------------------------------------------------------
// config.js: every number in the game. Change one, reload, and see what happens.
// Distances are in floor tiles, times are in seconds.
// ---------------------------------------------------------------------------
export const PLAYER = { health: 100, speed: 4.3, radius: 0.34, sword: 10, swordWait: 0.5, swordReach: 0.95, swordRadius: 0.95, safeTime: 1.1 };
export const REVIVE = { hold: 1.4, range: 1.8, health: 0.5, wakeAfter: 25, wakeHealth: 0.3 };  // after 25 s an elf wakes up alone

// Playing alone: nobody can help you up, so you get up by yourself this many times on each floor. Bosses are a bit weaker too.
export const SOLO = { getUps: 2, after: 3, bossHealth: 0.7 };

export const HEROES = [
  { name: 'Pip', color: 0xff8a1f, css: '#ff9a3c' },
  { name: 'Pom', color: 0x2f8bff, css: '#5ab0ff' },
];

// XP needed for each level-up: 100, 250, 400, 550...
export const xpFor = level => 100 + 150 * (level - 1);

export const ITEMS = {
  snowball: { name: 'Magic Snowball', text: 'Throw it at them!', icon: '❄️', wait: 3, damage: 22 },
  heart: { name: 'Christmas Heart', text: 'Feel better', icon: '💖', wait: 10, heal: 30 },
  shield: { name: 'Star Shield', text: 'Nothing can hurt you', icon: '🌟', wait: 12, time: 4 },
  bomb: { name: 'Peppermint Bomb', text: 'Throw, then BOOM', icon: '🍬', wait: 6, damage: 30, radius: 2 },
};

export const UPGRADES = {
  heart: { name: 'Bigger Heart', text: 'More health', icon: '❤️', use: s => { s.maxHealth += 20; s.health += 20; } },
  sword: { name: 'Sharper Candy Cane', text: 'Hit harder', icon: '🍭', use: s => { s.sword += 3; } },
  magic: { name: 'Magical Power', text: 'Stronger special items', icon: '✨', use: s => { s.power *= 1.2; } },
  quick: { name: 'Quick Recovery', text: 'Special items come back sooner', icon: '⏱️', use: s => { s.wait *= 0.85; } },
  tough: { name: 'Tough Elf', text: 'Get hurt less', icon: '🛡️', use: s => { s.tough += 1; } },
};

export const OUTFITS = {
  plain: { name: 'Adventurer', text: 'Your first outfit', icon: '🧝' },
  explorer: { name: 'Snow Explorer', text: 'Snow hurts half as much. Less slipping!', icon: '🧣' },
  master: { name: 'Master Elf', text: 'Your sword hits harder', icon: '🎩' },
  reindeer: { name: 'Reindeer Rider', text: 'Press USE to dash and bump!', icon: '🦌', dashTime: 0.28, dashSpeed: 14, wait: 3 },
  snowman: { name: 'Snowman Suit', text: 'Freezes baddies who hurt you', icon: '⛄', range: 3.2, time: 2.5, wait: 7 },
  ginger: { name: 'Gingerbread Armour', text: 'More health, less ouch', icon: '🍪', health: 20, tough: 1 },
  guardian: { name: 'Christmas Guardian', text: 'A gold shield stops one hit', icon: '👑', wait: 10 },
};
export const OUTFIT_ORDER = ['explorer', 'master', 'reindeer', 'snowman', 'ginger', 'guardian'];

// brain: swing = walk up and hit, lob = throw something that lands on a marked spot,
//        shoot = throw in a straight line, spin = hit everything close by.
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
};

export const BOSSES = {
  megaElf: { name: 'Mega Elf', hp: 160, xp: 75, radius: 0.95, speed: 1.5, damage: 10 },
  smallSanta: { name: 'Small Santa', hp: 190, xp: 100, radius: 0.55, speed: 2.8, damage: 10 },
  snowman: { name: 'The Snowman', hp: 230, xp: 125, radius: 1.1, speed: 1.2, damage: 12, snow: true },
  reindeer: { name: 'The Reindeer', hp: 280, xp: 150, radius: 1.05, speed: 1.9, damage: 13 },
  masterSanta: { name: 'Master Santa', hp: 400, xp: 250, radius: 1.05, speed: 1.7, damage: 14, phases: 2 },
};

export const ROOM_CHEST_CHANCE = 0.45, HEART_DROP = { chance: 0.22, heal: 12 }, ROOM_CLEAR_HEAL = 15, STAR_XP = 30;
