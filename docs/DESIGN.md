# How the game works

The rules only use positions, circles, timers and a few variables. Three.js draws the picture and
plays no part in the rules. The full brief is in `SPEC.md`.

## The view is 2D

There is no perspective. Screen x = x × tile size, screen y = z × tile size, so any position maps
straight to a Scratch stage. Rooms are 17 × 11 tiles, boss rooms 21 × 13.

## Variables

| Variable | Starts at | Changes when |
|---|---|---|
| `health` / `maxHealth` | 100 | hurt, healed, Bigger Heart |
| `swordDamage` | 10 | Sharper Candy Cane (+3) |
| `magic` | 1 | Magical Power (+0.2) |
| `itemSpeed` | 1 | Quick Recovery (× 0.85) |
| `tough` | 0 | Tough Elf (+1, damage never below 1) |
| `xp`, `level` | 0, 1 | monsters; levels at 100, 250, 400, 600, 800... |
| `item` | none | chests. Only one at a time |
| `swingWait` | 0 | set to 0.5 s by a swing |
| `hurtWait` | 0 | set to 0.6 s by a hit; no damage until it reaches 0 |
| `itemWait`, `shieldTime` | 0 | using an item |

The elf's speed is a constant (4.6 tiles a second).

## States

Game: `title → playing ⇄ paused / cards / moving`, `playing → falling → gameover`, `playing → victory`.

| Monster | States |
|---|---|
| Grunt, Nutcracker | appear → approach → windup → rest → approach |
| Mince Pie Sprite | appear → approach (keeps its distance) → windup → throws, approach |
| Yorkshire Pudding | hidden → reveal → approach (hops) → windup → rest |
| Turkey, Gremlin | approach → windup → attack (charge or leap) → rest |
| Any | → defeated |

Bosses run a script from top to bottom, like Scratch: walk, warn, wait, hit, rest, repeat
(`bosses.js`). Only Krampus changes script: at half health, or on Extreme at two thirds and one third.

**Fairness rule:** the red shape on the floor and the area that hurts are the same shape
(`fx.warn` and `inside` in `actor.js`).

## Room rules

Doors shut while monsters live. When none are left the room is clear, unlocked doors open, and there
is a 40% chance of a chest. A boss always gives XP, a chest and an exit.

## Choices the brief left open

- Doors are walked through; F is only needed for the padlock, chests, switches and exits.
- Losing restarts the floor with level and upgrades kept. Easy: 60% damage, 40% longer warnings.
- Hard: 125% damage, 10% shorter warnings, shorter rests, two more creatures in every fighting room, and
  "clever" creatures. Each kind has one extra trick (swing twice, aim ahead of the elf, charge twice), bosses
  repeat attacks and call for help at half health. Every trick still shows its warning shape first.
- Extreme: locked until Hard is finished on the same device (`krampus-hard-done` in the browser's storage). 175% damage,
  20% shorter warnings, 40% more creature health, three more creatures a room, everything from Hard, a third
  Krampus form, and rooms that fight back (`hazards.js`): ice, sticky patches, icicles, a runaway train, flaming
  brandy, blizzards and fairy lights. The speed rule bends here only: ice keeps you sliding and sticky patches slow you.
  Floor 3 is watched by Krampus (`watcher.js`), who throws one bolt after the boss and can never finish you off.
  Floor 5 is dark (`dark.js`) except for the throne room; a lantern is hidden in its first room, and warnings
  always show through the dark. Winning gives a golden hat and a best time (`progress.js`).
  Secrets (`secrets.js`): a reindeer hides on each floor (all five give a different ending), and one cracked wall in the
  whole game leads to a secret room with every upgrade at once. The game says they exist, never where.
- Boss rush: unlocked by the Extreme trophy. Five bosses in a row, never saved, own best time. Once in each fight, falling
  makes the elf channel Santa (`channelSanta` in `player.js`): 12 seconds in which nothing hurts him.
- Monsters sometimes (16%) drop a small heart worth 12 health.
- Holding Space swings again as soon as the cooldown ends.
- P also pauses, because some iPad keyboards have no Escape key.
- Monsters returning on later floors get 12% more health per floor.
