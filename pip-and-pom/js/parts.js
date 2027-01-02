// ---------------------------------------------------------------------------
// parts.js: everything you can choose in the Workshop, as lists.
//
// A design is just a little bag of choices, such as { body: 'round', eyes: 'three', health: 40 }.
// Add a line to a list here and it turns up in the Workshop. How the parts look is in makers.js,
// and how they behave is in weapons.js and monsters.js. "dark" ones come from the Tanglewood.
// ---------------------------------------------------------------------------
import { BOSSES, MINIONS, SPELLS } from './config.js';
export const COLORS = [0xe2273b, 0xff8a1f, 0xffc93c, 0x7ed957, 0x1f9a4c, 0x2aa39a, 0x4dc3ff, 0x2f6bff, 0x8a4fd1, 0xff7ac0, 0xffffff, 0xa9b2c2, 0x8a5a34, 0x3a3244, 0x5a1020, 0x3a2454, 0x3f4a34, 0xd9ccb0, 0x5cffd8];
export const SKINS = [0xffd2ad, 0xe8b183, 0xb97a4e, 0x7a4a2c, 0x9fe08a, 0x8fdcff, 0xd9b8ff, 0xf6fbff, 0x8f8a9a, 0x4a3a5a];

// ---------------------------------------------------------------- weapons ---
// damage and wait multiply the elf's strength and the normal 0.5 seconds between swings.
export const WEAPONS = {
  sword: { icon: '🗡️', name: 'Sword', text: 'Good at everything', damage: 1, wait: 1, reach: 0.95, radius: 0.95, push: 5 },
  hammer: { icon: '🔨', name: 'Hammer', text: 'Slow and mighty', damage: 1.9, wait: 1.7, reach: 1.05, radius: 1.3, push: 9 },
  spear: { icon: '🔱', name: 'Spear', text: 'Reaches a long way', damage: 0.9, wait: 1, reach: 1.7, radius: 0.75, push: 4 },
  dagger: { icon: '🔪', name: 'Tiny dagger', text: 'Super quick', damage: 0.55, wait: 0.48, reach: 0.8, radius: 0.8, push: 2 },
  pan: { icon: '🍳', name: 'Frying pan', text: 'BONK! They fly away', damage: 0.9, wait: 1.15, reach: 0.95, radius: 1.05, push: 15 },
  wand: { icon: '🪄', name: 'Magic wand', text: 'Shoots stars', damage: 0.8, wait: 1.1, shoots: 'star' },
  boomerang: { icon: '🪃', name: 'Boomerang', text: 'Flies out and back', damage: 0.75, wait: 1.9, throws: 5 },
  scythe: { icon: '🌙', name: 'Scythe', text: 'A huge swoosh', dark: true, damage: 1.2, wait: 1.45, reach: 0.9, radius: 1.5, push: 5 },
  staff: { icon: '🔮', name: 'Crooked staff', text: 'Three moonbeams at once', dark: true, damage: 0.55, wait: 1.5, shoots: 'moonbeam', fan: 3 },
  gravy: { icon: '🥣', name: 'Gravy Blaster', text: 'Covers them in gravy! Then they are sticky and slow', damage: 0.2, wait: 1.35, squirts: 6 },
};
export const MADE_OF = {
  candy: { icon: '🍭', name: 'Candy', text: 'Just right', colors: [0xe2273b, 0xffffff] },
  gold: { icon: '🏆', name: 'Gold', text: 'Heavy: hits harder, slower', colors: [0xffc93c, 0xffe9a0], damage: 1.3, wait: 1.2 },
  tinsel: { icon: '✨', name: 'Tinsel', text: 'Light: quicker, softer', colors: [0x4be07a, 0xff7ac0], damage: 0.8, wait: 0.75 },
  ice: { icon: '🧊', name: 'Ice', text: 'Longer', colors: [0x8fdcff, 0xe8f8ff], reach: 1.25 },
  ginger: { icon: '🍪', name: 'Gingerbread', text: 'Big and crumbly', colors: [0xc67a35, 0xfff6e8], radius: 1.25, damage: 0.95 },
  star: { icon: '🌟', name: 'Starlight', text: 'It glows!', colors: [0xfff1a8, 0xb48cff], glow: 1 },
  bone: { icon: '🦴', name: 'Bone', text: 'Longer and lighter', dark: true, colors: [0xd9ccb0, 0x7a5a68], reach: 1.12, wait: 0.92 },
  thorn: { icon: '🌵', name: 'Thorns', text: 'Scratchy: hits harder', dark: true, colors: [0x5a3f6b, 0xb3202f], damage: 1.15 },
  shadow: { icon: '🌑', name: 'Shadow', text: 'Quick and whispery', dark: true, colors: [0x2a1f42, 0xb48cff], damage: 0.9, wait: 0.82 },
  pixel: { icon: '👾', name: 'Pixels', text: 'Longer and quicker', glitch: true, colors: [0x39f3ff, 0xff3fd0], reach: 1.1, wait: 0.88, glow: 1 },
};
export const POWERS = {
  none: { icon: '➖', name: 'No magic', text: 'Hits a bit harder' },
  freeze: { icon: '❄️', name: 'Freeze', text: 'Turns them to ice' },
  fire: { icon: '🔥', name: 'Fire', text: 'They keep burning' },
  zap: { icon: '⚡', name: 'Zap', text: 'Jumps to another monster' },
  boom: { icon: '🎁', name: 'Boom', text: 'Every third hit explodes' },
  poison: { icon: '🤢', name: 'Poison', text: 'They feel sick for a while' },
  hug: { icon: '💖', name: 'Hug', text: 'Hitting makes you better' },
  shrink: { icon: '🐭', name: 'Shrink', text: 'Makes them small and weak' },
  scare: { icon: '👻', name: 'Scare', text: 'They run away from you', dark: true },
  roots: { icon: '🌱', name: 'Roots', text: 'Roots grab them and hold on', dark: true },
  glitch: { icon: '📺', name: 'Glitch', text: 'Bzzt! They pop up somewhere else', glitch: true },
};

