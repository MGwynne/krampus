// "Which one did I hit?": one tiny lab, and many ways to remember whose health is whose.
// Three gingerbreads stand still, with 1, 2 and 3 hearts. A swings the cane. Every program here is whole: paste it into MakeCode and play.
import { img } from './art.mjs';
const VARS = { gingerbread: 'Sprite = null', monster: 'Sprite = null', swing: 'Sprite = null', bar: 'StatusBarSprite = null', hitBar: 'StatusBarSprite = null', boss: 'Sprite = null', nearest: 'Sprite = null', best: '= 0', far: '= 0', n: '= 0' };
const fn = (head, body) => `${head} {\n${body.trim().split('\n').map(l => '    ' + l).join('\n')}\n}`;
const event = (head, body) => fn(head, body) + ')';
export const HIT = 'sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite)';
const MAKE = `monster = sprites.create(${img('gingerbread').replace(/\n/g, '\n')}, SpriteKind.Enemy)\nmonster.setPosition(x, y)`;
const add = more => fn('function addMonster (x: number, y: number, hearts: number)', `${MAKE}\n${more}`.trim());
const GINGER = (more = '') => add(more).replace(/\bmonster\b/g, 'gingerbread');
const BAR = 'bar = statusbars.create(16, 3, StatusBarKind.EnemyHealth)\nbar.max = hearts\nbar.value = hearts\nbar.attachToSprite(monster)';
const ASK = who => `statusbars.getStatusBarAttachedTo(StatusBarKind.EnemyHealth, ${who})`;
const ZERO = event('statusbars.onZero(StatusBarKind.EnemyHealth, function (status)', 'sprites.destroy(status.spriteAttachedTo())\ninfo.changeScoreBy(10)');
const NOTE = 'sprites.setDataNumber(monster, "hp", hearts)';
const HURT = 'sprites.changeDataNumberBy(otherSprite, "hp", -1)\nif (sprites.readDataNumber(otherSprite, "hp") <= 0) {\n    sprites.destroy(otherSprite)\n    info.changeScoreBy(10)\n}';
const swing = (more = '', where = 'elf.x + 14, elf.y') => event('controller.A.onEvent(ControllerButtonEvent.Pressed, function ()', `swing = sprites.create(${img('swing')}, SpriteKind.Projectile)\nswing.setPosition(${where})\nswing.lifespan = 200${more ? '\n' + more : ''}`);
const START = `let elf = sprites.create(${img('elf')}, SpriteKind.Player)\nelf.setPosition(40, 60)\ncontroller.moveSprite(elf)\nscene.setBackgroundColor(13)\ninfo.setScore(0)`, TEAM = 'addMonster(110, 25, 1)\naddMonster(110, 60, 2)\naddMonster(110, 95, 3)';

