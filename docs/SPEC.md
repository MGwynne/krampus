# Krampus's Christmas Stronghold

## Game Development Specification --- Three.js Prototype, Scratch-Friendly Design

**Version:** 1.0\
**Purpose:** Build a polished, playable first version of a
Christmas-themed dungeon crawler in Three.js. The prototype should be
fun and visually appealing, while using simple game rules that a child
could understand and later recreate in Scratch or a similar visual
programming environment.

------------------------------------------------------------------------

## 1. Game overview

The player controls a mischievous rogue elf who enters Krampus's
Christmas stronghold. The elf fights through five dungeon floors,
defeats themed monsters and floor bosses, collects treasure, gains
experience, and becomes stronger before confronting Krampus.

### Core experience

-   Fast, accessible action combat is the main activity.
-   Each floor contains several small rooms connected by doors.
-   Each floor has a small, optional or non-blocking puzzle.
-   Each floor ends with a tough boss encounter.
-   Defeating a boss always rewards the player with a treasure chest, a
    large XP award, and an exit to the next floor.
-   The final boss, Krampus, is the only boss with multiple phases.

### Design priorities

1.  **Scratch-friendly logic:** Prefer simple variables, conditions,
    timers, collision checks, and finite-state enemy behaviors.
2.  **Readable gameplay:** Attacks, hazards, pickups, doors, and
    interactable objects must be visually obvious.
3.  **Strong presentation:** Use attractive, colorful, stylized 3D
    graphics, charming Christmas details, and satisfying animations.
4.  **Manageable scope:** Build a complete, finite five-floor game.
    Avoid systems that are difficult to reproduce in a beginner-friendly
    visual programming environment.

------------------------------------------------------------------------

## 2. Camera, art direction, and world

### Camera and presentation

-   Fixed top-down camera, looking down at a slight angle.
-   The whole play area should remain visible on a typical desktop
    browser.
-   Use a 2D-style game layout presented with simple 3D models and
    lighting.
-   No camera rotation or complex camera controls.
-   Use a consistent grid/tile scale for rooms, walls, doors, and
    collision.

### Visual style

-   Colorful, cartoon-like low-poly 3D.
-   Spooky-but-funny Christmas fantasy, not realistic horror.
-   Clear silhouettes and exaggerated proportions.
-   The player and enemies should be easy to distinguish from the floor.
-   Use festive colors, snow, evergreen decorations, candy-cane details,
    warm lights, gifts, toys, and seasonal props.
-   Character animations can be simple: idle, walk, attack, take damage,
    and defeat.

### Scratch portability

The Three.js implementation should use simple game concepts: -
Grid-based or tile-based room layouts. - Four-direction movement. -
Simple rectangular or circular collision areas. - Health, damage, XP,
level, cooldown, and item variables. - Enemy state machines with a small
number of states. - Scripted room layouts rather than procedural world
generation. - No physics engine dependency, ragdoll physics, complex
pathfinding, networking, or multiplayer.

------------------------------------------------------------------------

## 3. Player character

### The Rogue Elf

The player is a small, mischievous Christmas elf combining: -
Traditional elf features, including pointed ears and festive clothing. -
Rogue styling: hood, small leather details, and a nimble adventurer
look. - Cartoon proportions, with a slightly oversized head and compact
body. - Expressive, readable animations.

### Movement

-   Four directions: up, down, left, right.
-   Movement speed remains constant throughout the game.
-   No diagonal speed advantage; normalize diagonal input if diagonal
    movement is supported internally, or simply restrict movement to
    four directions.
-   The elf faces the most recent movement direction.
-   Movement is responsive and should not feel slippery.

### Main weapon: Candy-Cane Sword

-   The candy-cane sword is permanent and is always carried.
-   It cannot be dropped, replaced, or sold.
-   The player attacks by pressing an attack button.
-   The sword swings in the direction the elf is facing.
-   Use a short attack animation and a brief cooldown.
-   The attack should hit enemies in a small directional area in front
    of the player.
-   Sword damage can increase through level-up choices.
-   The sword remains the player's primary attack throughout the game.