// ---------------------------------------------------------------- monsters ---
// Each attack is a few of the settings explained in config.js (brain, blast, what...).
const PLAIN = { blast: 1.2, leap: 3.4, what: 'snowball', shotSpeed: 6, fan: 1, bounces: 0, ice: 0, snow: false, dizzy: false, strong: 1, windup: 0.8, rest: 1.3 };
const attack = (icon, name, text, { dark, ...o }) => ({ icon, name, text, dark, cfg: { ...PLAIN, ...o } });
export const ATTACKS = {
  bite: attack('🦷', 'Bite', 'Walks up and bites', { brain: 'swing', windup: 0.7, rest: 1.1 }),
  pounce: attack('🐾', 'Pounce', 'Jumps on you', { brain: 'pounce', strong: 1.1 }),
  spin: attack('🌀', 'Spin', 'Hits all around', { brain: 'spin', blast: 1.9, windup: 0.9, rest: 1.6 }),
  snowball: attack('⚪', 'Snowball', 'Throws straight', { brain: 'shoot', snow: true, rest: 1.8 }),
  arrows: attack('🏹', 'Arrows', 'Three at once', { brain: 'shoot', what: 'arrow', fan: 3, shotSpeed: 7, strong: 0.8, rest: 2 }),
  bounce: attack('🔴', 'Bouncy ball', 'Bounces off walls', { brain: 'shoot', what: 'bauble', bounces: 3, shotSpeed: 5, rest: 2 }),
  present: attack('🎁', 'Bomb present', 'Lands and explodes', { brain: 'lob', what: 'present', blast: 1.4, windup: 0.6, rest: 2.2, strong: 1.2 }),
  ice: attack('🧊', 'Ice puddle', 'Makes it slippery', { brain: 'lob', ice: 5, blast: 1.3, snow: true, windup: 0.6, rest: 2.4 }),
  dizzy: attack('💫', 'Dizzy beam', 'Left is right!', { brain: 'shoot', what: 'moonbeam', dizzy: true, shotSpeed: 5, strong: 0.8, rest: 2 }),
  tendril: attack('🌱', 'Grabby roots', 'Come up under you', { brain: 'root', blast: 1.1, windup: 0.6, rest: 2, dark: true }),
  spores: attack('🍄', 'Spore bomb', 'A big nasty puff', { brain: 'lob', what: 'spore', blast: 1.6, windup: 0.7, rest: 2.3, dark: true }),
  coal: attack('🌋', 'Hot coal', 'Quick and hot', { brain: 'lob', what: 'coal', blast: 1.1, windup: 0.4, rest: 1.6, strong: 1.1, dark: true }),
};
export const MOVES = {
  chase: { icon: '🏃', name: 'Chase', text: 'Straight at you' },
  zigzag: { icon: '⚡', name: 'Zigzag', text: 'Hard to hit' },
  circle: { icon: '🔄', name: 'Circle', text: 'Runs round you' },
  hop: { icon: '🐸', name: 'Hop', text: 'Boing, boing' },
  shy: { icon: '🙈', name: 'Hit and run', text: 'Attacks, then runs away' },
  blink: { icon: '🌫️', name: 'Teleport', text: 'Pops up somewhere else' },
};
export const TALENTS = {
  splits: { icon: '✌️', name: 'Splits', text: 'Turns into two small ones' },
  shield: { icon: '🛡️', name: 'Shield', text: 'Sometimes blocks' },
  medic: { icon: '💚', name: 'Healer', text: 'Makes friends better' },
  rage: { icon: '😡', name: 'Rage', text: 'Faster when hurt' },
  bang: { icon: '💥', name: 'Goes bang', text: 'Explodes when beaten' },
  sneaky: { icon: '👻', name: 'Invisible', text: 'Until it is close' },
  thorns: { icon: '🌵', name: 'Prickly', text: 'Hurts if you hit it close up' },
  undead: { icon: '🧟', name: 'Gets up again', text: 'Once! Beat it twice', dark: true },
};
// These are moves the real bosses use. See BOSS_MOVES in bosses.js.
export const BOSS_ATTACKS = {
  smash: { icon: '👊', name: 'Smash' }, stomp: { icon: '🦶', name: 'Stomp' }, charge: { icon: '🐂', name: 'Charge' }, leap: { icon: '🦘', name: 'Giant leap' }, spin: { icon: '🌀', name: 'Spin' },
  presents: { icon: '🎁', name: 'Present rain' }, snowballs: { icon: '⚪', name: 'Giant snowballs' }, stars: { icon: '⭐', name: 'Star ring' }, dizzy: { icon: '💫', name: 'Dizzy ring' }, magic: { icon: '🔮', name: 'Magic blasts' },
  roots: { icon: '🌱', name: 'Roots', dark: true }, dig: { icon: '🕳️', name: 'Dig under you', dark: true }, blink: { icon: '🌫️', name: 'Teleport' }, helpers: { icon: '📣', name: 'Call helpers' },
  spores: { icon: '🍄', name: 'Spore bombs', dark: true }, coals: { icon: '🌋', name: 'Hot coals', dark: true },
};

