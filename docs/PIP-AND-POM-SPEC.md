# Christmas Dungeon Crawler: Two-Player Edition

## Game Development Specification --- Version 1.0

**Target:** Three.js browser prototype\
**Long-term goal:** Keep the game rules simple enough for a child to
understand and eventually recreate in Scratch or a similar visual
programming environment.

## 1. Game overview

Build a cheerful, colorful, Christmas-themed cooperative dungeon crawler
for two players sharing one computer. The players explore five dungeon
floors, fight Christmas-themed minions, collect treasure, gain
experience, solve one short puzzle per floor, collect outfits with
abilities, and defeat a boss to progress.

Priorities: - Two-player local cooperative play, not competitive play. -
Five distinct floors, each with its own minions, theme, puzzle, and
boss. - Independent player movement and camera views in one shared
world. - Fast, simple combat with clear visual warnings. - Permanent
candy-cane sword for each player. - One reusable special item per player
at a time. - Collectible outfits that change appearance and grant
abilities. - Individual health, XP, level, outfit collection, and
equipped special item. - Shared enemies, rooms, bosses, doors, puzzles,
and treasure. - Forgiving difficulty suitable for a young child. -
Simple, predictable mechanics that can later be rebuilt in Scratch.

Avoid procedural generation, multiplayer networking, advanced physics,
complex pathfinding, large inventories, and complicated AI.

## 2. Split-screen camera design

This is a key requirement.

-   Divide the game window into two equal side-by-side viewports.
-   Player 1 has a camera that follows Player 1; Player 2 has a separate
    camera following Player 2.
-   Both cameras render the same shared Three.js scene and authoritative
    game state.
-   Players can explore different rooms independently.
-   When both players are in the same room and within view, each camera
    must show both characters.
-   When players are far apart, each camera shows its own player's local
    surroundings.
-   Enemies, chests, doors, pickups, puzzles, and bosses are shared
    objects, not duplicated per player.
-   Both players can attack the same enemy or boss, open chests,
    interact with puzzle objects, and receive XP.
-   Use two viewports/scissor rectangles and two cameras. Do not create
    two independent game worlds.
-   Add a clear divider and player labels or color accents.

## 3. Visual style and world

-   Colorful, cheerful, cartoon-like low-poly 3D.
-   Festive Christmas fantasy: snow, lights, gifts, candy canes, toys,
    trees, ornaments, magical effects.
-   Funny and charming rather than frightening.
-   Large, recognizable characters with expressive faces and clear
    silhouettes.
-   Fixed top-down camera with a slight angle.
-   Four-direction movement and tile/grid-based rooms.
-   Small rooms connected by obvious doors.
-   Authored room layouts, not procedural generation.
-   Clear visual warnings for attacks and hazards.

Three.js should mainly provide rendering, models, lighting, and
animation. Keep game rules engine-independent and straightforward:
variables, conditions, timers, simple collision checks, projectiles, and
small enemy state machines.

## 4. Players and controls

Both players use the same basic character abilities. Use two cute
Christmas adventurer/rogue elf characters with distinguishable color
accents. Each carries a permanent candy-cane sword.

  Action                      Player 1   Player 2
  --------------------------- ---------- -------------
  Move up                     W          Up arrow
  Move down                   S          Down arrow
  Move left                   A          Left arrow
  Move right                  D          Right arrow
  Sword attack                F          Enter
  Special item                G          Right Shift
  Interact / chest / revive   E          Right Ctrl
  Wardrobe                    Q          Right Alt

Keep bindings configurable. Show controls on the title/help screen. If
Right Alt or Right Ctrl is unreliable on the target keyboard/browser,
choose convenient alternatives.

### Movement and combat

-   Four-direction movement, responsive, with minimal sliding.
-   Each player has their own position and facing direction.
-   Base movement speed does not increase through ordinary level-ups.
-   Press attack to swing the candy-cane sword in the facing direction.
-   Use a short directional hit area, clear animation, and cooldown.
-   Suggested starting health: 100 per player.
-   Suggested sword damage: 10; cooldown approximately 0.5 seconds.
-   Brief damage flash and temporary invulnerability after a hit.