### Player stats

Suggested initial values (tune during playtesting): - Maximum health:
100. - Starting health: 100. - Sword damage: 10. - Movement speed:
fixed. - Attack cooldown: approximately 0.5 seconds. - Temporary
invulnerability after taking damage: approximately 0.6 seconds, with a
visible damage flash.

The player should not be able to attack continuously by holding the
button unless the cooldown has elapsed.

------------------------------------------------------------------------

## 4. Special items and abilities

The player can carry **one special item at a time**, in addition to the
permanent candy-cane sword.

### Rules

-   Special items are reusable, not consumed.
-   A new special item pickup replaces the currently equipped special
    item.
-   Activate the item using a separate button.
-   Each item has an effect and a cooldown.
-   Show the currently equipped item clearly in the HUD.
-   If an item is not equipped, the special-item button does nothing.
-   The player can find items in treasure chests and selected room
    rewards.

### Initial special-item catalogue

Implement four items initially:

1.  **Magic Snowball**
    -   Fires a snowball projectile in the direction the player is
        facing.
    -   Deals moderate damage to the first enemy it hits.
    -   Cooldown: approximately 3 seconds.
2.  **Christmas Heart**
    -   Restores 30 health, without exceeding maximum health.
    -   Cooldown: approximately 10 seconds.
    -   If the player is already at full health, activation has no
        effect and does not consume the cooldown.
3.  **Frozen Shield**
    -   Reduces or prevents incoming damage for 4 seconds.
    -   Cooldown: approximately 12 seconds.
    -   Show a visible icy effect while active.
4.  **Exploding Peppermint**
    -   Throws a peppermint bomb in the facing direction.
    -   It travels a short distance, then explodes, damaging nearby
        enemies.
    -   Cooldown: approximately 6 seconds.

These are reusable abilities, not inventory consumables. A simple
cooldown is easier to understand and recreate than ammunition or
durability.

### Level-up upgrades

XP is awarded for defeating enemies and bosses. When the player reaches
the next XP threshold: - Pause enemy movement and combat. - Display
three upgrade choices. - Let the player select one. - Resume the game
after the choice.

Upgrade pool: - **Bigger Heart:** Increase maximum health by 20 and heal
the player by 20. - **Sharper Candy Cane:** Increase sword damage by
3. - **Magical Power:** Increase special-item damage by 20% (where
applicable). - **Quick Recovery:** Reduce special-item cooldowns by
15%. - **Tough Elf:** Reduce damage received by 1, to a minimum of 1.

Do not offer movement-speed upgrades. Movement speed is fixed.

Use a simple XP progression: first level-up at 100 XP, then 150 XP more
for each subsequent level-up (250, 400, 600, etc.). The exact curve can
be tuned. Display current XP and the next threshold.

------------------------------------------------------------------------

## 5. Enemies

Each enemy should have a simple, predictable behavior and a clear attack
warning. Avoid advanced AI. Use a small state machine such as `idle`,
`approach`, `windup`, `attack`, `cooldown`, and `defeated`, using only
the states relevant to that enemy.

Suggested enemy stats are starting values for balancing, not immutable
requirements.

### Floor 1: Gingerbread Grunt

-   **Role:** Basic melee enemy.
-   **Appearance:** Small gingerbread person with icing details and a
    tiny candy-cane club.
-   **Behavior:** Walks directly toward the player.
-   **Attack:** Short-range club swing.
-   **Suggested health:** 20.
-   **Suggested damage:** 5.
-   **Suggested XP:** 10.
-   **Purpose:** Teach the player movement, facing, and sword attacks.

### Floor 1: Mince Pie Sprite

-   **Role:** Ranged attacker.
-   **Appearance:** Small floating Christmas sprite with wings and a
    mince-pie-inspired body or outfit.
-   **Attack:** Throws an exploding mince pie toward a target position
    near the player.
-   **Behavior:** Tries to maintain distance and throws when the player
    is within range.
-   The mince pie should land with a visible warning marker and glow or
    flash briefly before exploding.