// 'icon name'. A star in front means it is a dark one, and a # a glitchy one.
const list = o => Object.fromEntries(Object.entries(o).map(([k, v]) => { const dark = v[0] === '*', glitch = v[0] === '#', [icon, ...name] = v.slice(dark || glitch ? 1 : 0).split(' '); return [k, { icon, name: name.join(' '), dark, glitch }]; }));
const LOOK = [
  { key: 'body', label: 'Body', type: 'pick', of: list({ round: '🟣 Round', tall: '🥒 Tall', box: '📦 Box', tree: '🎄 Tree', bug: '🐞 Bug', ghost: '👻 Ghost', bones: '🦴 Bones', snow: '⛄ Snow', knot: '*🪢 Root knot', shade: '*🕯️ Shade', pixel: '#👾 Pixels' }) },
  { key: 'head', label: 'Head', type: 'pick', of: list({ none: '➖ No head', ball: '🙂 Ball', skull: '💀 Skull', pumpkin: '🎃 Pumpkin', cube: '🧊 Cube', long: '🐊 Long snout', moon: '*🌘 Cracked moon', plant: '*🪴 Snapping plant', screen: '#🖥️ Computer' }) },
  { key: 'eyes', label: 'Eyes', type: 'pick', of: list({ two: '👀 Two', none: '➖ None', one: '👁️ One big', three: '🔺 Three', many: '🕷️ Lots', stalks: '🐌 On stalks', slits: '😼 Glowing', pits: '*⚫ Empty holes', error: '#❌ Crosses' }) },
  { key: 'mouth', label: 'Mouth', type: 'pick', of: list({ smile: '🙂 Smile', teeth: '😬 Teeth', fangs: '🧛 Fangs', beak: '🐤 Beak', tongue: '👅 Tongue', none: '➖ None', stitched: '*🧵 Stitched', maw: '*🕳️ Giant maw' }) },
  { key: 'top', label: 'On top', type: 'pick', of: list({ none: '➖ Nothing', horns: '😈 Horns', antlers: '🦌 Antlers', santa: '🎅 Santa hat', spikes: '🦔 Spikes', mushroom: '🍄 Mushroom', crown: '👑 Crown', flame: '🔥 Flame', ears: '🐰 Ears', twigs: '*🪾 Dead branches', candles: '*🕯️ Candles', antenna: '#📡 Antenna' }) },
  { key: 'arms', label: 'Arms', type: 'pick', of: list({ none: '➖ None', hands: '👐 Hands', claws: '🦞 Claws', tentacles: '🐙 Tentacles', wings: '🦇 Wings', thorns: '*🌿 Thorny vines', bone: '*🦴 Bone arms' }) },
  { key: 'legs', label: 'Legs', type: 'pick', of: list({ feet: '🦶 Two feet', four: '🐕 Four', spider: '🕷️ Six', wheels: '🛞 Wheels', slime: '🟢 Slime', float: '☁️ Floats', roots: '*🌱 Roots' }) },
  { key: 'back', label: 'Back', type: 'pick', of: list({ none: '➖ Nothing', spikes: '🦖 Spikes', tail: '🐒 Tail', shell: '🐢 Shell', sack: '🎒 Sack', tendrils: '*🌿 Tendrils', shrooms: '*🍄 Mushrooms' }) },
  { key: 'skin', label: 'Pattern', type: 'pick', of: list({ plain: '⬜ Plain', spots: '🔵 Spots', stripes: '🦓 Stripes', fur: '🐻 Fur', warts: '🐸 Glowing lumps', veins: '*🩸 Glowing veins', vines: '*🌿 Wrapped in vines', glitch: '#📺 Glitch' }) },
  { key: 'color', label: 'Colour', type: 'color', of: COLORS }, { key: 'color2', label: 'Second colour', type: 'color', of: COLORS },
];
// What each page of the Workshop asks. "from" and "to" are the ends of a slider.
export const HERO = [
  { title: 'Looks' }, { key: 'name', label: 'Name', type: 'name' },
  { key: 'hat', label: 'Hat', type: 'pick', of: list({ hood: '🧝 Elf hood', santa: '🎅 Santa hat', witch: '🧙 Wizard hat', top: '🎩 Top hat', crown: '👑 Crown', viking: '🪖 Viking', antlers: '🦌 Antlers', bunny: '🐰 Bunny ears', pumpkin: '🎃 Pumpkin', hair: '💇 Spiky hair', skull: '*💀 Skull', thorns: '*🌿 Crown of thorns', hooded: '*🌑 Shadow hood', antenna: '#📡 Antenna' }) },
  { key: 'face', label: 'Face', type: 'pick', of: list({ smile: '🙂 Smile', cross: '😠 Fierce', glasses: '😎 Sunglasses', beard: '🧔 Beard', nose: '🔴 Red nose', mask: '🥷 Ninja', glow: '*👁️ Glowing eyes', stitched: '*🧵 Stitched', visor: '#🥽 Visor' }) },
  { key: 'coat', label: 'Clothes', type: 'pick', of: list({ tunic: '👕 Tunic', robe: '🥻 Long robe', armour: '🛡️ Armour', puffy: '🧥 Puffy coat', skirt: '👗 Twirly skirt', bark: '*🪵 Bark armour', rags: '*🍂 Torn rags' }) },
  { key: 'pattern', label: 'Pattern', type: 'pick', of: list({ plain: '⬜ Plain', stripes: '🦓 Stripes', spots: '🔵 Spots', star: '⭐ Star', buttons: '🔘 Buttons', veins: '*🩸 Glowing veins', bones: '*🦴 Bones', glitch: '#📺 Glitch' }) },
  { key: 'back', label: 'Back', type: 'pick', of: list({ cape: '🦸 Cape', angel: '👼 Angel wings', bat: '🦇 Bat wings', jet: '🚀 Jetpack', bag: '🎒 Backpack', tendrils: '*🌿 Tendrils', bone: '*🦴 Bone wings', pixel: '#👾 Pixel wings' }) },
  { key: 'color', label: 'Main colour', type: 'color', of: COLORS }, { key: 'color2', label: 'Second colour', type: 'color', of: COLORS }, { key: 'skin', label: 'Skin', type: 'color', of: SKINS },
  { title: 'Weapon' }, { key: 'weapon', label: 'What is it?', type: 'pick', of: WEAPONS }, { key: 'made', label: 'Made of', type: 'pick', of: MADE_OF }, { key: 'power', label: 'Magic', type: 'pick', of: POWERS },
  { title: 'Numbers' }, { key: 'health', label: '❤️ Health', type: 'slide', from: 10, to: 500, by: 10 }, { key: 'strength', label: '💪 Strength', type: 'slide', from: 1, to: 60 }, { key: 'speed', label: '👟 Speed', type: 'slide', from: 50, to: 200, by: 10, unit: '%' }, { key: 'tough', label: '🧱 Toughness', type: 'slide', from: 0, to: 15 },
  { title: 'Special powers' },
  { key: 'item', label: 'Special item', type: 'pick', of: { snowball: { icon: '❄️', name: 'Magic Snowball' }, heart: { icon: '💖', name: 'Heart' }, shield: { icon: '🌟', name: 'Star Shield' }, bomb: { icon: '🍬', name: 'Bomb' }, boomerang: { icon: '🪃', name: 'Boomerang' }, treesword: { icon: '🎄', name: 'Tree Sword' } } },
  { key: 'spells', label: '🔮 Magic spells', type: 'many', of: Object.fromEntries(Object.entries(SPELLS).map(([k, o]) => [k, { icon: o.icon, name: o.name, text: `${o.text}. ${o.mana} mana` }])), least: 0, most: 6 }, { key: 'mana', label: '🔮 Mana for the spells', type: 'slide', from: 50, to: 300, by: 10 },
  { key: 'gift', label: 'Talent', type: 'pick', of: { plain: { icon: '➖', name: 'None' }, reindeer: { icon: '🦌', name: 'Dash', text: 'Press USE' }, guardian: { icon: '👑', name: 'Gold shield', text: 'Stops one hit' }, snowman: { icon: '⛄', name: 'Frosty', text: 'Freezes who hurts you' }, explorer: { icon: '🧣', name: 'Snow boots', text: 'No slipping' } } },
  { key: 'friend', label: 'Snowman friend', type: 'pick', of: { no: { icon: '➖', name: 'No' }, yes: { icon: '⛄', name: 'Yes please' } } },
];
export const MONSTER = [
  { title: 'Looks' }, { key: 'name', label: 'Name', type: 'name' }, ...LOOK, { key: 'size', label: '📏 Size', type: 'slide', from: 50, to: 200, by: 10, unit: '%' },
  { title: 'Numbers' }, { key: 'health', label: '❤️ Health', type: 'slide', from: 5, to: 300, by: 5 }, { key: 'strength', label: '💪 Strength', type: 'slide', from: 1, to: 50 }, { key: 'speed', label: '👟 Speed', type: 'slide', from: 1, to: 10 },
  { title: 'What it does' }, { key: 'move', label: 'How it moves', type: 'pick', of: MOVES }, { key: 'attacks', label: 'Attacks (up to 3)', type: 'many', of: ATTACKS, least: 1, most: 3 }, { key: 'talents', label: 'Talents (up to 3)', type: 'many', of: TALENTS, least: 0, most: 3 },
  { key: 'drops', label: 'What it leaves behind', type: 'pick', of: { some: { icon: '🎲', name: 'Sometimes a heart' }, none: { icon: '➖', name: 'Nothing' }, heart: { icon: '💖', name: 'A heart' }, star: { icon: '⭐', name: 'A star' }, item: { icon: '✨', name: 'A special item' }, lots: { icon: '🎉', name: 'Lots!' } } },
];
// ----------------------------------------------------------------- robots ---
// For Robot Wars. Everybody has the same number of points to share out, so a fight is always fair. wait = how many seconds until it works again.
export const GADGETS = {
  shield: { icon: '🛡️', name: 'Shield', text: 'Nothing hurts for 2 seconds', wait: 10 },
  boost: { icon: '🚀', name: 'Rocket boost', text: 'Very fast for 3 seconds', wait: 9 },
  dash: { icon: '💨', name: 'Dash', text: 'Jumps out of the way', wait: 4 },
  repair: { icon: '🔧', name: 'Repair', text: 'Mends some health', wait: 14 },
  teleport: { icon: '✨', name: 'Teleport', text: 'Pops up behind the other one', wait: 8 },
  magnet: { icon: '🧲', name: 'Magnet', text: 'Pulls the other one close', wait: 8 },
  freeze: { icon: '❄️', name: 'Freeze', text: 'Stops the other one, if it is near', wait: 12 },
};
export const POINTS = 15, ROBOT = [
  { title: 'Looks' }, { key: 'name', label: 'Name', type: 'name' }, ...LOOK, { key: 'size', label: '📏 Size', type: 'slide', from: 80, to: 130, by: 10, unit: '%' },
  { title: 'Points' }, { key: 'health', label: '❤️ Health', type: 'slide', from: 1, to: 10, share: POINTS }, { key: 'strength', label: '💪 Strength', type: 'slide', from: 1, to: 10, share: POINTS }, { key: 'speed', label: '👟 Speed', type: 'slide', from: 1, to: 10, share: POINTS },
  { title: 'What it can do' }, { key: 'attacks', label: 'Attacks (up to 3)', type: 'many', of: ATTACKS, least: 1, most: 3 }, { key: 'gadgets', label: 'Gadgets (up to 2). Your code says when!', type: 'many', of: GADGETS, least: 1, most: 2 }, { key: 'move', label: 'How it moves', type: 'pick', of: Object.fromEntries(Object.entries(MOVES).filter(([k]) => ['chase', 'zigzag', 'hop'].includes(k))) },
];
// The points, as a monster has them.
export const asMonster = d => ({ ...d, health: 60 + d.health * 24, strength: Math.round(4 + d.strength * 1.6), talents: [], drops: 'none' });
export const pointsLeft = d => ROBOT.filter(f => f.share).reduce((n, f) => n - d[f.key], POINTS);
export const BOSS = [
  { title: 'Looks' }, { key: 'name', label: 'Name', type: 'name' }, ...LOOK, { key: 'size', label: '📏 Size', type: 'slide', from: 100, to: 200, by: 10, unit: '%' },
  { title: 'Numbers' }, { key: 'health', label: '❤️ Health', type: 'slide', from: 50, to: 2000, by: 50 }, { key: 'strength', label: '💪 Strength', type: 'slide', from: 1, to: 60 }, { key: 'speed', label: '👟 Speed', type: 'slide', from: 1, to: 10 },
  { title: 'What it does' }, { key: 'attacks', label: 'Attacks (up to 6)', type: 'many', of: BOSS_ATTACKS, least: 1, most: 6 },
  { key: 'angry', label: 'At half health...', type: 'pick', of: { no: { icon: '😐', name: 'Nothing' }, fast: { icon: '😡', name: 'Gets furious', text: 'Quicker' }, hat: { icon: '🎅', name: 'Finds a Santa hat', text: 'Quicker, and throws presents' }, dark: { icon: '🌑', name: 'Turns dark', text: 'Roots and moonbeams', dark: true } } },
];
export const THEME_LIST = { workshop: { icon: '🧸', name: 'Workshop' }, barracks: { icon: '🥁', name: 'Barracks' }, snow: { icon: '❄️', name: 'Snow' }, forest: { icon: '🌲', name: 'Forest' }, fortress: { icon: '🏰', name: 'Fortress' }, tangle: { icon: '🌀', name: 'Dark wood', dark: true }, deep: { icon: '🩸', name: 'Rotten den', dark: true }, whisper: { icon: '🌙', name: 'Night hall', dark: true }, glitch: { icon: '👾', name: 'Glitch world', glitch: true }, cyber: { icon: '💻', name: 'Inside the computer', glitch: true }, robot: { icon: '🤖', name: 'Robot hall', glitch: true }, socks: { icon: '🧦', name: 'Sock factory', glitch: true }, office: { icon: '🗃️', name: 'Office', glitch: true }, arcade: { icon: '🕹️', name: 'Arcade', glitch: true }, over: { icon: '📺', name: 'Game over', glitch: true }, mercado: { icon: '⭐', name: 'Spanish market' }, fiesta: { icon: '🪅', name: 'Fiesta' }, bosque: { icon: '🪵', name: 'Log forest' }, desierto: { icon: '🐪', name: 'Desert' }, palacio: { icon: '🕛', name: 'Midnight palace' }, kitchen: { icon: '🥧', name: 'Gravy kitchen' }, roastery: { icon: '🥔', name: 'Potato mountain' }, fort: { icon: '🐷', name: 'Blanket fort' }, garden: { icon: '🥬', name: 'Sprout garden' }, pudding: { icon: '🍮', name: 'Pudding palace' }, caves: { icon: '👺', name: 'Goblin caves' }, treasure: { icon: '🧰', name: 'Treasure room' }, eyes: { icon: '👁️', name: 'Hall of eyes' }, crypt: { icon: '🐙', name: 'Crypt' }, table: { icon: '🎲', name: 'Giant game table' }, library: { icon: '📚', name: 'Lich\'s library' }, lair: { icon: '🐉', name: 'Dragon\'s lair' }, tavern: { icon: '🍺', name: 'Cosy inn' }, school: { icon: '✏️', name: 'Number school' }, numbermarket: { icon: '⚖️', name: 'Number market' }, highlands: { icon: '📐', name: 'Crooked hills' }, casino: { icon: '🎰', name: 'Casino' }, logic: { icon: '♟️', name: 'Chess castle' } };
export const SIZES = { normal: { icon: '🏠', name: 'Normal', at: [15, 11] }, big: { icon: '🏛️', name: 'Big', at: [21, 15] }, huge: { icon: '🏟️', name: 'Huge', at: [27, 17] } };      // normal is as big as the rooms in the story: never smaller
export const LEVEL = [
  { title: 'The place' }, { key: 'name', label: 'Name', type: 'name' }, { key: 'theme', label: 'Where is it?', type: 'pick', of: THEME_LIST }, { key: 'size', label: 'Rooms are...', type: 'pick', of: SIZES },
  { key: 'danger', label: 'Extra danger', type: 'pick', of: { none: { icon: '➖', name: 'None' }, icicle: { icon: '🧊', name: 'Falling icicles' }, tendril: { icon: '🌱', name: 'Grabby roots', dark: true }, blocks: { icon: '🟨', name: 'Falling blocks', glitch: true } } },
  { key: 'getUps', label: '💫 Get-ups (playing alone)', type: 'slide', from: 0, to: 5 }, { key: 'cards', label: 'Level-up cards', type: 'pick', of: { yes: { icon: '🃏', name: 'Yes' }, no: { icon: '➖', name: 'No' } } },
];
export const LAYOUTS = list({ open: '⬜ Open', posts: '🔳 Rows', ring: '⭕ Ring', walls: '🧱 Little walls', ice: '🧊 Ice rink', river: '🌊 Frozen river' });
// The things you can put in a room. They are drawn in themes.js.
export const THINGS = list({ fir: '🎄 Fir trees', snowfir: '🌲 Snowy trees', gifts: '🎁 Presents', cane: '🍭 Candy canes', blocks: '🧸 Toy blocks', shelf: '🗄️ Toy shelves', machine: '⚙️ Machines', drum: '🥁 Drums', bunk: '🛏️ Bunk beds', target: '🎯 Targets', ice: '🧊 Ice blocks', crystal: '💎 Crystals', penguin: '🐧 Penguins', rock: '🪨 Rocks', stump: '🪵 Tree stumps', lamp: '💡 Lamps', bauble: '🔴 Giant baubles', dead: '*🪾 Dead trees', knot: '*🪢 Root knots', shroom: '*🍄 Glowing mushrooms', bramble: '*🌿 Brambles', pod: '*🥚 Creepy pods', rot: '*🪵 Rotten stumps', computer: '#💻 Computers', pixels: '#👾 Loose pixels', pixeltree: '#🌲 Pixel trees', error: '#⚠️ Error signs', screens: '#🖥️ Screens', gears: '#⚙️ Giant gears', socks: '#🧦 Heaps of socks', laundry: '#🧺 Laundry baskets', washing: '#🌀 Washing machines', sockline: '#🧦 Washing lines', desk: '#🗃️ Desks', arcade: '#🕹️ Arcade machines', stall: '🎪 Market stalls', pot: '🪴 Flower pots', orange: '🍊 Orange trees', papel: '🎏 Paper flags', guitar: '🎸 Guitars', logs: '🪵 Logs', cactus: '🌵 Cactuses', palm: '🌴 Palm trees', column: '🏛️ Columns', tapas: '🫒 Little tables', pan: '🍳 Giant pans', cooker: '♨️ Cookers', tatties: '🥔 Potato sacks', fork: '🍴 Giant forks', pillows: '🛏️ Pillows', quilt: '🥓 Bacon blankets', veg: '🥬 Vegetables', stalk: '🥦 Sprout stalks', cake: '🍮 Puddings', tallcake: '🎂 Tall cakes', spike: '🪨 Stone spikes', torch: '🔥 Torches', mushrooms: '🍄 Cave mushrooms', gold: '💰 Heaps of gold', armour: '🛡️ Suits of armour', eyepost: '👁️ Eyes on posts', grave: '🪦 Graves', candles: '🕯️ Candles', die: '🎲 Giant dice', pencil: '✏️ Giant pencils', books: '📚 Books', keg: '🛢️ Barrels', inntable: '🍺 Inn tables', fireplace: '🔥 Fireplaces', bignumber: '🔢 Big numbers', abacus: '🧮 Counting frames', counters: '🟡 Counters', weights: '⚖️ Weights', protractor: '📐 Protractors', pyramid: '🔺 Pyramids', chips: '🎰 Casino chips', slots: '🎰 Fruit machines', bigcard: '🃏 Giant cards', chessman: '♟️ Chess pieces', chesspawn: '♟️ Chess pawns' });
// What can be in a treasure chest. "up" makes you stronger until the end of the level.
export const LOOT = { hearts: ['heart', 'heart'], stars: ['star'], item: ['item'], snowball: ['item:snowball'], bomb: ['item:bomb'], boomerang: ['item:boomerang'], shield: ['item:shield'], heartitem: ['item:heart'], treesword: ['item:treesword'], friend: ['friend'], bigheart: ['up:heart'], strong: ['up:sword'], tough: ['up:tough'], feast: ['heart', 'item', 'star'], spell: ['spell'] };
const TREASURE = list({ none: '➖ Nothing', hearts: '💖 Hearts', stars: '⭐ Stars', item: '🎲 Any special item', snowball: '❄️ Magic Snowball', bomb: '🍬 Bomb', boomerang: '🪃 Boomerang', shield: '🌟 Star Shield', heartitem: '💝 Christmas Heart', treesword: '🎄 Tree Sword', friend: '⛄ Snowman friend', bigheart: '❤️ Bigger heart', strong: '💪 Stronger weapon', tough: '🧱 Tougher elf', feast: '🎉 A feast!', spell: '🔮 A new spell' });
const SPACE = [{ key: 'look', label: 'This room looks like', type: 'pick', of: { same: { icon: '🟰', name: 'The rest' }, ...THEME_LIST } }, { key: 'layout', label: 'Shape', type: 'pick', of: LAYOUTS }, { key: 'things', label: 'Things in the room (up to 5)', type: 'many', of: THINGS, least: 0, most: 5 }, { key: 'amount', label: '🌳 How many more', type: 'slide', from: 0, to: 24 }];
export const ROOM = [...SPACE, { key: 'chest', label: 'Treasure chest, there from the start', type: 'pick', of: { ...TREASURE, trick: { icon: '😈', name: 'A trick! It bites', dark: true } } }, { key: 'prize', label: 'Prize when the room is clear', type: 'pick', of: TREASURE }], BOSS_ROOM = SPACE;
export const ROOM_1 = { look: 'same', layout: 'open', things: [], amount: 2, chest: 'none', prize: 'hearts' };
export const LIMITS = { heroes: 12, pets: 20, monsters: 99, bosses: 99, robots: 30, levels: 99, rooms: 20, inRoom: 20 };