### Knockdown and revive

-   At zero health, a player is knocked down rather than immediately
    ending the game.
-   The other player can stand nearby and hold their interact key
    briefly to revive them.
-   Revive restores some health.
-   Use a generous revive window.
-   If both players are knocked down, restart the current floor.
-   Keep collected outfits and permanent upgrades when restarting a
    floor.

## 5. Special items

Each player carries **one special item at a time**, separate from the
permanent sword.

-   Items are reusable and use cooldowns, not ammunition or durability.
-   Picking up a new special item replaces the currently equipped item.
-   Each player has an independent item slot and cooldown.
-   Show the equipped item and cooldown clearly in that player's HUD.

Initial catalogue:

1.  **Magic Snowball:** Fires a snowball in the facing direction;
    moderate damage; approximately 3-second cooldown.
2.  **Christmas Heart:** Restores 30 health up to maximum; approximately
    10-second cooldown. At full health it has no effect and does not
    start cooldown.
3.  **Star Shield:** Prevents incoming damage for approximately 4
    seconds; approximately 12-second cooldown; visible golden shield
    effect.
4.  **Peppermint Bomb:** Throws a bomb a short distance; it explodes
    after a brief delay and damages nearby enemies; approximately
    6-second cooldown.

## 6. XP and level-ups

Each player has individual XP, level, and upgrades. Both players receive
XP for enemies and bosses defeated during the shared floor, regardless
of who dealt the damage.

When a player levels up, show three clear upgrade choices with large
icons and short descriptions. Pause the whole game briefly if necessary
while a choice is made.

Upgrade pool: - **Bigger Heart:** Maximum health +20 and restore 20
health. - **Sharper Candy Cane:** Sword damage +3. - **Magical Power:**
Special-item damage +20%, where applicable. - **Quick Recovery:**
Special-item cooldowns reduced by 15%. - **Tough Elf:** Incoming damage
reduced by 1, minimum 1.

No ordinary movement-speed upgrades. Suggested XP thresholds: 100 XP for
the first level-up, then 150 additional XP for each subsequent threshold
(100, 250, 400, 600, etc.). Tune during playtesting.

## 7. Collectible outfits and abilities

Each player has their own outfit collection and can equip one outfit at
a time. Outfits change the character's appearance and grant an ability
while worn.

-   Players collect and equip outfits independently.
-   Change outfits from a simple wardrobe screen, preferably between
    rooms or in a safe area.
-   Show equipped outfit and its ability in the HUD/wardrobe.
-   Outfits are not permanently missable; allow revisiting floors or
    later reward opportunities.
-   Abilities should be useful but balanced so no single outfit is
    mandatory.

Initial outfit catalogue:

1.  **Snow Explorer:** Red winter outfit, scarf, gloves, snow boots.
    Snowball attacks deal half damage; slightly easier movement on ice.
2.  **Master Elf:** Smart green-and-red elf outfit. Candy-cane sword
    damage +20%.
3.  **Reindeer Rider:** Antlers and cozy brown coat. Short forward dash
    that knocks enemies back; has a cooldown.
4.  **Snowman Suit:** Cute snowman costume with coal buttons and
    carrot-nose hood. Occasionally freezes nearby enemies briefly when
    the player takes damage; use a cooldown.
5.  **Gingerbread Armour:** Gingerbread armor with icing details.
    Maximum health +20 and incoming damage reduced by 1.
6.  **Christmas Guardian:** Golden outfit decorated with stars.
    Periodically creates a shield that blocks one incoming attack;
    visible activation and cooldown.

Outfits can be found in boss chests, special ordinary chests, hidden
rooms, puzzle rewards, and exploration rewards. Suggested distribution:
Snow Explorer early Level 1; Master Elf Level 1 or 2; Reindeer Rider
Level 2 or 3; Snowman Suit Level 3; Gingerbread Armour Level 4;
Christmas Guardian Level 5. Ensure all are obtainable by the end. If a
player already owns an outfit offered as a reward, give an alternative
reward.