// Each lab: its pieces, in the order they are written. draw: the pieces that are drawn as blocks. js: only for typing.
export const LABS = {
  last: { add: GINGER(), hit: event(HIT, 'sprites.destroy(sprite)\nsprites.destroy(gingerbread)'), draw: ['add', 'hit'] },
  lastFixed: { add: GINGER(), hit: event(HIT, 'sprites.destroy(sprite)\nsprites.destroy(otherSprite)'), draw: ['hit'] },
  newest: { add: GINGER(), chase: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'gingerbread.follow(elf, 30)'), draw: ['chase'] },
  everyone: { add: GINGER(), chase: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'for (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    value.follow(elf, 30)\n}'), draw: ['chase'] },
  birth: { add: GINGER('gingerbread.follow(elf, 30)'), draw: ['add'] },
  keep: { add: GINGER(), swing: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'boss.sayText("I am the 1st!", 1000)'), team: 'addMonster(110, 25, 1)\nboss = gingerbread\naddMonster(110, 60, 2)\naddMonster(110, 95, 3)', draw: ['team', 'swing'] },
  shared: { lists: 'let hp = 0', add: add('hp = hearts'), hit: event(HIT, 'sprites.destroy(sprite)\nhp += -1\nif (hp <= 0) {\n    sprites.destroy(otherSprite)\n}'), draw: ['add', 'hit'] },
  ouch: { add: add(''), hit: event(HIT, 'sprites.destroy(sprite)\notherSprite.sayText("Ouch!", 500)') },
  bar: { add: add(BAR), hit: event(HIT, `sprites.destroy(sprite)\n${ASK('otherSprite')}.value += -1`), zero: ZERO, draw: ['add', 'hit', 'zero'] },
  read: { add: add(BAR), hit: event(HIT, `sprites.destroy(sprite)\nhitBar = ${ASK('otherSprite')}\nhitBar.value += -1\nif (hitBar.value == 1) {\n    otherSprite.sayText("One more!", 500)\n    otherSprite.follow(elf, 20)\n}`), zero: ZERO, draw: ['hit'] },
  note: { add: add(NOTE), hit: event(HIT, `sprites.destroy(sprite)\n${HURT}`), draw: ['add', 'hit'] },
  lists: { lists: 'let team: Sprite[] = []\nlet hps: number[] = []', add: add('team.push(monster)\nhps.push(hearts)'), hit: event(HIT, 'sprites.destroy(sprite)\nn = team.indexOf(otherSprite)\nif (n >= 0) {\n    hps[n] = hps[n] - 1\n    if (hps[n] <= 0) {\n        team.removeAt(n)\n        hps.removeAt(n)\n        sprites.destroy(otherSprite)\n        info.changeScoreBy(10)\n    }\n}'), draw: ['add', 'hit'] },
  dict: { js: true, dict: 'let hp: { [id: string]: number } = {}', add: add('hp["m" + monster.id] = hearts'), hit: event(HIT, 'let key = "m" + otherSprite.id\nsprite.destroy()\nhp[key] -= 1\nif (hp[key] <= 0) {\n    otherSprite.destroy()\n    info.changeScoreBy(10)\n}') },
  data: { js: true, add: add('monster.data.hp = hearts\nmonster.data.friends = ["pie", "nutcracker"]'), hit: event(HIT, 'sprite.destroy()\notherSprite.data.hp -= 1\nif (otherSprite.data.hp <= 0) {\n    otherSprite.destroy()\n    info.changeScoreBy(10)\n}') },
  objects: { js: true, type: `class Monster {\n    sprite: Sprite\n    hp: number\n\n    constructor(x: number, y: number, hearts: number) {\n        this.hp = hearts\n        this.sprite = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)\n        this.sprite.setPosition(x, y)\n    }\n\n    hurt(power: number) {\n        this.hp -= power\n        if (this.hp <= 0) {\n            monsters.removeElement(this)\n            this.sprite.destroy()\n            info.changeScoreBy(10)\n        }\n    }\n}\n\nlet monsters: Monster[] = []`,
    hit: event(HIT, 'sprite.destroy()\nlet m = monsters.find(q => q.sprite == otherSprite)\nif (m) m.hurt(1)'), team: TEAM.replace(/addMonster\((.*)\)/g, 'monsters.push(new Monster($1))') },
  extend: { js: true, type: `class Monster extends Sprite {\n    hp: number\n\n    constructor(x: number, y: number, hearts: number) {\n        super(${img('gingerbread')})\n        game.currentScene().physicsEngine.addSprite(this)\n        this.setKind(SpriteKind.Enemy)\n        this.setPosition(x, y)\n        this.hp = hearts\n    }\n\n    hurt(power: number) {\n        this.hp -= power\n        if (this.hp <= 0) {\n            this.destroy()\n            info.changeScoreBy(10)\n        }\n    }\n}`,
    hit: event(HIT, 'sprite.destroy()\nlet m = otherSprite as Monster\nm.hurt(1)'), team: TEAM.replace(/addMonster\((.*)\)/g, 'new Monster($1)') },
  created: { add: add(''), born: event('sprites.onCreated(SpriteKind.Enemy, function (sprite)', 'bar = statusbars.create(16, 3, StatusBarKind.EnemyHealth)\nbar.max = 2\nbar.value = 2\nbar.attachToSprite(sprite)'), hit: event(HIT, `sprites.destroy(sprite)\n${ASK('otherSprite')}.value += -1`), zero: ZERO, draw: ['born'] },
  func: { add: add(BAR), hurt: fn('function hurt (who: Sprite, power: number)', `${ASK('who')}.value += 0 - power\nwho.sayText("Ouch!", 500)`), hit: event(HIT, 'sprites.destroy(sprite)\nhurt(otherSprite, 1)'), zero: ZERO, stomp: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'for (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    hurt(value, 2)\n}'), draw: ['hurt', 'hit', 'stomp'] },
  check: { add: add(BAR), swing: swing(`for (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    if (swing.overlapsWith(value)) {\n        ${ASK('value')}.value += -1\n    }\n}`), zero: ZERO, draw: ['swing'] },
  many: { add: add(NOTE), hit: event(HIT, HURT), draw: ['hit'] },
  pause: { add: add(NOTE), hit: event(HIT, `${HURT}\npause(500)`), draw: ['hit'] },
  until: { add: add(`${NOTE}\nsprites.setDataNumber(monster, "safe", 0)`), hit: event(HIT, `if (game.runtime() > sprites.readDataNumber(otherSprite, "safe")) {\n    sprites.setDataNumber(otherSprite, "safe", game.runtime() + 500)\n${HURT.replace(/^/gm, '    ')}\n}`), draw: ['add', 'hit'] },
  once: { lists: 'let alreadyHit: Sprite[] = []', add: add(NOTE), swing: swing('alreadyHit = []'), hit: event(HIT, `if (alreadyHit.indexOf(otherSprite) < 0) {\n    alreadyHit.push(otherSprite)\n${HURT.replace(/^/gm, '    ')}\n}`), draw: ['hit'] },
  power: { add: add(BAR), swing: swing('sprites.setDataNumber(swing, "power", 1)'), throw: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', `swing = sprites.createProjectileFromSprite(${img('snowball')}, elf, 100, 0)\nsprites.setDataNumber(swing, "power", 3)`), hit: event(HIT, `sprites.destroy(sprite)\n${ASK('otherSprite')}.value += 0 - sprites.readDataNumber(sprite, "power")`), zero: ZERO, draw: ['throw', 'hit'] },
  boss: { kinds: 'namespace SpriteKind {\n    export const Boss = SpriteKind.create()\n}\nnamespace StatusBarKind {\n    export const BossHealth = StatusBarKind.create()\n}', add: add(BAR), addBoss: fn('function addBoss ()', `boss = sprites.create(${img('nutcracker')}, SpriteKind.Boss)\nboss.setPosition(140, 60)\nbar = statusbars.create(40, 5, StatusBarKind.BossHealth)\nbar.max = 5\nbar.value = 5\nbar.attachToSprite(boss)`),
    hit: event(HIT, `sprites.destroy(sprite)\n${ASK('otherSprite')}.value += -1`), hitBoss: event(HIT.replace('SpriteKind.Enemy', 'SpriteKind.Boss'), `sprites.destroy(sprite)\n${ASK('otherSprite').replace('EnemyHealth', 'BossHealth')}.value += -1`), zero: ZERO, zeroBoss: event('statusbars.onZero(StatusBarKind.BossHealth, function (status)', 'sprites.destroy(status.spriteAttachedTo())\ninfo.changeScoreBy(100)'), team: `${TEAM}\naddBoss()`, draw: ['addBoss', 'hitBoss', 'zeroBoss'] },
  named: { add: add(''), hit: event(HIT, 'sprites.destroy(sprite)\nif (otherSprite == boss) {\n    otherSprite.sayText("Is that all?", 500)\n} else {\n    sprites.destroy(otherSprite)\n}'), team: `${TEAM}\nboss = monster`, draw: ['hit'] },
  everybody: { add: add(BAR), swing: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', `for (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    ${ASK('value')}.value += -1\n}`), zero: ZERO },
  // For the debugging chapter: programs that tell you what is in the variables.
  shout: { add: GINGER(), swing: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'gingerbread.sayText("Tag is here!", 1000)'), draw: ['swing'] },
  badge: { lists: 'let made = 0', add: add('made += 1\nsprites.setDataNumber(monster, "badge", made)\nmonster.sayText(convertToText(made))'), hit: event(HIT, 'sprites.destroy(sprite)\ngame.splash("I hit number " + sprites.readDataNumber(otherSprite, "badge"))'), draw: ['add', 'hit'] },
  talk: { add: add(NOTE), hit: event(HIT, `sprites.destroy(sprite)\nsprites.changeDataNumberBy(otherSprite, "hp", -1)\notherSprite.sayText("hp " + sprites.readDataNumber(otherSprite, "hp"), 1000)`), draw: ['hit'] },
  tally: { lists: 'let runs = 0', add: add(NOTE), swing: swing('runs = 0'), hit: event(HIT, 'runs += 1\ninfo.setScore(runs)'), draw: ['hit'] },
  near: { add: add(NOTE), find: fn('function findNearest ()', 'best = 9999\nfor (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    far = Math.abs(value.x - elf.x) + Math.abs(value.y - elf.y)\n    if (far < best) {\n        best = far\n        nearest = value\n    }\n}'), swing: event('controller.B.onEvent(ControllerButtonEvent.Pressed, function ()', 'findNearest()\nnearest.sayText("Me?", 500)'), draw: ['find', 'swing'] },
};
for (const l of Object.values(LABS)) { l.swing ??= swing(); l.start = START; l.team ??= TEAM; }
const NOT = ['js', 'draw', 'team', 'start'];
export const vars = code => Object.entries(VARS).filter(([v]) => new RegExp(`(?<![.\\w"])${v}\\b`).test(code.replace(/img`[^`]*`|"[^"]*"/g, ''))).map(([v, t]) => `let ${v}${t[0] === '=' ? ' ' : ': '}${t}`).join('\n');
export const lab = id => { const l = LABS[id], parts = [...Object.keys(l).filter(k => !NOT.includes(k)).map(k => l[k])], code = [...parts, l.start, l.team].join('\n'), first = l.kinds ? [parts.shift()] : []; return [...first, vars(code), ...parts, l.start, l.team].filter(Boolean).join('\n') + '\n'; };
// The two families of blocks, side by side: the ones that want a kind (a team), and the ones that want one sprite (a player).
const M = 'let mySprite: Sprite = null\nlet otherSprite: Sprite = null\nlet bar: StatusBarSprite = null\nlet list: Sprite[] = []';
export const SHEET = {
  'kind-events': { code: [event(HIT, ''), event('sprites.onCreated(SpriteKind.Enemy, function (sprite)', ''), event('sprites.onDestroyed(SpriteKind.Enemy, function (sprite)', ''), event('statusbars.onZero(StatusBarKind.EnemyHealth, function (status)', '')].join('\n') },
  'kind-does': { start: true, code: `list = sprites.allOfKind(SpriteKind.Enemy)\nsprites.destroyAllSpritesOfKind(SpriteKind.Enemy)\nfor (let value of sprites.allOfKind(SpriteKind.Enemy)) {\n    value.sayText("Me too!", 500)\n}` },
  'sprite-does': { start: true, code: 'mySprite.setPosition(80, 60)\nmySprite.setVelocity(50, 0)\nmySprite.follow(otherSprite, 30)\nmySprite.sayText("Hello!", 500)\nbar.attachToSprite(mySprite)\nsprites.setDataNumber(mySprite, "hp", 3)\nsprites.destroy(mySprite)' },
  'both': { start: true, code: `mySprite = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)\nmySprite.setKind(SpriteKind.Food)\nbar = ${ASK('mySprite')}\nif (mySprite.kind() == SpriteKind.Enemy) {\n    mySprite.sayText("Grr!", 500)\n}` },
};
for (const v of Object.values(SHEET)) v.before = M.split('\n').filter(l => new RegExp(`(?<!Of|\\.)\\b${l.split(/[ :]/)[1]}\\b`).test(v.code.replace(/function \(.*\)/g, ''))).join('\n');