// ------------------------------------------------------------------ pets ---
// says = what you read when you stroke it, and noise = what you hear.
export const ANIMALS = {
  cat: { icon: '🐱', name: 'Cat', says: ['Prrr...', 'Prrrrrr!', 'Meow!', 'Mrrp?'], noise: 'purr' }, dog: { icon: '🐶', name: 'Dog', says: ['Woof!', 'Wag wag wag!', 'Again! Again!'], noise: 'bark' }, bunny: { icon: '🐰', name: 'Bunny', says: ['Sniff sniff!', 'Boing!', 'Squeak!'], noise: 'chirp' },
  fox: { icon: '🦊', name: 'Fox', says: ['Yip yip!', 'Prrr-yip!', 'Hee hee!'], noise: 'chirp' }, penguin: { icon: '🐧', name: 'Penguin', says: ['Honk!', 'Flap flap!', 'Brrr-happy!'], noise: 'chirp' }, deer: { icon: '🦌', name: 'Baby reindeer', says: ['Snuffle...', 'Jingle!', 'Hoof bump!'], noise: 'bells' }, dragon: { icon: '🐲', name: 'Baby dragon', says: ['Rrrr-purr!', 'Puff!', '*tiny roar*'], noise: 'growl' },
};
export const PETS = [
  { title: 'Looks' }, { key: 'name', label: 'Name', type: 'name' }, { key: 'animal', label: 'What is it?', type: 'pick', of: ANIMALS },
  { key: 'wears', label: 'Hat', type: 'pick', of: list({ none: '➖ No hat', santa: '🎅 Santa hat', elf: '🧝 Elf hat', crown: '👑 Crown', party: '🥳 Party hat', top: '🎩 Top hat', antlers: '🦌 Antlers', witch: '🧙 Wizard hat', bow: '🎀 Bow' }) },
  { key: 'neck', label: 'Round its neck', type: 'pick', of: list({ none: '➖ Nothing', bell: '🔔 Bell', scarf: '🧣 Scarf', lights: '🎄 Fairy lights' }) },
  { key: 'color', label: 'Colour', type: 'color', of: [...COLORS, ...SKINS.filter(c => !COLORS.includes(c))] }, { key: 'color2', label: 'Second colour', type: 'color', of: [...COLORS, ...SKINS.filter(c => !COLORS.includes(c))] }, { key: 'size', label: '📏 Size', type: 'slide', from: 50, to: 250, by: 10, unit: '%' },
  { title: 'Numbers' }, { key: 'strength', label: '💪 Strength', type: 'slide', from: 0, to: 100 }, { key: 'quick', label: '⚡ How quickly it attacks', type: 'slide', from: 1, to: 10 }, { key: 'speed', label: '👟 Speed', type: 'slide', from: 1, to: 10 },
  { title: 'What it does' }, { key: 'attack', label: 'Attack', type: 'pick', of: { paws: { icon: '🐾', name: 'Pounce' }, snowball: { icon: '❄️', name: 'Throws snowballs' }, star: { icon: '⭐', name: 'Shoots stars' }, flame: { icon: '🔥', name: 'Breathes fire' } } }, { key: 'power', label: 'Magic', type: 'pick', of: POWERS },
];
export const PET_1 = { name: 'Mittens', animal: 'cat', wears: 'santa', neck: 'bell', color: 0xff8a1f, color2: 0xf6fbff, size: 100, strength: 3, quick: 2, speed: 6, attack: 'paws', power: 'none' };