## 8. Dungeon structure and room rules

Five floors, approximately 3--5 rooms per floor: - Entrance room. -
Several combat/exploration rooms. - One short puzzle. - Distinct boss
room. - Boss encounter. - Guaranteed boss chest. - Exit to next floor.

Rooms and their enemies are shared. Either player can enter and trigger
a room's encounter. Do not spawn duplicate enemies for each player.

When all enemies in a room are defeated: - Mark the room cleared. -
Unlock doors locked for combat. - Sometimes spawn an ordinary chest (not
guaranteed). - Allow either player to open it. - Stop spawning enemies
in that room.

## 9. Five floors, minions, and bosses

Earlier minions may occasionally return on later floors, but keep enemy
variety manageable. All attacks should have clear warnings and be
avoidable.

### Level 1 --- Santa's Workshop

**Environment:** Wooden floors, toy shelves, presents, candy canes, warm
lights, festive machinery.

**Minions: Santas** - Small mischievous Santas walk toward players and
swing a sack or candy-cane stick. - Some throw presents that land and
explode after a visible warning. - Suggested health 25; damage 5.

**Boss: Mega Elf** - Huge comical elf with oversized boots and giant toy
hammer. - Slow hammer swings, ground stomps, occasional toy
projectiles. - Clear wind-up before heavy attacks; one phase. -
Suggested health 160. - Death: wobbles, drops hammer, shrinks/deflates
comically, disappears in festive sparkles.

### Level 2 --- The Elf Barracks

**Environment:** Elf quarters, toy training rooms, colorful bunks,
target boards, wrapped presents.

**Minions: Elves** - Small fast elves with wooden swords. - Some shoot
toy arrows; others throw bouncing baubles. - Use simple melee and ranged
variants. - Suggested health 30; damage 6.

**Boss: Small Santa** - Tiny Santa, surprisingly powerful. - Moves
quickly, throws presents, uses a short spinning attack and magical snow
blast. - One phase. - Suggested health 190. - Death: spins, loses hat,
tumbles into a pile of presents.

### Level 3 --- The Snow Kingdom

**Environment:** Snowy rooms, ice walls, frozen decorations,
snow-covered floors, blue magical lighting.

**Minions: Multiplied Santas** - A Santa can split into two smaller
Santas when hit or defeated. - Each original can split only once;
smaller Santas cannot split again. - Smaller Santas are faster but have
low health. - Suggested original health 40; damage 7. Smaller Santas: 12
health; damage 3.

**Boss: The Snowman** - Giant snowman. - Throws large snowballs at one
or both players. - Can roll across part of the arena and create
temporary icy patches. - Use visible target markers before snowballs
land. - One phase. - Suggested health 230. - Death: wobbles, loses
carrot nose and hat, collapses into a cheerful pile of snow.

### Level 4 --- The Frozen Forest

**Environment:** Snow-covered trees, frozen streams, ice caves, glowing
icicles, magical winter decorations.

**Minions: Magic Snowmen** - Small animated snowmen throw snowballs
toward players. - Some create short-lived freezing patches. - Some carry
small ice shields that occasionally block attacks. - Suggested health
40; damage 8.

**Boss: The Reindeer** - Large magical reindeer with glowing antlers and
festive harness. - Charges in a straight line after a visible wind-up. -
Uses close-range antler swings and a small burst of magical snow. - One
phase. - Suggested health 280. - Death: skids to a stop, shakes antlers,
disappears in snowflakes, leaving a festive bell.

### Level 5 --- The Christmas Tree Fortress

**Environment:** Magical fortress with enormous decorated trees,
ornaments, glowing stars, presents, dark green stone, colorful lights.

**Minions: Christmas Trees** - Animated trees with little legs walk
slowly toward players. - Throw exploding baubles. - Some fire star
projectiles. - Some perform a short circular pine-needle attack. - Use
simple variants with recognizable tree silhouettes. - Suggested health
50; damage 10.

