// "Your own blocks": code for custom.ts that turns into blocks, and the game built from those blocks.
import { img } from './art.mjs';
import { makeMap, MAP } from './steps.mjs';

export const STOMP = `//% color="#c2185b"
namespace krampus {
    //% block="stomp with power $power"
    //% power.min=1 power.max=10 power.defl=4
    export function stomp(power: number) {
        scene.cameraShake(power, 500)
        music.thump.play()
    }
}`;
export const FEELING = `enum Feeling {
    //% block="happy"
    Happy,
    //% block="angry"
    Angry,
    //% block="sleepy"
    Sleepy
}

namespace krampus {
    //% block="$sprite feels $feeling"
    //% sprite.shadow=variables_get sprite.defl=elf
    export function feel(sprite: Sprite, feeling: Feeling) {
        if (feeling == Feeling.Happy) sprite.sayText(":)", 1000)
        else if (feeling == Feeling.Angry) sprite.sayText(">:(", 1000)
        else sprite.sayText("zzz", 1000)
    }
}`;
export const MOOD = `enum Mood {
    //% block="walking"
    Walk,
    //% block="warning"
    Warn,
    //% block="dashing"
    Dash,
    //% block="resting"
    Rest
}`;
export const MONSTER = `//% blockNamespace=monsters color="#7a3fb0"
class Monster {
    sprite: Sprite
    target: Sprite
    hearts: number
    speed: number
    mood = Mood.Walk
    until = 0

    constructor(picture: Image, hearts: number, place: tiles.Location) {
        this.sprite = sprites.create(picture, SpriteKind.Enemy)
        this.hearts = hearts
        tiles.placeOnTile(this.sprite, place)
    }

    //% block="$this(monster) hunts $target at speed $speed"
    //% target.shadow=variables_get target.defl=elf
    //% speed.defl=30
    hunt(target: Sprite, speed: number) {
        this.target = target
        this.speed = speed
        this.change(Mood.Walk, speed, 0)
    }

    //% block="$this(monster) is $mood"
    isFeeling(mood: Mood): boolean {
        return this.mood == mood
    }

    //% block="$this(monster) hurt by $amount"
    //% amount.defl=1
    hurt(amount: number) {
        this.hearts -= amount
        if (this.hearts <= 0) {
            monsters.everyone.removeElement(this)
            this.sprite.destroy(effects.disintegrate, 300)
        }
    }

    change(mood: Mood, speed: number, ms: number) {
        this.mood = mood
        this.until = game.runtime() + ms
        this.sprite.follow(this.target, speed)
    }

    think() {
        if (!this.target || game.runtime() < this.until) return
        let far = Math.abs(this.sprite.x - this.target.x) + Math.abs(this.sprite.y - this.target.y)
        if (this.mood == Mood.Walk && far < 50) {
            this.sprite.sayText("!", 500)
            this.change(Mood.Warn, 0, 500)
        } else if (this.mood == Mood.Warn) {
            this.change(Mood.Dash, 90, 500)
        } else if (this.mood == Mood.Dash) {
            this.change(Mood.Rest, 0, 1000)
        } else if (this.mood == Mood.Rest) {
            this.change(Mood.Walk, this.speed, 0)
        }
    }
}`;
export const MONSTERS = `//% color="#7a3fb0"
namespace monsters {
    export let everyone: Monster[] = []

    //% block="new monster $picture with $hearts hearts at $place"
    //% picture.shadow=screen_image_picker
    //% hearts.defl=2
    //% place.shadow=mapgettile
    //% blockSetVariable=monster
    export function create(picture: Image, hearts: number, place: tiles.Location): Monster {
        let monster = new Monster(picture, hearts, place)
        everyone.push(monster)
        return monster
    }

    //% block="array of all monsters"
    export function all(): Monster[] {
        return everyone
    }

    //% block="monster of $sprite"
    //% sprite.shadow=variables_get sprite.defl=otherSprite
    export function monsterOf(sprite: Sprite): Monster {
        return everyone.find(m => m.sprite == sprite)
    }

    game.onUpdateInterval(100, () => {
        for (let monster of everyone) monster.think()
    })
}`;
export const BAG = `namespace SpriteKind {
    export const Slot = SpriteKind.create()
}
//% color="#c25e00"
namespace bag {
    class Item {
        count = 1
        constructor(public name: string, public picture: Image) { }
    }
    let items: Item[] = []
    let chosen = 0

    //% block="put $name $picture in the bag"
    //% name.defl="snowball"
    //% picture.shadow=screen_image_picker
    export function put(name: string, picture: Image) {
        let old = items.find(item => item.name == name)
        if (old) old.count += 1
        else items.push(new Item(name, picture))
        show()
    }

    //% block="choose the next thing"
    export function next() {
        if (items.length == 0) return
        chosen = (chosen + 1) % items.length
        show()
    }

    //% block="chosen thing is $name"
    //% name.defl="snowball"
    export function chosenIs(name: string): boolean {
        return items.length > 0 && items[chosen].name == name
    }

    //% block="use up the chosen thing"
    export function useUp() {
        if (items.length == 0) return
        items[chosen].count -= 1
        if (items[chosen].count == 0) {
            items.removeAt(chosen)
            chosen = 0
        }
        show()
    }

    function show() {
        sprites.destroyAllSpritesOfKind(SpriteKind.Slot)
        for (let i = 0; i < items.length; i++) {
            let slot = sprites.create(items[i].picture, SpriteKind.Slot)
            slot.setFlag(SpriteFlag.RelativeToCamera, true)
            slot.setPosition(12 + i * 20, i == chosen ? 100 : 108)
            slot.sayText(items[i].count)
        }
    }
}`;
export const CUSTOM = [STOMP, FEELING, MOOD, MONSTER, MONSTERS, BAG].join('\n\n') + '\n';
const at = (c, r) => `tiles.getTileLocation(${c}, ${r})`;
// The game, all in blocks.
export const GAME = {
  hit: `sprites.onOverlap(SpriteKind.Projectile, SpriteKind.Enemy, function (sprite, otherSprite) {
    sprites.destroy(sprite)
    monsters.monsterOf(otherSprite).hurt(1)
})`,
  ouch: `sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, function (sprite, otherSprite) {
    if (monsters.monsterOf(otherSprite).isFeeling(Mood.Dash)) {
        krampus.stomp(4)
        info.changeLifeBy(-1)
        pause(1000)
    }
})`,
  use: `controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (bag.chosenIs("snowball")) {
        ball = sprites.createProjectileFromSprite(${img('snowball')}, elf, 100, 0)
        bag.useUp()
    } else if (bag.chosenIs("cookie")) {
        info.changeLifeBy(1)
        bag.useUp()
    }
})`,
  next: `controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    bag.next()
})`,
  start: `let ball: Sprite = null
tiles.setCurrentTilemap(${makeMap(MAP)})
let elf = sprites.create(${img('elf')}, SpriteKind.Player)
controller.moveSprite(elf, 80, 80)
scene.cameraFollowSprite(elf)
tiles.placeOnTile(elf, ${at(2, 5)})
info.setLife(3)
let monster = monsters.create(${img('gingerbread')}, 2, ${at(12, 5)})
monster.hunt(elf, 30)
monster = monsters.create(${img('nutcracker')}, 4, ${at(13, 9)})
monster.hunt(elf, 15)
bag.put("snowball", ${img('snowball')})
bag.put("snowball", ${img('snowball')})
bag.put("cookie", ${img('cookie')})`,
};
export const OWN_FILES = { 'main.ts': Object.values(GAME).join('\n') + '\n', 'custom.ts': CUSTOM };

// Small examples shown on their own. "pick" says which stacks to photograph.
const elf = `let elf = sprites.create(${img('elf')}, SpriteKind.Player)`;
export const SNIPS = {
  class: `class Snowman {
    hats = 3
}
let frosty = new Snowman()
info.setScore(frosty.hats)`,
  stomp: { code: 'controller.A.onEvent(ControllerButtonEvent.Pressed, function () {\n    krampus.stomp(4)\n})' },
  feel: { code: `${elf}\nkrampus.feel(elf, Feeling.Happy)` },
  kind: { code: `namespace SpriteKind {
    export const Boss = SpriteKind.create()
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Boss, function (sprite, otherSprite) {
    info.changeLifeBy(-3)
    pause(1000)
})` },
  grey: { code: `let card = { name: "snowball", count: 2 }
card.count += 1
info.setScore(card.count)
info.setLife(3)` },
  team: { code: `${elf}
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    for (let value of monsters.all()) {
        value.hunt(elf, 60)
    }
})` },
};