-   The player must have time to move out of the blast area.
-   **Suggested health:** 15.
-   **Suggested damage:** 8.
-   **Suggested XP:** 15.

### Floor 2: Nutcracker Soldier

-   **Role:** Armored melee enemy.
-   **Appearance:** Wooden toy soldier in a red uniform and tall hat.
-   **Behavior:** Walks toward the player.
-   **Attack:** Sword swing with a brief wind-up.
-   **Special behavior:** Occasionally blocks an incoming sword attack,
    briefly reducing or preventing damage.
-   **Suggested health:** 35.
-   **Suggested damage:** 8.
-   **Suggested XP:** 20.

### Floor 3: Yorkshire Pudding of Mimicry

-   **Role:** Ambush enemy.
-   **Appearance:** An apparently ordinary Yorkshire pudding with hidden
    eyes and a mouth.
-   **Behavior:** Remains still and disguised until the player
    approaches.
-   **Attack:** Reveals itself, then hops toward the player and bites.
-   **Special behavior:** Its disguise should be visually hinted at, so
    the player can learn to recognize it.
-   **Suggested health:** 40.
-   **Suggested damage:** 12.
-   **Suggested XP:** 25.

### Floor 4: Roast Turkey

-   **Role:** Charging enemy.
-   **Appearance:** Animated roast turkey with legs, wings, and an
    expressive face.
-   **Behavior:** Moves slowly while preparing a charge.
-   **Attack:** Gives a clear wind-up, then charges in a straight line.
-   The charge should be avoidable by moving sideways.
-   **Suggested health:** 55.
-   **Suggested damage:** 15.
-   **Suggested XP:** 30.

### Floor 5: Brussel Sprout Gremlin

-   **Role:** Fast melee enemy.
-   **Appearance:** Small green gremlin covered in overlapping
    Brussels-sprout leaves.
-   **Behavior:** Moves quickly toward the player and changes direction
    occasionally.
-   **Attack:** Short leap and scratch.
-   **Special behavior:** On defeat, it may split into two tiny, weaker
    sproutlings. To keep scope manageable, this can be a simple optional
    variant; if implemented, sproutlings should have very low health and
    no further splitting.
-   **Suggested health:** 35.
-   **Suggested damage:** 10.
-   **Suggested XP:** 30.

### Enemy reuse

Earlier enemies may reappear on later floors in mixed groups. Their
stats can be increased slightly, but avoid introducing many new enemy
types. New floors should feel different primarily through room themes,
enemy combinations, and boss encounters.

------------------------------------------------------------------------

## 6. Floors, rooms, and bosses

The game has five floors. Each floor contains: - An entrance room. -
Several small combat or exploration rooms connected by doors. - A small
puzzle or environmental interaction. - A boss room. - A boss encounter
at the end of the floor.

Use authored room layouts, not procedural generation. A typical floor
might contain 4--6 rooms, including the boss room. The player should be
able to understand where doors lead and should not get lost.

### Floor 1 --- The Stronghold Entrance

**Theme:** Snowy stone corridors, Christmas lights, wooden barricades,
gifts, and simple festive decorations.

**Enemies:** Gingerbread Grunts and Mince Pie Sprites.

**Puzzle:** Find a large key or activate a simple switch to open a
locked side door. The puzzle should be brief and easy to understand.

**Boss: Gingerbread King** - Large gingerbread monarch with a crown and
icing armor. - Attacks with heavy icing-fist swings. - Occasionally
throws gingerbread projectiles. - Can stomp to create a small, clearly
marked damage area. - One phase only. - **Suggested health:** 150. -
**Death animation:** Cracks appear, then the boss crumbles into
gingerbread pieces and icing.

### Floor 2 --- The Toy Workshop

**Theme:** Toy shelves, workbenches, gears, toy trains, wooden floors,
and Christmas presents.

**Enemies:** Nutcracker Soldiers, with occasional Gingerbread Grunts.

**Puzzle:** Activate two or three toy-workshop switches in the correct
order, or move a simple object onto a marked tile.