**Boss: Master Santa** - Ultimate Christmas boss, much larger and more
powerful than ordinary Santas. - Uses giant presents, magical Christmas
explosions, and sleigh-based charges. - Can summon a small group of
Christmas Tree minions. - Two phases; this is the only multi-phase boss.

**Phase 1 --- Master Santa:** Physical attacks, present throwing, sleigh
charge. At 50% health, play a transition animation.

**Phase 2 --- Enraged Master Santa:** Glowing magical aura, larger
magical blasts, more frequent attacks. Keep patterns limited and clearly
telegraphed.

Suggested total health 400, split evenly between phases.

Death: magic bursts into colorful Christmas lights, hat flies into the
air, and Santa disappears in a shower of presents and stars.

## 10. Boss rules and rewards

Every boss follows this sequence: 1. Boss health reaches zero. 2. Boss
stops attacking and plays its unique death animation. 3. A guaranteed
treasure chest appears. 4. Both players receive a large XP reward. 5.
The exit to the next floor appears, or victory begins after Master
Santa. 6. Either player can open the chest.

Suggested boss XP, awarded to both players: - Mega Elf: 75 XP. - Small
Santa: 100 XP. - Snowman: 125 XP. - Reindeer: 150 XP. - Master Santa:
250 XP.

Boss chests have better rewards than ordinary chests. Rewards include
health restoration, XP, special items, or outfits. Each player can
collect outfit rewards independently.

## 11. Puzzles

One short, child-friendly puzzle per floor. The game is primarily action
and exploration.

Examples: - Find a key for a locked door. - Activate colored switches in
order. - Move a present onto a marked tile. - Light Christmas candles. -
Find and activate magical snowflakes or stars.

Requirements: - One clear objective at a time. - Obvious visual
feedback. - No complicated timing or physics. - Both players can help. -
Aim for 30--90 seconds. - Puzzles can open a route or reward a
chest/outfit.

## 12. Co-op behavior

-   Both players can damage the same enemies and boss.
-   Both receive XP for enemies and bosses defeated during the shared
    floor.
-   Either player can open chests or activate puzzle objects.
-   A knocked-down player can be revived by the other player holding
    interact nearby.
-   Revive restores some health and has a generous time window.
-   If both players are knocked down, restart the current floor.
-   Keep outfit collections and permanent upgrades on floor restart.
-   Do not punish the more experienced player for helping a beginner.

## 13. HUD and screens

Each half of the screen has its own HUD: - Player label/color. - Health
bar and numeric health. - XP bar and level. - Equipped special-item icon
and cooldown. - Equipped outfit icon and ability. - Short pickup,
level-up, and reward messages.

During boss fights, show boss name and health bar in both views,
synchronized to the same boss.

Screens: - Title screen and Start. - Brief controls screen. - Pause. -
Wardrobe. - Level-up choices. - Player knocked-down/revive state. -
Floor restart/game over. - Victory after Master Santa.

Use large readable text and icons; avoid dense menus.

## 14. Audio and visual feedback

Suggested sounds: - Sword swing and hit. - Enemy hit and defeat. -
Present landing and explosion. - Snowball throw and impact. - Chest
opening. - XP and level-up. - Outfit discovery/equip. - Boss
introduction and defeat. - Revive. - Door opening. - Special-item
activation.

Visual feedback: - Hit flash on damaged enemies. - Small damage numbers
or hit effects. - Clear attack wind-up indicators. - Exploding presents
and snowballs with visible blast areas. - Chest opening. - Outfit
ability activation. - Revive progress indicator. - Unique boss death
animations. - Colorful victory celebration.

Placeholder sounds are acceptable; audio must not block the playable
game.

## 15. Technical implementation

Suggested modules: - `Game`: overall state and update loop. - `World`:
shared dungeon state and room transitions. - `Player`: movement, health,
facing, sword, XP, level, item, outfit. - `Enemy`: shared health,
movement, attack, state behavior. - `Boss`: boss health, attack
patterns, death sequence, phase handling. - `Room`: layout, doors,
enemies, puzzle, chest logic. - `Floor`: room collection, theme,
progression, boss. - `Pickup`: health, XP, special items, outfit
rewards. - `Wardrobe`: outfit collection, selection, ability effects. -
`HUD`: two independent player HUDs and shared boss display. - `Input`:
separate keyboard mappings. - `CameraManager`: independent camera follow
and split-screen rendering.

