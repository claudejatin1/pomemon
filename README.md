# Wildkin: Echoes of Elyndra

An original open-world creature-collecting RPG for desktop and mobile browsers, built with Three.js. All creatures, characters, places, music and sounds were made for this game, and everything is generated in code.

## Play

- **Quickest:** download `wildkin.html` and open it. It is the whole game in one file.
- **From source:** serve this folder and open it, for example `python3 -m http.server 8000`, then visit `http://localhost:8000`. Browsers do not load JavaScript modules from `file://`, so opening `index.html` directly will not work.

## What is in it

- Ten connected regions with towns, caves, a day and night cycle and weather
- 61 creatures across 16 types, with evolution by level, stone, friendship, night or place
- Turn-based battles with abilities, critical hits and six status effects
- Eight gyms, each with its own puzzle, leader and badge, then a championship
- A rival, the Eclipse Order, eight side quests and three legendary creatures
- Automatic saving in the browser, with a backup copy

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick |
| Run | Shift | Run button |
| Interact, confirm | E or Space | Hand button |
| Look around | Drag the mouse | Drag the right side |
| Menu | Escape | Menu button |
| Map, bag, quests, Kindex | M, B, Q, K | Menu |

## Cheat codes

Open Menu, then Settings, then Cheat codes, and enter a code. Enter it again to switch it off.

| Code | Effect |
| --- | --- |
| `COMETCANDY` | Unlimited Comet Candy, under Remedies. Each one raises a creature by one level, up to level 70. |
| `AURORAPRISM` | Unlimited Aurora Prisms, under Prisms. They catch any creature at any health, including the ones other trainers send out. Catching a trainer's last creature wins the battle. |

## Code

Plain ES modules with no build step. `js/main.js` runs the game loop and connects the systems.

| Area | Files |
| --- | --- |
| World | `world`, `worldData`, `terrain`, `flora`, `structures`, `sky`, `textures`, `kit` |
| Indoors | `zones`, `maps` |
| People and creatures | `player`, `npc`, `people`, `creatures`, `creatureModels`, `creatureAI`, `sculpt`, `rig` |
| Battle | `battle`, `battleUI`, `arena`, `moves`, `capture`, `evolution`, `fx` |
| Story and progress | `story`, `progress`, `inventory`, `saveSystem` |
| Interface | `ui`, `menus`, `icons`, `viewer`, `input`, `audio` |

After changing anything in `js/` or `style.css`, run the build below before pushing. It gives every file a new version in `index.html`, so players get the update on their next refresh, and rebuilds the single file: `npm i --no-save esbuild && node tools/bundle.mjs`.

## Licences

Three.js is MIT licensed (`vendor/`). The Lilita One and Nunito fonts load from Google Fonts under the SIL Open Font License, with system fonts as a fallback.
