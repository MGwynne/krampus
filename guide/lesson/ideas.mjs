// MakeCode Arcade code shown in the ideas guide. "before" holds what the snippet needs to run, and is not drawn.
import { img } from './art.mjs';
const S = (...names) => names.map(n => `let ${n}: Sprite = null`).join('\n');
const RED = `img\`\n${Array.from({ length: 32 }, (_, r) => '    ' + Array.from({ length: 32 }, (_, c) => { const d = Math.hypot(r - 15.5, c - 15.5); return d < 16 && (d > 14 || (r + c) % 2) ? '2' : '.'; }).join(' ')).join('\n')}\n\``;
const stub = (...names) => names.map(n => `function ${n} () {\n}`).join('\n');
export const IDEAS = {
  xy: { before: S('elf'), code: `game.onUpdate(function () {
    if (controller.right.isPressed()) {
        elf.x += 2
    }
    if (controller.down.isPressed()) {
        elf.y += 2
    }
})` },
  cooldown: { before: `let ready = false\n${stub('swingSword')}`, code: `controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (ready) {
        ready = false
        swingSword()
        pause(500)
        ready = true
    }
})` },
  brain: { before: S('monster', 'elf') + '\n' + stub('showWarning', 'whack'), code: `forever(function () {
    monster.follow(elf, 30)
    pause(2000)
    monster.follow(elf, 0)
    showWarning()
    pause(600)
    whack()
    pause(1000)
})` },
  warning: { before: S('monster', 'elf', 'warning'), code: `function attack () {
    warning = sprites.create(${RED}, SpriteKind.Food)
    warning.setPosition(monster.x, monster.y)
    pause(600)
    if (warning.overlapsWith(elf)) {
        info.changeLifeBy(-1)
    }
    sprites.destroy(warning)
}` },
  many: { before: S('monster', 'elf'), code: `function addGingerbread () {
    monster = sprites.create(${img('gingerbread')}, SpriteKind.Enemy)
    monster.setPosition(randint(10, 150), randint(10, 110))
    monster.follow(elf, 30)
}` },
  manyStart: { before: stub('addGingerbread'), code: `for (let index = 0; index < 3; index++) {
    addGingerbread()
}` },
  functions: { before: stub('openDoor', 'addChest', 'playTune'), code: `function roomClear () {
    openDoor()
    addChest()
    playTune()
}
sprites.onDestroyed(SpriteKind.Enemy, function (sprite) {
    if (sprites.allOfKind(SpriteKind.Enemy).length == 0) {
        roomClear()
    }
})` },
  rooms: { before: 'let rooms: tiles.TileMapData[] = []\nlet room = 0', code: `function nextRoom () {
    room += 1
    tiles.setCurrentTilemap(rooms[room])
}` },
  freeze: { before: '', code: `function freezeEverybody () {
    for (let value of sprites.allOfKind(SpriteKind.Enemy)) {
        value.setVelocity(0, 0)
    }
}` },
  boss: { before: `let attacks: string[] = []\nlet attack = ""\nlet bossHealth = 0\n${stub('swingChains', 'charge', 'darkMagic')}`, code: `forever(function () {
    if (bossHealth < 50) {
        attacks = ["charge", "magic"]
    }
    attack = attacks._pickRandom()
    if (attack == "chains") {
        swingChains()
    } else if (attack == "charge") {
        charge()
    } else {
        darkMagic()
    }
    pause(1500)
})` },
  bug: { before: S('elf', 'gingerbread'), code: `game.onUpdate(function () {
    if (elf.overlapsWith(gingerbread)) {
        info.changeLifeBy(-5)
    }
})` },
  fix: { before: '', code: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    info.changeLifeBy(-5)
    pause(1000)
})` },
  test: { before: `let room = 0\n${stub('buildRoom')}`, code: `room = 3
buildRoom()` },
};
