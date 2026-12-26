// ---------------------------------------------------------------------------
// config.js: every number you might want to change lives here.
// In Scratch these would be the variables you set "when green flag clicked".
// Distances are in tiles, times are in seconds.
// ---------------------------------------------------------------------------

export const PLAYER = {
  maxHealth: 100,
  swordDamage: 10,
  speed: 4.6,          // never changes during the game
  radius: 0.34,
  swingCooldown: 0.5,
  swingReach: 0.95,    // how far in front of the elf the hit circle sits
  swingRadius: 0.95,   // how big the hit circle is
  hurtTime: 0.6,       // safe time after being hit
};

// damage, warning and rest multiply the numbers below. extra = more creatures in every fighting room.
// clever = creatures use their second trick: see "clever" in enemies.js and bosses.js.
// health multiplies every creature's health. hazards = ice, falling icicles and worse (hazards.js).
// krampus = how many forms Krampus has. secrets = reindeer and a secret room to find (secrets.js).
export const DIFFICULTY = {
  easy:   { label: 'Easy',   damage: 0.6,  warning: 1.4, rest: 1.35, extra: 0, health: 1,    clever: false, hazards: false, krampus: 2, secrets: false },
  normal: { label: 'Normal', damage: 1.0,  warning: 1.0, rest: 1.0,  extra: 0, health: 1,    clever: false, hazards: false, krampus: 2, secrets: false },
  hard:   { label: 'Hard',   damage: 1.25, warning: 0.9, rest: 0.75, extra: 2, health: 1,    clever: true,  hazards: false, krampus: 2, secrets: false },
  extreme:{ label: 'Extreme',damage: 1.75, warning: 0.8, rest: 0.6,  extra: 3, health: 1.4,  clever: true,  hazards: true,  krampus: 3, secrets: true },
  rush:   { label: 'Boss rush',damage: 1.5, warning: 0.9, rest: 0.75, extra: 0, health: 1.7, clever: true,  hazards: false, krampus: 3, secrets: false },
};

// Boss rush: five bosses, one after another. When the elf falls he channels Santa, once in every fight.
export const RUSH = { maxHealth: 160, swordDamage: 22 };
export const SANTA = { time: 12, damage: 2, reach: 1.3, radius: 1.5, star: 14, arrive: 40, healthAfter: 0.5 };

// Extreme only: what the room itself does on each floor. "every" is in seconds.
export const HAZARDS = {
  stickySpeed: 0.55,   // walking through glue, icing or goo
  iceGrip: 2.4,        // how quickly you can turn or stop on ice (bigger = easier)
  wind: 2.3,           // how hard a blizzard pushes, in tiles a second
  entrance: { patches: ['ice', 'ice'],                 events: ['icicles'],             every: 5,   text: 'EXTREME! The ice is slippery, and icicles fall.' },
  workshop: { patches: ['glue', 'ice'],                events: ['train'],               every: 6,   text: 'EXTREME! Mind the sticky glue... and the runaway train.' },
  kitchen:  { patches: ['icing', 'icing', 'icing'],    events: ['flames'],              every: 5,   text: 'EXTREME! Sticky icing, flaming brandy... and somebody is watching.', watched: true },
  frozen:   { patches: ['ice', 'ice', 'ice'],          events: ['icicles', 'blizzard'], every: 7,   text: 'EXTREME! Ice everywhere, and a blizzard that shoves you.' },
  warrens:  { patches: ['goo', 'goo', 'ice'],          events: ['lights', 'icicles'],   every: 5.5, text: 'EXTREME! Hey! Who turned out the lights?', dark: true },
};
// Lights out: how far you can see, in tiles, and how black the rest is (1 = completely).
export const DARK = { radius: 2.9, withLantern: 6.2, dark: 0.93 };

// Total XP needed to reach level 2, 3, 4 ...
// The usual level at the start of each floor. When you play again with an elf you kept, the monsters grow by how far you are above it (stronger.js).
export const USUAL = [1, 3, 5, 6, 8];
export const XP_LEVELS = [100, 250, 400, 600, 800, 1050, 1300, 1600, 1900, 2250, 2600, 3000, 3500, 4000];

export const ROOM_CHEST_CHANCE = 0.4;
export const HEART_DROP_CHANCE = 0.16;
export const HEART_DROP_HEAL = 12;