Implementation requirements: - One shared Three.js scene and
authoritative game state. - Two cameras, each following its own
player. - Render the shared scene twice using two viewport/scissor
regions. - Simple 2D-plane movement in X/Z (or X/Y, consistently). -
Simple rectangle/circle collision. - Simple projectile movement and
distance checks. - Cooldown timers for attacks and abilities. - Direct,
predictable enemy movement. - Authored room layouts and enemy
positions. - No rigid-body physics or advanced navigation.

Game states: - Title. - Playing. - Level-up selection. - Wardrobe. -
Paused. - Boss defeated/reward. - Player knocked down/revive. - Floor
restart. - Victory.

## 16. Build order

### Stage 1 --- Two-player core

-   One shared room.
-   Two controllable characters.
-   Independent cameras and split-screen.
-   Both characters visible in both views when nearby.
-   Candy-cane sword attacks.
-   One simple enemy.
-   Health and damage.

### Stage 2 --- Shared dungeon

-   Room layouts and doors.
-   Shared enemies and room-clear logic.
-   Chests and basic rewards.
-   Knockdown and revive.
-   XP and level-up choices.

### Stage 3 --- Content

-   Five floor themes.
-   Five minion families.
-   Five bosses and death animations.
-   One puzzle per floor.
-   Floor transitions.

### Stage 4 --- Items and outfits

-   Four reusable special items.
-   Individual item slots and cooldowns.
-   Six collectible outfits.
-   Individual outfit collections and wardrobe.
-   Outfit abilities and visual effects.

### Stage 5 --- Polish

-   Two-player HUD.
-   Title, pause, wardrobe, level-up, restart, and victory screens.
-   Sound effects and visual effects.
-   Playtesting with a young child and difficulty adjustment.

## 17. Acceptance criteria

The game is complete when: 1. Two players can play simultaneously on one
keyboard. 2. The screen has two independent views and each camera
follows its own player. 3. Both characters appear in both views when
they are in the same room and within view. 4. World, enemies, rooms,
bosses, and rewards are shared rather than duplicated. 5. Both players
can move, attack, interact, and use special items independently. 6. Each
player has separate health, XP, levels, special item, and outfit
collection. 7. Each player has a permanent candy-cane sword and can
carry one reusable special item. 8. Players can collect and equip
outfits independently; outfits visibly change appearance and grant their
stated ability. 9. The five floors have the specified minion families
and bosses. 10. Snowmen throw snowballs. 11. Multiplied Santas split
only a limited number of times. 12. Each floor has a short puzzle and
boss encounter. 13. Every boss has a unique death animation and
guaranteed chest. 14. Boss defeats grant XP to both players and open the
next-floor exit. 15. Master Santa is the only multi-phase boss. 16.
Players can revive each other. 17. If both players are defeated, the
current floor restarts without deleting outfit collections or permanent
upgrades. 18. Defeating Master Santa triggers a clear victory sequence.
19. Core rules are simple enough to explain and eventually recreate in
Scratch with sprites, variables, conditions, broadcasts, and simple
collision detection.

## 18. Instructions to the coding agent

Build a complete, playable five-floor game, not merely a visual mockup.

Prioritize: 1. Correct two-player controls and independent cameras. 2.
Shared world and reliable room transitions. 3. Simple, responsive
combat. 4. All five floors, minions, and bosses. 5. XP, items, outfits,
and rewards. 6. Visual polish and sound.

Use placeholder geometry initially if needed, but ensure the game can be
completed from start to finish. Keep code organized, document main
variables and state transitions, and avoid mechanics that would be
difficult for a child to understand or recreate in Scratch.

Where details are unspecified, choose simple, forgiving defaults. Favor
clarity, cooperation, humor, and satisfying rewards over difficulty or
complexity.