// ------------------------------------------------------ names and surprises ---
export const pick = L => L[Math.floor(Math.random() * L.length)];
const FIRST = ['Slimy', 'Grumpy', 'Wobbly', 'Captain', 'Hairy', 'Sir', 'Stinky', 'Tiny', 'Mega', 'Spooky', 'Jolly', 'Soggy', 'Crunchy', 'Doctor', 'Sneaky', 'Bouncy'], LAST = ['Bob', 'Fang', 'Pickle', 'Gloop', 'Sprout', 'Chomp', 'Noodle', 'Bauble', 'Crumb', 'Wiggles', 'Turnip', 'Snot', 'Pudding', 'Claw', 'Mittens', 'Boom'], PLACES = ['Cave', 'Castle', 'Kingdom', 'Dungeon', 'Party', 'Swamp', 'Factory', 'Maze'];
export const someName = kind => ['hero', 'pet'].includes(kind) ? pick(LAST) : kind === 'level' ? `${pick(FIRST)} ${pick(PLACES)}` : `${pick(FIRST)} ${pick(LAST)}`;
const round = (f, v) => Math.max(f.from, Math.min(f.to, Math.round(v / (f.by || 1)) * (f.by || 1)));
// Make sure a design has a sensible answer to every question, whatever was saved.
export function clean(form, d, base) {
  const out = { ...(d?.id ? { id: String(d.id) } : {}) };
  for (const f of form) { if (!f.key) continue; const v = d?.[f.key], or = base[f.key];
    if (f.type === 'name') out[f.key] = typeof v === 'string' && v.trim() ? v.slice(0, 18) : or;
    if (f.type === 'pick') out[f.key] = Object.hasOwn(f.of, v) ? v : or;
    if (f.type === 'color') out[f.key] = f.of.includes(v) ? v : or;
    if (f.type === 'slide') out[f.key] = Number.isFinite(v) ? round(f, v) : or;
    if (f.type === 'many') { const L = Array.isArray(v) ? [...new Set(v)].filter(q => Object.hasOwn(f.of, q)).slice(0, f.most) : or; out[f.key] = L.length >= f.least ? L : or; }
  }
  const S = form.filter(f => f.share); if (S.length) while (S.reduce((n, f) => n + out[f.key], 0) > S[0].share) out[S.reduce((a, b) => (out[b.key] > out[a.key] ? b : a)).key]--;             // too many points
  return out;
}
// Surprise me! Anything goes for looks, but the numbers stay somewhere in the lower part, so you can win.
export function surprise(form, d, kind) {
  const out = { ...d }; for (const f of form) { if (!f.key) continue;
    if (f.type === 'name') out[f.key] = someName(kind); if (f.type === 'pick') out[f.key] = pick(Object.keys(f.of).filter(() => true)); if (f.type === 'color') out[f.key] = pick(f.of);
    if (f.type === 'slide') { const [a, b] = { hero: { health: [80, 220], strength: [8, 22], speed: [80, 150], tough: [0, 4], mana: [80, 160] }, pet: { size: [70, 150], strength: [1, 6], quick: [1, 4], speed: [4, 8] }, monster: { size: [60, 160], health: [15, 90], strength: [3, 14], speed: [2, 7] }, robot: { size: [80, 130], health: [1, 10], strength: [1, 10], speed: [1, 10] }, boss: { size: [110, 180], health: [150, 600], strength: [6, 18], speed: [3, 7] }, level: { getUps: [1, 4], amount: [0, 12] } }[kind][f.key]; out[f.key] = round(f, a + Math.random() * (b - a)); }
    if (f.type === 'many') { const n = f.least + Math.floor(Math.random() * (Math.min(f.most, kind === 'boss' ? 5 : 2) - f.least + 1)), L = Object.keys(f.of).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); out[f.key] = L.slice(0, Math.max(n, kind === 'boss' ? 3 : n)); }
  } return kind === 'robot' ? { ...out, ...clean(form, out, d) } : out;
}