**Boss: Nutcracker General** - Larger, more ornate nutcracker with a
giant wooden sword. - Uses a sweeping sword attack and a straight-line
charge. - Occasionally calls in two ordinary Nutcracker Soldiers. - One
phase only. - **Suggested health:** 190. - **Death animation:** The
wooden body breaks apart; the crown rolls away.

### Floor 3 --- The Christmas Kitchen

**Theme:** Oversized cooking equipment, flour sacks, ovens, counters,
pies, and warm orange lighting.

**Enemies:** Yorkshire Puddings of Mimicry, Mince Pie Sprites, and
occasional Nutcracker Soldiers.

**Puzzle:** Find the correct ingredient or activate kitchen switches to
open a door. Keep the puzzle short.

**Boss: Great Pudding Mimic** - Huge Yorkshire pudding with a mouth and
eyes hidden in its folds. - Starts disguised as an ordinary oversized
pudding. - Attacks with a lunging bite and blobs of gravy. - Use visible
warnings before lunges and projectiles. - One phase only. - **Suggested
health:** 230. - **Death animation:** Deflates dramatically into a
puddle of gravy and crumbs.

### Floor 4 --- The Frozen Depths

**Theme:** Icy stone, frozen pipes, blue lighting, snow-covered floors,
icicles, and frosted decorations.

**Enemies:** Roast Turkeys, Yorkshire Puddings of Mimicry, and
occasional Nutcracker Soldiers.

**Puzzle:** Activate frozen switches or find a route through a small set
of icy obstacles. Avoid slippery physics; simple blocked tiles are
sufficient.

**Boss: Turkey Terror** - Giant animated roast turkey with oversized
wings and glowing eyes. - Charges across the arena after a clear
wind-up. - Flaps its wings to send a visible gust or feather
projectile. - One phase only. - **Suggested health:** 280. - **Death
animation:** Spins, loses feathers, and collapses in a comical heap.

### Floor 5 --- The Sprout Warrens and Krampus's Throne

**Theme:** Dark green stone, twisted roots, enormous sprout leaves, red
magical lights, chains, and a sinister throne room.

**Enemies:** Brussel Sprout Gremlins, with selected returning enemies
from earlier floors.

**Puzzle:** Find and activate a small number of magical seals or
switches to open the route to Krampus. Keep it simple and readable.

**Final boss: Krampus** - Large, imposing horned Christmas demon with
dark fur, chains, and glowing eyes. - Boss health bar remains visible
throughout the encounter. - **Suggested total health:** 400, split into
two phases.

**Phase 1 --- The Chain Beast** - Uses chain swings and physical
charges. - Attacks have clear wind-ups and safe areas. - At 50% health,
trigger a transition animation.

**Phase 2 --- The Dark Lord** - Krampus becomes enraged and gains dark
magical attacks. - Uses a simple projectile or ground-targeted magical
blast, in addition to a physical attack. - Keep the number of attack
patterns small and readable.

**Death animation:** Krampus's chains fall to the ground, dark magic
escapes in a dramatic red-and-black burst, and he disappears. This is
the only multi-phase boss.

------------------------------------------------------------------------

## 7. Boss rules and rewards

Every floor-ending boss follows the same reward sequence:

1.  Boss health reaches zero.
2.  Boss stops attacking and plays its unique death animation.
3.  A guaranteed treasure chest appears.
4.  The player receives a large XP reward.
5.  The exit to the next floor appears (or, after Krampus, the victory
    sequence begins).
6.  The player can open the chest and collect the reward before leaving.

Boss rewards should be substantial. Suggested XP rewards: - Floor 1
boss: 75 XP. - Floor 2 boss: 100 XP. - Floor 3 boss: 125 XP. - Floor 4
boss: 150 XP. - Krampus: 250 XP.

The chest can reward a health refill, XP, or a special item. Since the
player carries only one special item, a new special-item reward replaces
the current one only if the player chooses to take it.

------------------------------------------------------------------------

## 8. Treasure chests and pickups

### Ordinary room chests

-   After all enemies in a room are defeated, a chest may appear.
-   Ordinary room chests are occasional, not guaranteed.
-   A chest should appear with a short animation or pop-in effect.
-   Interacting with the chest opens it and displays a reward.

