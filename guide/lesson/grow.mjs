// "Grow your game": the first level again, made bigger one step at a time. Every step is a whole program that runs.
// Steps 1 to 10 are blocks. After that the same game is written with objects, in MakeCode's JavaScript.
import { img } from './art.mjs';
import { pieces as firstLevel, makeMap, MAP } from './steps.mjs';

export const EXTRA_TILES = ['gingerbread', 'pie', 'nutcracker'];   // myTiles.tile1, 2, 3: tiles that mean "a monster starts here"
export const HALL = MAP.map((r, y) => [...r].map((c, x) => ({ '12,2': 'g', '12,9': 'g', '8,5': 'p' })[`${x},${y}`] ?? c).join(''));
export const KITCHEN = [
  '################',
  '#..............#',
  '#...........g..#',
  '#......#.......#',
  '#......#....n..#',
  '#......#.......#',
  '#......#.......#',
  '#......#....p..#',
  '#..............#',
  '#...........g..#',
  '#..............#',
  '################'];
const list = (names, f) => `[\n${names.map(n => '    ' + f(n).replace(/\n/g, '\n    ')).join(',\n')}\n]`;
const HEAD = `let swing: Sprite = null
let monster: Sprite = null
let bar: StatusBarSprite = null
let faceX = 1
let faceY = 0`;
const ELF = `let elf = sprites.create(${img('elf')}, SpriteKind.Player)
controller.moveSprite(elf, 80, 80)
scene.cameraFollowSprite(elf)`;
const spot = (c, r) => `tiles.getTileLocation(${c}, ${r})`;
const base = firstLevel(10);

const TABLE = `let names = ["gingerbread", "pie", "nutcracker"]
let pictures = ${list(EXTRA_TILES, img)}
let speeds = [30, 0, 15]
let hearts = [2, 1, 4]
let damages = [2, 1, 3]`;
const addMonster = brain => `function addMonster (name: string, place: tiles.Location) {
    n = names.indexOf(name)
    monster = sprites.create(pictures[n], SpriteKind.Enemy)
    tiles.placeOnTile(monster, place)
    sprites.setDataNumber(monster, "damage", damages[n])
    addBar(hearts[n])
${brain}
}`;
const PIE_BRAIN = `    if (name == "pie") {
        monster.setVelocity(50, 40)
        monster.setBounceOnWall(true)
    } else {
        monster.follow(elf, speeds[n])
    }`;
const STATE_BRAIN = `    sprites.setDataNumber(monster, "speed", speeds[n])
    if (name == "pie") {
        monster.setVelocity(50, 40)
        monster.setBounceOnWall(true)
        sprites.setDataString(monster, "state", "fly")
    } else {
        change(monster, "walk", speeds[n], 0)
    }`;
const ITEMS = `let itemNames = ["cane", "snowball", "cookie"]
let itemPictures = ${list(['cane', 'snowball', 'cookie'], img)}`;
const startRoom = more => `function startRoom () {
    tiles.setCurrentTilemap(rooms[room])
    tiles.placeOnTile(elf, ${spot(2, 5)})
    for (let index = 0; index <= names.length - 1; index++) {
        for (let place of tiles.getTilesByType(spawns[index])) {
            addMonster(names[index], place)
            tiles.setTileAt(place, sprites.dungeon.floorDark2)
        }
    }${more}
}`;
const ROOM_ITEMS = `
    addItem("snowball", ${spot(3, 9)})
    addItem("snowball", ${spot(4, 9)})
    addItem("cookie", ${spot(5, 1)})`;
const showBag = (more = '') => `function showBag () {
    sprites.destroyAllSpritesOfKind(SpriteKind.Slot)
    for (let index = 0; index <= bag.length - 1; index++) {
        slot = sprites.create(pictureOf(bag[index]), SpriteKind.Slot)
        slot.setFlag(SpriteFlag.RelativeToCamera, true)
        slot.setPosition(12 + index * 20, 108)${more}
    }
}`;
const LIFT = `
        if (index == chosen) {
            slot.y += -8
        }`;
const COUNT = `
        slot.sayText(counts[index])`;