// ---------------------------------------------------------- to begin with ---
export const HERO_1 = { name: 'Pip', hat: 'hood', face: 'smile', coat: 'tunic', pattern: 'buttons', back: 'cape', color: 0xff8a1f, color2: 0x1f9a4c, skin: 0xffd2ad, weapon: 'sword', made: 'candy', power: 'none', health: 100, strength: 10, speed: 100, tough: 0, item: 'snowball', gift: 'plain', friend: 'no', spells: [], mana: 100 };
const BASE_LOOK = { body: 'round', head: 'none', eyes: 'two', mouth: 'smile', top: 'none', arms: 'hands', legs: 'feet', back: 'none', skin: 'plain', color: 0x7ed957, color2: 0x1f9a4c };
export const MONSTER_1 = { ...BASE_LOOK, name: 'Monster', size: 100, health: 30, strength: 6, speed: 4, move: 'chase', attacks: ['bite'], talents: [], drops: 'some' };
export const BOSS_1 = { ...BASE_LOOK, name: 'Boss', size: 140, health: 300, strength: 10, speed: 4, attacks: ['smash', 'stomp', 'charge'], angry: 'fast' };
export const ROBOT_1 = { ...BASE_LOOK, name: 'Robot', body: 'box', head: 'cube', eyes: 'slits', mouth: 'teeth', legs: 'wheels', color: 0x8a8a99, color2: 0xffc93c, size: 100, health: 5, strength: 5, speed: 5, move: 'chase', attacks: ['bite'], gadgets: ['shield'] };
export const LEVEL_1 = { name: 'My level', theme: 'snow', size: 'normal', danger: 'none', getUps: 2, cards: 'yes' };
export const STARTER = {
  heroes: [HERO_1, { ...HERO_1, name: 'Pom', color: 0x2f6bff, color2: 0x8a4fd1, hat: 'witch', back: 'angel', weapon: 'wand', made: 'star', power: 'zap' }],
  pets: [{ ...PET_1, id: 'p1' }, { ...PET_1, id: 'p2', name: 'Pudding', animal: 'penguin', wears: 'elf', neck: 'scarf', color: 0x2f6bff, attack: 'snowball' }],
  monsters: [
    { ...MONSTER_1, id: 'm1', name: 'Slimy Bob', eyes: 'three', mouth: 'teeth', arms: 'none', legs: 'slime', skin: 'warts', move: 'hop', talents: ['splits'] },
    { ...MONSTER_1, id: 'm2', name: 'Mega Spider', body: 'bug', eyes: 'many', mouth: 'fangs', arms: 'none', legs: 'spider', skin: 'stripes', color: 0x3a3244, color2: 0xe2273b, health: 45, strength: 8, speed: 5, attacks: ['pounce', 'bite'] },
    { ...MONSTER_1, id: 'm3', name: 'Sir Pumpkin', body: 'ghost', head: 'pumpkin', eyes: 'slits', mouth: 'teeth', top: 'crown', arms: 'claws', legs: 'float', color: 0xffffff, color2: 0xff8a1f, health: 25, strength: 6, speed: 4, move: 'circle', attacks: ['present', 'bounce'] },
    { ...MONSTER_1, id: 'm4', name: 'Rootling', body: 'knot', eyes: 'pits', mouth: 'maw', top: 'twigs', arms: 'thorns', legs: 'roots', skin: 'veins', color: 0x5a3f6b, color2: 0xb3202f, health: 35, strength: 7, speed: 4, attacks: ['bite', 'tendril'], talents: ['undead'] },
    { ...MONSTER_1, id: 'm5', name: 'Moonface', body: 'shade', head: 'moon', eyes: 'one', mouth: 'stitched', top: 'candles', arms: 'bone', legs: 'float', back: 'tendrils', color: 0x3a2454, color2: 0x5cffd8, health: 28, strength: 6, speed: 4, move: 'blink', attacks: ['dizzy', 'spores'] },
  ],
  bosses: [{ ...BOSS_1, id: 'b1', name: 'King Chomp', head: 'long', eyes: 'slits', mouth: 'teeth', top: 'horns', arms: 'claws', back: 'spikes', skin: 'spots', color: 0x8a4fd1, color2: 0xffc93c, size: 150, attacks: ['smash', 'charge', 'presents', 'leap'], angry: 'hat' }, { ...BOSS_1, id: 'b2', name: 'Old Thornmouth', body: 'knot', head: 'plant', eyes: 'stalks', mouth: 'none', top: 'none', arms: 'thorns', legs: 'roots', back: 'shrooms', skin: 'veins', color: 0x3f4a34, color2: 0xb3202f, size: 160, health: 400, attacks: ['smash', 'roots', 'spores', 'dig', 'helpers'], angry: 'dark' }],
  // start = the ready-made program they begin with, in brain.js
  robots: [
    { ...ROBOT_1, id: 'r1', name: 'Captain Crunch', arms: 'claws', top: 'horns', color: 0xe2273b, health: 6, strength: 6, speed: 3, attacks: ['bite', 'spin'], gadgets: ['shield', 'boost'], start: '🥊 Brawler' },
    { ...ROBOT_1, id: 'r2', name: 'Snow Plough', body: 'snow', head: 'screen', top: 'antenna', color: 0x9fe0ff, color2: 0x2f6bff, health: 5, strength: 5, speed: 5, attacks: ['snowball', 'arrows'], gadgets: ['dash', 'freeze'], start: '🏹 Sniper' },
    { ...ROBOT_1, id: 'r3', name: 'Zippy', body: 'round', head: 'none', eyes: 'one', arms: 'none', color: 0xffc93c, color2: 0x1f9a4c, size: 80, health: 3, strength: 4, speed: 8, attacks: ['pounce', 'bite'], gadgets: ['dash', 'teleport'], start: '⚡ Hit and run' },
    { ...ROBOT_1, id: 'r4', name: 'Boom Box', body: 'tall', top: 'candles', arms: 'hands', legs: 'feet', color: 0x8a4fd1, color2: 0xff8a1f, health: 5, strength: 5, speed: 5, attacks: ['present', 'coal'], gadgets: ['magnet', 'repair'], start: '🦊 Clever' },
  ], corners: { red: 'x0', blue: 'x1' },
  levels: [
    { ...LEVEL_1, id: 'l1', name: 'Wobbly Kingdom', boss: 'b1', bossRoom: { ...ROOM_1, things: ['crystal', 'cane'], amount: 4 }, rooms: [{ ...ROOM_1, things: ['snowfir', 'penguin'], amount: 6, monsters: { m1: 3 } }, { ...ROOM_1, layout: 'posts', things: ['crystal'], chest: 'bomb', monsters: { m2: 2, m3: 1 } }, { ...ROOM_1, layout: 'river', things: ['gifts', 'snowfir'], amount: 8, chest: 'bigheart', monsters: { m1: 2, m2: 1, m3: 2 } }] },
    { ...LEVEL_1, id: 'l2', name: 'The Rotten Wood', theme: 'tangle', boss: 'b2', bossRoom: { ...ROOM_1, look: 'deep', things: ['pod', 'dead'], amount: 5 }, rooms: [{ ...ROOM_1, things: ['dead', 'shroom'], amount: 8, monsters: { m4: 3 } }, { ...ROOM_1, look: 'deep', layout: 'ring', things: ['bramble', 'pod'], chest: 'trick', prize: 'item', monsters: { m4: 2, m5: 2 } }, { ...ROOM_1, look: 'whisper', layout: 'walls', things: ['knot', 'shroom'], amount: 5, chest: 'strong', monsters: { m4: 2, m5: 3 } }] },
  ],
};