### Boss chests

-   A chest always appears after a boss is defeated.
-   Boss chests should have better rewards than ordinary chests.

### Reward types

-   Restore some or all player health.
-   Award a small amount of XP.
-   Offer a special item.
-   Offer a permanent level-up-style upgrade.

Do not create a large inventory system. Rewards should be applied
immediately or offered as a simple choice.

### Room clear logic

A room is considered cleared when all active enemies in that room have
been defeated. Once cleared: - Stop spawning enemies in that room. -
Open any doors that were locked for combat. - Roll a chance to spawn an
ordinary chest. - Allow the player to explore and leave.

------------------------------------------------------------------------

## 9. Puzzles

There should be approximately one small puzzle per floor. The main game
remains combat-focused.

Puzzle examples: - Find a key to open a locked door. - Activate switches
in a particular order. - Move a crate onto a marked floor tile. - Light
three Christmas candles. - Activate magical seals.

Puzzle requirements: - One clear objective at a time. - Simple visual
feedback when an action is correct. - No complex physics or timing
puzzles. - Puzzles should take roughly 30--90 seconds. - Prefer optional
rewards or a short route-opening task rather than a long puzzle that
interrupts the action.

------------------------------------------------------------------------

## 10. Controls

Suggested desktop keyboard controls:

  Action                             Key
  ---------------------------------- --------------------
  Move                               WASD or arrow keys
  Attack with candy-cane sword       Space
  Use special item                   E
  Interact / open chest / use door   F
  Pause                              Escape

Show the controls on a simple title/help screen. Prevent movement and
attacks while menus, level-up choices, or pause screens are open.

------------------------------------------------------------------------

## 11. User interface

Keep the HUD simple and readable.

Display: - Player health bar and numeric health. - XP bar and current
level. - Equipped special-item icon and cooldown indicator. - Boss name
and health bar during boss encounters. - Brief pickup and reward
messages.

Use a small, clear icon for each special item. Do not overload the
screen with inventory panels or statistics.

Include: - Title screen with a Start button. - Brief control
instructions. - Pause screen with Resume and Restart. - Victory screen
after Krampus is defeated. - Game-over screen with Restart.

------------------------------------------------------------------------

## 12. Room and encounter design

-   Rooms should be small enough that the player can see most or all of
    the combat space.
-   Use simple rectangular or square layouts.
-   Doors should be visually obvious.
-   During combat, selected doors may close until the room is cleared.
-   Avoid enemies spawning directly on top of the player.
-   Place enemies with enough separation that their attack patterns are
    readable.
-   Boss rooms should be larger and visually distinct.
-   Boss rooms should have clear boundaries and enough space to dodge
    attacks.
-   Use a fixed number of enemies per room, authored in advance.

The prototype does not need a minimap initially. If navigation proves
confusing during testing, add a simple floor/room indicator rather than
a complex map system.

------------------------------------------------------------------------

## 13. Technical implementation requirements

### Suggested architecture

Keep the code modular and understandable. Suggested modules/classes: -
`Game`: overall state and main update loop. - `Player`: movement,
health, facing, sword attack, XP, level, special item. - `Enemy`: shared
health, damage, movement, and state handling. - Specific enemy
configurations for each monster type. - `Boss`: boss health, attacks,
defeat sequence, and optional phases. - `Room`: layout, doors, enemies,
puzzle, and chest logic. - `Floor`: room collection, theme, progression,
and boss. - `Pickup`: health, XP, and special-item pickups. - `HUD`:
health, XP, item, boss bar, and messages. - `Input`: keyboard state and
interaction handling.

### Update and collision

-   Use a straightforward frame update loop.
-   Use simple 2D-plane movement in the X/Z plane (or X/Y plane,
    consistently).
-   Use simple circle/rectangle collision checks.
-   Use simple projectile movement and distance checks.
-   Avoid rigid-body physics.
-   Keep enemy pathfinding simple: direct movement toward the player
    where appropriate, with basic obstacle avoidance or pre-authored
    movement lanes.
-   Use cooldown timers for attacks and special items.