export const ITEMS = {
  snowball:   { name: 'Magic Snowball',       cooldown: 3,  damage: 25, text: 'Throws a snowball at the first enemy in the way.' },
  heart:      { name: 'Christmas Heart',      cooldown: 10, heal: 30,   text: 'Gives you back 30 health.' },
  shield:     { name: 'Frozen Shield',        cooldown: 12, time: 4,    text: 'Nothing can hurt you for 4 seconds.' },
  peppermint: { name: 'Exploding Peppermint', cooldown: 6,  damage: 38, radius: 2.0, text: 'Throws a bomb that blasts everything nearby.' },
};

export const UPGRADES = {
  heart:  { name: 'Bigger Heart',        icon: '❤️', text: '+20 maximum health, and heal 20.', apply: p => { p.maxHealth += 20; p.health = Math.min(p.maxHealth, p.health + 20); } },
  sword:  { name: 'Sharper Candy Cane',  icon: '🍭', text: 'Your sword does 3 more damage.',    apply: p => { p.swordDamage += 3; } },
  magic:  { name: 'Magical Power',       icon: '✨', text: 'Special items do 20% more damage.', apply: p => { p.magic += 0.2; } },
  quick:  { name: 'Quick Recovery',      icon: '⏱️', text: 'Special items recharge 15% faster.', apply: p => { p.itemSpeed *= 0.85; } },
  tough:  { name: 'Tough Elf',           icon: '🛡️', text: 'Every hit hurts you 1 less.',       apply: p => { p.tough += 1; } },
};

// brain = which behaviour in enemies.js drives it.
export const ENEMIES = {
  grunt:     { name: 'Gingerbread Grunt',  brain: 'melee',   hp: 20, damage: 5,  xp: 10, speed: 1.9, radius: 0.38, reach: 0.85, hitRadius: 0.75, windup: 0.6,  rest: 1.0 },
  sprite:    { name: 'Mince Pie Sprite',   brain: 'thrower', hp: 15, damage: 8,  xp: 15, speed: 1.7, radius: 0.36, near: 3.2, far: 6.5, blast: 1.15, windup: 0.5, fuse: 1.15, rest: 1.9, flies: true },
  nutcracker:{ name: 'Nutcracker Soldier', brain: 'melee',   hp: 35, damage: 8,  xp: 20, speed: 1.6, radius: 0.4,  reach: 1.0, hitRadius: 0.85, windup: 0.65, rest: 1.1, blocks: 0.3 },
  pudding:   { name: 'Yorkshire Pudding of Mimicry', brain: 'ambush', hp: 40, damage: 12, xp: 25, speed: 2.3, radius: 0.45, wake: 2.4, reach: 0.95, hitRadius: 0.8, windup: 0.6, rest: 1.2 },
  turkey:    { name: 'Roast Turkey',       brain: 'charger', hp: 55, damage: 15, xp: 30, speed: 1.1, radius: 0.48, chargeSpeed: 9, chargeWidth: 1.1, windup: 0.95, rest: 1.6 },
  gremlin:   { name: 'Brussel Sprout Gremlin', brain: 'leaper', hp: 35, damage: 10, xp: 30, speed: 3.0, radius: 0.36, leap: 2.6, hitRadius: 0.75, windup: 0.5, rest: 1.0, splits: true },
  sproutling:{ name: 'Sproutling',         brain: 'leaper',  hp: 8,  damage: 4,  xp: 5,  speed: 3.1, radius: 0.22, leap: 1.8, hitRadius: 0.55, windup: 0.5, rest: 1.2 },
};

// helper = who comes to help, once, when a boss is at half health on Hard. (The General always calls his own.)
export const BOSSES = {
  king:    { name: 'Gingerbread King',    title: 'Ruler of the Biscuit Tin',   hp: 150, xp: 75,  speed: 1.5, radius: 0.9, helper: 'grunt' },
  general: { name: 'Nutcracker General',  title: 'Commander of the Toy Army',  hp: 190, xp: 100, speed: 1.7, radius: 0.85 },
  mimic:   { name: 'Great Pudding Mimic', title: 'Definitely Just a Pudding',  hp: 230, xp: 125, speed: 1.5, radius: 1.1, helper: 'sprite' },
  terror:  { name: 'Turkey Terror',       title: 'The Bird That Bites Back',   hp: 280, xp: 150, speed: 1.6, radius: 1.05, helper: 'sprite' },
  krampus: { name: 'Krampus',             title: 'The Chain Beast',            hp: 400, xp: 250, speed: 1.8, radius: 0.95, helper: 'sproutling' },
};