// The baddies and bosses from the main game. You can put them in a level as they are, but you cannot change them.
const NAMES = { plus: 'Cross Plus', minus: 'Flying Minus', multiply: 'Times Sign', timeslet: 'Little Times', divide: 'Divide Sign', nine: 'Hungry Nine', setsquare: 'Set Square', compass: 'Spinning Compass', chip: 'Rolling Chip', cardman: 'Card Guard', joker: 'Joker', pawn: 'Pawn', knave: 'Two-Faced Knave', yorkie: 'Yorkshire Pudding', gravyBlob: 'Gravy Blob', spud: 'Rolling Roastie', carrot: 'Cross Carrot', piglet: 'Pig in a Blanket', cracker: 'Christmas Cracker', sprout: 'Big Sprout', sproutlet: 'Baby Sprout', parsnip: 'Posh Parsnip', custard: 'Custard Jug', mincepie: 'Mince Pie', goblin: 'Goblin', goblinSling: 'Slingshot Goblin', mimic: 'Mimic', jelly: 'Gelatinous Cube', jellyBit: 'Bit of Cube', lich: 'Lich', owlbear: 'Owlbear', redDragon: 'Young Red Dragon', soulgem: 'Soul Jewel', eyebat: 'Flying Eye', skeleton: 'Skeleton', hoodie: 'Cultist Gnome', cavebat: 'Cave Bat', diceling: 'Cross Die', figurine: 'Little Knight', churro: 'Rolling Churro', turroncito: 'Cross Turrón', castanuela: 'Castanet', pinata: 'Piñata', caramelo: 'Little Sweet', abanico: 'Fan Dancer', tioncito: 'Present Log', cactus: 'Santa Cactus', camellito: 'Spitting Camel', racimo: 'Bunch of Grapes', uvita: 'Cross Grape', campanita: 'Angry Bell', santaSwing: 'Grumpy Santa', santaThrow: 'Present Santa', elfSword: 'Sword Elf', elfBow: 'Bow Elf', elfBauble: 'Bauble Elf', splitSanta: 'Splitting Santa', miniSanta: 'Mini Santa', snowThrow: 'Snowball Snowman', snowIce: 'Icy Snowman', snowShield: 'Shield Snowman', treeBauble: 'Bauble Tree', treeStar: 'Star Tree', treeSpin: 'Spinning Tree', giftHop: 'Hopping Present', crossCard: 'Cross Card', thornpup: 'Thornpup', thornhound: 'Thornhound', sporecap: 'Sporecap', dreamling: 'Dreamling', robotElf: 'Robot Elf', sockBot: 'Sock Robot', loader: 'Loading Wheel', bug: 'Computer Bug', miniBug: 'Mini Bug', popup: 'Pop-up', lagGhost: 'Lag Ghost', cursor: 'Mouse Pointer', invader: 'Invader', snake: 'The Snake' };
const DARK = ['thornpup', 'thornhound', 'sporecap', 'dreamling', 'gnarlwick', 'mamaBramble', 'nightwhisper', 'krampus'];
const GLITCHY = ['robotElf', 'sockBot', 'loader', 'bug', 'miniBug', 'popup', 'lagGhost', 'cursor', 'invader', 'snake', 'foreman', 'washer', 'santa2', 'kingPixel', 'gameOver'];
const SPANISH = ['churro', 'turroncito', 'castanuela', 'pinata', 'caramelo', 'abanico', 'tioncito', 'cactus', 'camellito', 'racimo', 'uvita', 'campanita', 'donTurron', 'granPinata', 'granTio', 'reyCamello', 'medianoche'];
const DINNER = ['yorkie', 'gravyBlob', 'spud', 'carrot', 'piglet', 'cracker', 'sprout', 'sproutlet', 'parsnip', 'custard', 'mincepie', 'gravyBoat', 'kingEdward', 'bigPig', 'brusselMuscle', 'baronPudding'];
const DUNGEON = ['goblin', 'goblinSling', 'mimic', 'jelly', 'jellyBit', 'lich', 'owlbear', 'redDragon', 'soulgem', 'archlich', 'cinderclaw', 'eyebat', 'skeleton', 'hoodie', 'cavebat', 'diceling', 'figurine', 'goblinKing', 'megaMimic', 'beholder', 'demogorgon', 'dungeonSanta'];
const MATHS = ['plus', 'minus', 'multiply', 'timeslet', 'divide', 'nine', 'setsquare', 'compass', 'chip', 'cardman', 'joker', 'pawn', 'knave', 'bigX', 'exwhy', 'triangus', 'theHouse', 'infinity'];
const asIs = (L, name) => Object.entries(L).map(([id, o]) => ({ id, ready: id, dark: DARK.includes(id), glitch: GLITCHY.includes(id), spanish: SPANISH.includes(id), dinner: DINNER.includes(id), dungeon: DUNGEON.includes(id), maths: MATHS.includes(id), name: name(id, o), health: o.hp, strength: o.damage, speed: (o.speed - 0.8) / 0.4, talents: o.splits ? ['splits'] : [], angry: o.phases > 1 ? 'yes' : 'no' }));
export const GAME_MONSTERS = asIs(MINIONS, id => NAMES[id] || id), GAME_BOSSES = asIs(BOSSES, (id, o) => o.name);
export const allMonsters = designs => [...designs.monsters, ...GAME_MONSTERS], allBosses = designs => [...designs.bosses, ...GAME_BOSSES];