### Game states

At minimum: - Title screen. - Playing. - Level-up selection. - Paused. -
Boss defeated / reward. - Game over. - Victory.

### Scratch-friendly constraint

For every mechanic, the implementation should be explainable as a small
set of variables and rules. Avoid: - Procedural generation. - Complex
inheritance-heavy gameplay systems. - Advanced navigation meshes. -
Physics simulations. - Multiplayer or online features. - Large
randomized loot systems. - Skill trees with many branches.

Three.js should primarily provide rendering, animation, lighting, and
scene management. The game rules should remain simple and
engine-independent wherever practical.

------------------------------------------------------------------------

## 14. Audio and feedback

Use simple sound effects, with optional background music: - Sword swing
and hit. - Enemy hit and defeat. - Mince pie landing and explosion. -
Chest opening. - XP/level-up sound. - Boss introduction. - Boss damage
and defeat. - Door opening. - Special-item activation.

Visual feedback: - Brief hit flash when an enemy takes damage. - Small
damage number or hit effect. - Clear attack wind-up indicators. - Chest
opening animation. - XP pickup or level-up effect. - Brief screen shake
for large boss attacks, used sparingly.

If suitable audio assets are unavailable, use simple synthesized effects
or leave clearly marked placeholders. Do not let audio work block core
gameplay.

------------------------------------------------------------------------

## 15. Scope and build order

Build in stages so that a playable version exists early.

### Stage 1 --- Playable core

-   Top-down room.
-   Player movement and facing.
-   Candy-cane sword attack.
-   One basic enemy.
-   Health and damage.
-   Enemy defeat.

### Stage 2 --- Game loop

-   Room doors and transitions.
-   Multiple enemies.
-   Room-clear logic.
-   Occasional treasure chest.
-   XP and level-up choices.

### Stage 3 --- Content

-   All five ordinary enemy types plus Gingerbread Grunt.
-   Five floor themes.
-   Five floor layouts.
-   One puzzle per floor.
-   Four floor bosses and Krampus.

### Stage 4 --- Items and rewards

-   Four reusable special items.
-   Item replacement.
-   Cooldowns.
-   Boss treasure chests and XP rewards.
-   Floor exits.

### Stage 5 --- Polish

-   Unique enemy and boss animations.
-   Krampus phase transition.
-   HUD, title, pause, game-over, and victory screens.
-   Sound and visual effects.
-   Playtesting and balancing.

------------------------------------------------------------------------

## 16. Acceptance criteria

The prototype is considered complete when:

1.  The player can start the game and understand the controls.
2.  The elf moves in four directions and faces the correct direction.
3.  The candy-cane sword attacks in the facing direction.
4.  The player can take damage, lose health, and be defeated.
5.  Enemies have distinct appearances and simple, recognizable attack
    behaviors.
6.  The player earns XP and can choose upgrades when leveling up.
7.  Movement speed does not increase through upgrades.
8.  The player can carry one reusable special item at a time and replace
    it with another.
9.  Rooms connect through doors and can be cleared.
10. Ordinary chests sometimes appear after rooms are cleared.
11. Each floor has a small puzzle.
12. Each floor ends in a boss encounter.
13. Every boss has a distinct death animation.
14. Every boss defeat produces a guaranteed treasure chest, a large XP
    reward, and an exit to the next floor.
15. Krampus is the only multi-phase boss.
16. Defeating Krampus triggers a clear victory sequence.
17. The game can be completed from start to finish across all five
    floors.
18. The core gameplay rules remain simple enough to explain and recreate
    in Scratch using sprites, variables, conditions, and broadcasts.

------------------------------------------------------------------------

## 17. Implementation guidance to the coding agent

Prioritize a complete, playable game over elaborate graphics or
excessive content. Use simple geometry and placeholder models initially,
then improve the visual quality without changing the underlying rules.

Do not silently add complex mechanics. If a feature would make the game
significantly harder to recreate in Scratch, choose a simpler
implementation.

Make sensible decisions for unspecified details, keep the code
organized, and document the main gameplay variables and state
transitions so the project can be used as a learning reference.
