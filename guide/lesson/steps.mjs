// The first level, built in ten small steps. Every step is a whole program that runs in MakeCode Arcade.
// A step lists only the pieces it adds or changes; program(n) joins up everything so far.
import { img } from './art.mjs';

// The room: # wall, . floor
export const MAP = [
  '################',
  '#..............#',
  '#..............#',
  '#....##........#',
  '#....##........#',
  '#..............#',
  '#..............#',
  '#........##....#',
  '#........##....#',
  '#..............#',
  '#..............#',
  '################'];
const W = MAP[0].length, H = MAP.length, hex = n => n.toString(16).padStart(2, '0');
const TILES = ['myTiles.transparency16', 'sprites.dungeon.floorDark2', 'sprites.builtin.brick'];
const tilemap = `tiles.createTilemap(hex\`${hex(W)}00${hex(H)}00${MAP.join('').replace(/./g, c => ({ '.': '01', '#': '02' })[c])}\`, img\`\n${MAP.map(r => '    ' + [...r].map(c => c === '.' ? '.' : '2').join(' ')).join('\n')}\n\`, [${TILES.join(', ')}], TileScale.Sixteen)`;

const ELF = `let elf = sprites.create(${img('elf')}, SpriteKind.Player)
controller.moveSprite(elf, 80, 80)`;
const ROOM = `tiles.setCurrentTilemap(${tilemap})
${ELF}
tiles.placeOnTile(elf, tiles.getTileLocation(2, 5))
scene.cameraFollowSprite(elf)`;
const button = (name, x, y) => `controller.${name}.onEvent(ControllerButtonEvent.Pressed, function () {
    faceX = ${x}
    faceY = ${y}
})`;
const SWING = `controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    swing = sprites.create(${img('swing')}, SpriteKind.Projectile)
    swing.x = elf.x + faceX * 10
    swing.y = elf.y + faceY * 10
    swing.lifespan = 200
})`;
const VARS = `let swing: Sprite = null
let faceX = 1
let faceY = 0`;

export const STEPS = [
  { id: 'walk', set: { start: ELF } },
  { id: 'room', set: { start: ROOM } },
  { id: 'chase', set: { start: `${ROOM}
let monster = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)
tiles.placeOnTile(monster, tiles.getTileLocation(12, 5))
monster.follow(elf, 30)` } },
  { id: 'ouch', set: { life: 'info.setLife(3)', ouch: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    info.changeLifeBy(-1)
    scene.cameraShake(4, 200)
    pause(1000)
})` } },
  { id: 'swing', set: { vars: VARS, right: button('right', 1, 0), left: button('left', -1, 0), up: button('up', 0, -1), down: button('down', 0, 1), swing: SWING } },
  { id: 'hit', set: { hit: `sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(otherSprite, effects.disintegrate, 300)
    info.changeScoreBy(10)
})` } },
  { id: 'function', set: { vars: `${VARS}\nlet monster: Sprite = null`, start: ROOM, addGingerbread: `function addGingerbread (col: number, row: number) {
    monster = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)
    tiles.placeOnTile(monster, tiles.getTileLocation(col, row))
    monster.follow(elf, 30)
}`, team: `addGingerbread(12, 2)
addGingerbread(12, 9)` } },
  { id: 'pie', set: { addPie: `function addPie (col: number, row: number) {
    monster = sprites.create(${img('pie')}, SpriteKind.Enemy)
    tiles.placeOnTile(monster, tiles.getTileLocation(col, row))
    monster.setVelocity(50, 40)
    monster.setBounceOnWall(true)
}`, team: `addGingerbread(12, 2)
addGingerbread(12, 9)
addPie(8, 5)` } },
  { id: 'health', needs: 'status-bar', set: { addBar: `function addBar (hearts: number) {
    bar = statusbars.create(16, 3, StatusBarKind.EnemyHealth)
    bar.max = hearts
    bar.value = hearts
    bar.attachToSprite(monster)
}`, addGingerbread: `function addGingerbread (col: number, row: number) {
    monster = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)
    tiles.placeOnTile(monster, tiles.getTileLocation(col, row))
    monster.follow(elf, 30)
    addBar(2)
}`, addPie: `function addPie (col: number, row: number) {
    monster = sprites.create(${img('pie')}, SpriteKind.Enemy)
    tiles.placeOnTile(monster, tiles.getTileLocation(col, row))
    monster.setVelocity(50, 40)
    monster.setBounceOnWall(true)
    addBar(1)
}`, vars: `${VARS}\nlet monster: Sprite = null\nlet bar: StatusBarSprite = null`, hit: `sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    statusbars.getStatusBarAttachedTo(StatusBarKind.EnemyHealth, otherSprite).value += -1
})`, zero: `statusbars.onZero(StatusBarKind.EnemyHealth, function (status) {
    sprites.destroy(status.spriteAttachedTo(), effects.disintegrate, 300)
    info.changeScoreBy(10)
})` } },
  { id: 'stairs', set: { cleared: `sprites.onDestroyed(SpriteKind.Enemy, function (sprite) {
    if (sprites.allOfKind(SpriteKind.Enemy).length == 0) {
        showStairs()
    }
})`, showStairs: `function showStairs () {
    tiles.setTileAt(tiles.getTileLocation(13, 5), sprites.dungeon.stairLarge)
    music.baDing.play()
}`, exit: `scene.onOverlapTile(SpriteKind.Player, sprites.dungeon.stairLarge, function (sprite, location) {
    game.over(true)
})` } },
];
// Order in the finished file: functions and events first, like MakeCode does it, then what happens on start.
const LAST = ['vars', 'start', 'life', 'team'];
export function pieces(n) { return Object.assign({}, ...STEPS.slice(0, n).map(s => s.set)); }
export function program(n) {
  const p = pieces(n), first = Object.keys(p).filter(k => !LAST.includes(k));
  return [...first.map(k => p[k]), ...LAST.filter(k => p[k]).map(k => p[k])].join('\n') + '\n';
}