const petHelp = (designs, h) => { const p = designs.pets?.find(q => q.id === h.pet); return p ? p.strength * p.quick / 2.6 * 0.5 : 0; };
// How hard does it look? Works out how long each fight takes, and how much it would hurt.
// 0 to 5 chillies. It is only a guess: clever playing beats any number.
export function chillies(level, designs, players) {
  const heroes = designs.heroes.slice(0, players), dps = heroes.reduce((n, h) => { const w = WEAPONS[h.weapon], m = MADE_OF[h.made]; return n + petHelp(designs, h) + h.strength * w.damage * (m.damage || 1) / (0.5 * w.wait * (m.wait || 1)) * 0.4 * (h.power === 'none' ? 1.15 : 1.25); }, 0), life = heroes.reduce((n, h) => n + h.health * (0.6 + h.speed / 250), 0) * (players === 1 ? 1 + level.getUps * 0.5 : 1.8), tough = heroes.reduce((n, h) => n + h.tough, 0) / players;
  const hurt = s => Math.max(1, s - tough); let pain = 0;
  for (const r of level.rooms) { let hp = 0, hit = 0; for (const [id, n] of Object.entries(r.monsters)) { const m = allMonsters(designs).find(q => q.id === id); if (!m || !n) continue; hp += n * m.health * (m.talents.includes('splits') ? 1.6 : 1) * (m.talents.includes('shield') ? 1.3 : 1); hit += n ** 0.75 * hurt(m.strength) * (0.6 + m.speed / 12) * 0.13; } pain += hp / dps * hit * 0.6 - (hp ? 10 : 0); pain = Math.max(0, pain); }
  const b = allBosses(designs).find(q => q.id === level.boss); if (b) pain += b.health / dps * hurt(b.strength) * (0.6 + b.speed / 12) * 0.11 * (b.angry === 'no' ? 1 : 1.15);
  if (level.danger !== 'none') pain *= 1.2; const k = pain / life; return [0.2, 0.6, 1.2, 2.4, 4.8].filter(q => k > q).length;
}
export const HOW_HARD = ['Very easy', 'Easy', 'Just right', 'Hard', 'Very hard', 'Can anybody win this?'];