export const GROW = [
  { id: 'notes', title: 'notes on sprites', set: {
    vars: HEAD, life: 'info.setLife(6)',
    addGingerbread: base.addGingerbread.replace('addBar(2)', 'addBar(2)\n    sprites.setDataNumber(monster, "damage", 2)'),
    addPie: base.addPie.replace('addBar(1)', 'addBar(1)\n    sprites.setDataNumber(monster, "damage", 1)'),
    ouch: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    info.changeLifeBy(0 - sprites.readDataNumber(otherSprite, "damage"))
    scene.cameraShake(4, 200)
    pause(1000)
})` } },
  { id: 'table', set: {
    addGingerbread: null, addPie: null, vars: `${HEAD}\nlet n = 0`, table: TABLE, addMonster: addMonster(PIE_BRAIN),
    team: `addMonster("gingerbread", ${spot(12, 2)})\naddMonster("gingerbread", ${spot(12, 9)})\naddMonster("pie", ${spot(8, 5)})\naddMonster("nutcracker", ${spot(13, 6)})` } },
  { id: 'brain', set: {
    vars: `${HEAD}\nlet n = 0\nlet state = ""`,
    addMonster: addMonster(STATE_BRAIN),
    change: `function change (me: Sprite, state: string, speed: number, ms: number) {
    sprites.setDataString(me, "state", state)
    sprites.setDataNumber(me, "until", game.runtime() + ms)
    me.follow(elf, speed)
}`,
    isNear: `function isNear (me: Sprite) {
    return Math.abs(me.x - elf.x) + Math.abs(me.y - elf.y) < 50
}`,
    think: `function think (me: Sprite) {
    if (game.runtime() > sprites.readDataNumber(me, "until")) {
        state = sprites.readDataString(me, "state")
        if (state == "walk" && isNear(me)) {
            me.sayText("!", 500)
            change(me, "warn", 0, 500)
        } else if (state == "warn") {
            change(me, "dash", 90, 500)
        } else if (state == "dash") {
            change(me, "rest", 0, 1000)
        } else if (state == "rest") {
            change(me, "walk", sprites.readDataNumber(me, "speed"), 0)
        }
    }
}`,
    tick: `game.onUpdateInterval(100, function () {
    for (let value of sprites.allOfKind(SpriteKind.Enemy)) {
        think(value)
    }
})` } },
  { id: 'rooms', set: {
    vars: `${HEAD}\nlet n = 0\nlet state = ""\nlet room = 0`, start: ELF, team: 'startRoom()',
    rooms: `let rooms = [${makeMap(HALL)}, ${makeMap(KITCHEN)}]\nlet spawns = [myTiles.tile1, myTiles.tile2, myTiles.tile3]`,
    startRoom: startRoom(''),
    exit: `scene.onOverlapTile(SpriteKind.Player, sprites.dungeon.stairLarge, function (sprite, location) {
    room += 1
    if (room == rooms.length) {
        game.over(true)
    } else {
        startRoom()
    }
})` } },
  { id: 'bag', set: {
    vars: `${HEAD}\nlet n = 0\nlet state = ""\nlet room = 0\nlet item: Sprite = null`, items: `${ITEMS}\nlet bag = ["cane"]`, startRoom: startRoom(ROOM_ITEMS),
    pictureOf: `function pictureOf (name: string) {
    return itemPictures[itemNames.indexOf(name)]
}`,
    addItem: `function addItem (name: string, place: tiles.Location) {
    item = sprites.create(pictureOf(name), SpriteKind.Food)
    tiles.placeOnTile(item, place)
    sprites.setDataString(item, "name", name)
}`,
    pickup: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    bag.push(sprites.readDataString(otherSprite, "name"))
    sprites.destroy(otherSprite)
})` } },
  { id: 'show', set: {
    kinds: 'namespace SpriteKind {\n    export const Slot = SpriteKind.create()\n}', vars: `${HEAD}\nlet n = 0\nlet state = ""\nlet room = 0\nlet item: Sprite = null\nlet slot: Sprite = null`,
    showBag: showBag(), pickup: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    bag.push(sprites.readDataString(otherSprite, "name"))
    sprites.destroy(otherSprite)
    showBag()
})`, team: 'startRoom()\nshowBag()' } },
  { id: 'choose', set: {
    items: `${ITEMS}\nlet bag = ["cane"]\nlet chosen = 0`, showBag: showBag(LIFT),
    choose: `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    chosen += 1
    if (chosen >= bag.length) {
        chosen = 0
    }
    showBag()
})` } },
  { id: 'use', set: {
    swing: `controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (bag[chosen] == "cane") {
        swingCane()
    } else if (bag[chosen] == "snowball") {
        throwSnowball()
        useUp()
    } else if (bag[chosen] == "cookie") {
        info.changeLifeBy(2)
        useUp()
    }
})`,
    swingCane: base.swing.replace(/^.*\n/, 'function swingCane () {\n').replace(/\}\)$/, '}'),
    throwSnowball: `function throwSnowball () {
    swing = sprites.create(${img('snowball')}, SpriteKind.Projectile)
    swing.setPosition(elf.x, elf.y)
    swing.setVelocity(faceX * 120, faceY * 120)
    swing.setFlag(SpriteFlag.DestroyOnWall, true)
}`,
    useUp: `function useUp () {
    bag.removeAt(chosen)
    chosen = 0
    showBag()
}` } },
  { id: 'counts', set: {
    items: `${ITEMS}\nlet bag = ["cane"]\nlet counts = [1]\nlet chosen = 0`, showBag: showBag(LIFT + COUNT),
    pickup: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, function (sprite, otherSprite) {
    addToBag(sprites.readDataString(otherSprite, "name"))
    sprites.destroy(otherSprite)
})`,
    addToBag: `function addToBag (name: string) {
    n = bag.indexOf(name)
    if (n == -1) {
        bag.push(name)
        counts.push(1)
    } else {
        counts[n] = counts[n] + 1
    }
    showBag()
}`,
    useUp: `function useUp () {
    counts[chosen] = counts[chosen] - 1
    if (counts[chosen] == 0) {
        bag.removeAt(chosen)
        counts.removeAt(chosen)
        chosen = 0
    }
    showBag()
}` } },
];
const LAST = ['vars', 'table', 'items', 'rooms', 'start', 'life', 'team'];
export function growPieces(n) { return Object.fromEntries(Object.entries(Object.assign({}, base, ...GROW.slice(0, n).map(s => s.set))).filter(([, v]) => v)); }
export function growProgram(n) { const p = growPieces(n), { kinds, ...rest } = p; return [kinds, ...Object.keys(rest).filter(k => !LAST.includes(k)).map(k => p[k]), ...LAST.map(k => p[k])].filter(Boolean).join('\n') + '\n'; }

// ---- the same game with objects: several small files, one job each ----
const P = name => img(name);
// main.ts comes first, as in the editor. MakeCode still runs it last, so it can use the others.
export const FILES = {
  'main.ts': `// The game itself: the elf, the buttons, and who touches who.
namespace SpriteKind {
    export const Slot = SpriteKind.create()
}
let faceX = 1
let faceY = 0
let elf = sprites.create(${P('elf')}, SpriteKind.Player)
controller.moveSprite(elf, 80, 80)
scene.cameraFollowSprite(elf)
info.setLife(6)

controller.right.onEvent(ControllerButtonEvent.Pressed, () => { faceX = 1; faceY = 0 })
controller.left.onEvent(ControllerButtonEvent.Pressed, () => { faceX = -1; faceY = 0 })
controller.up.onEvent(ControllerButtonEvent.Pressed, () => { faceX = 0; faceY = -1 })
controller.down.onEvent(ControllerButtonEvent.Pressed, () => { faceX = 0; faceY = 1 })

function swingCane() {
    let swing = sprites.create(${P('swing')}, SpriteKind.Projectile)
    swing.setPosition(elf.x + faceX * 10, elf.y + faceY * 10)
    swing.lifespan = 200
}
function throwSnowball() {
    let ball = sprites.create(${P('snowball')}, SpriteKind.Projectile)
    ball.setPosition(elf.x, elf.y)
    ball.setVelocity(faceX * 120, faceY * 120)
    ball.setFlag(SpriteFlag.DestroyOnWall, true)
    useUp()
}
function eatCookie() {
    info.changeLifeBy(2)
    useUp()
}

controller.A.onEvent(ControllerButtonEvent.Pressed, () => bag[chosen].use())
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    chosen = (chosen + 1) % bag.length
    showBag()
})

game.onUpdateInterval(100, () => {
    for (let m of monsters) m.think()
})
sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, (weapon, sprite) => {
    weapon.destroy()
    let m = monsterOf(sprite)
    if (m) m.hurt()
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, (player, sprite) => {
    let m = monsterOf(sprite)
    if (m) info.changeLifeBy(-m.recipe.damage)
    pause(1000)
})

tiles.setCurrentTilemap(${makeMap(MAP)})
tiles.placeOnTile(elf, ${spot(2, 5)})
monsters.push(new Monster(GINGERBREAD, ${spot(12, 2)}))
monsters.push(new Monster(GINGERBREAD, ${spot(12, 9)}))
monsters.push(new Monster(NUTCRACKER, ${spot(13, 6)}))
monsters.push(new Pie(${spot(8, 5)}))
addToBag("cane", ${P('cane')}, swingCane)
addToBag("snowball", ${P('snowball')}, throwSnowball)
addToBag("snowball", ${P('snowball')}, throwSnowball)
addToBag("cookie", ${P('cookie')}, eatCookie)
`,
  'items.ts': `// Everything about things you can carry.
interface Item {
    name: string
    picture: Image
    count: number
    use: () => void
}

let bag: Item[] = []
let chosen = 0

function addToBag(name: string, picture: Image, use: () => void) {
    for (let item of bag) {
        if (item.name == name) {
            item.count += 1
            showBag()
            return
        }
    }
    bag.push({ name: name, picture: picture, count: 1, use: use })
    showBag()
}

function useUp() {
    let item = bag[chosen]
    item.count -= 1
    if (item.count == 0) {
        bag.removeAt(chosen)
        chosen = 0
    }
    showBag()
}

function showBag() {
    sprites.destroyAllSpritesOfKind(SpriteKind.Slot)
    for (let i = 0; i < bag.length; i++) {
        let slot = sprites.create(bag[i].picture, SpriteKind.Slot)
        slot.setFlag(SpriteFlag.RelativeToCamera, true)
        slot.setPosition(12 + i * 20, i == chosen ? 100 : 108)
        slot.sayText(bag[i].count)
    }
}
`,
  'monsters.ts': `// Everything about monsters.
interface Recipe {
    picture: Image
    speed: number
    hearts: number
    damage: number
}

class Monster {
    sprite: Sprite
    recipe: Recipe
    hearts: number
    state: string
    until: number

    constructor(recipe: Recipe, place: tiles.Location) {
        this.recipe = recipe
        this.hearts = recipe.hearts
        this.sprite = sprites.create(recipe.picture, SpriteKind.Enemy)
        tiles.placeOnTile(this.sprite, place)
        this.change("walk", recipe.speed, 0)
    }

    change(state: string, speed: number, ms: number) {
        this.state = state
        this.until = game.runtime() + ms
        this.sprite.follow(elf, speed)
    }

    isNear() {
        return Math.abs(this.sprite.x - elf.x) + Math.abs(this.sprite.y - elf.y) < 50
    }

    think() {
        if (game.runtime() < this.until) return
        if (this.state == "walk" && this.isNear()) {
            this.sprite.sayText("!", 500)
            this.change("warn", 0, 500)
        } else if (this.state == "warn") {
            this.change("dash", 90, 500)
        } else if (this.state == "dash") {
            this.change("rest", 0, 1000)
        } else if (this.state == "rest") {
            this.change("walk", this.recipe.speed, 0)
        }
    }

    hurt() {
        this.hearts -= 1
        if (this.hearts <= 0) {
            monsters.removeElement(this)
            this.sprite.destroy(effects.disintegrate, 300)
            info.changeScoreBy(10)
        }
    }
}

class Pie extends Monster {
    constructor(place: tiles.Location) {
        super(PIE, place)
        this.sprite.follow(elf, 0)
        this.sprite.setVelocity(50, 40)
        this.sprite.setBounceOnWall(true)
    }

    think() {
        // A pie never thinks. It just flies.
    }
}

let monsters: Monster[] = []

function monsterOf(sprite: Sprite) {
    return monsters.find(m => m.sprite == sprite)
}
`,
  'cards.ts': `// All the numbers and pictures. Change the game here!
const GINGERBREAD: Recipe = {
    picture: ${P('gingerbread')},
    speed: 30, hearts: 2, damage: 2
}
const PIE: Recipe = {
    picture: ${P('pie')},
    speed: 0, hearts: 1, damage: 1
}
const NUTCRACKER: Recipe = {
    picture: ${P('nutcracker')},
    speed: 15, hearts: 4, damage: 3
}
`,
};

// Shown on their own in the guide. They are compiled too.
export const OWN = {
  boss: `class Boss extends Monster {
    think() {
        super.think()
        if (this.hearts < 5) {
            monsters.push(new Pie(this.sprite.tilemapLocation()))
        }
    }
}`,
  custom: `//% color="#c2185b"
namespace krampus {
    //% block="stomp with power $power"
    export function stomp(power: number) {
        scene.cameraShake(power, 500)
        music.thump.play()
    }
}`,
};
