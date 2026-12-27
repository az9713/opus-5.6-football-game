# HANDOFF - Opus 5.6 Football
The owner chose: code + free motion/body data. No Higgsfield, no paid services, few approvals. The owner also asked for Blender rigging (done).
Reference folders (the owner's, do not edit): ../chatgpt-vs-claude-make-fifa-prompt-potato, ../fc27-remake-claude-fable-5-2-higgsfield-tikoco
## State 2026-12-27: playable
- Start: `npm start` (port 5270). Player guide + licences: README.md. Design: docs/DESIGN.md.
- src/sim = rules + AI, no graphics, fixed 60 Hz, seeded. src/view = three.js. src/main.js = loop, cameras, HUD, menus.
- Rebuild body, rig and clips: `sh tools/build_all.sh <unzipped MakeHuman CC0 pack>` (needs Blender 5.3 + MPFB 2.0.18; set BLENDER_USER_RESOURCES to the profile with MPFB).
## Checks
- `npm test` (30 tests). `npm run matches` (AI v AI averages). `node tests/play.mjs <0.45|0.75|1|1.3> <matches>` (scripted player per difficulty).
- Browser: `?test` exposes window.G (m, view, pose, run, paused). `?test&auto&me=0&time=rain&a=3&b=5&half=4&win=pens&seed=6` skips the menu.
- Chrome slows a covered window to 1 frame/s. Bring it to the front before you measure fps.
## Facts that cost time
- Element ids: menu selects are `o_*`; the HUD card is `me`. A clash here left the player without control.
- The receiver ignores a stick still held from the pass (m.stick) and runs on to through balls (m.lead).
- `ease` in match.js makes levels below Professional easier. Default level: Semi-pro.
## Phone version (2026-12-27)
- `npm run phone` builds to dist/ and serves it on the local network (port 5270). Wi-Fi is a Public network in Windows, so the firewall must allow Node.js.
- src/touch.js = stick, buttons, taps. `?phone` forces touch controls on a computer; `?lite=1` or `?lite=0` sets the light graphics.
- `m.auto` = automatic switching in defence (menu option, on by default, also on the computer). `i.to` in the input = the tapped team-mate.
- Below 60 fps one frame holds several steps. The stick must stay in each step (fixed in main.js; before the fix players ran at about 0.3 m/s at 30 fps).
- Emulated phone (844x390, CPU slowed 4 times): 17 to 45 fps in different runs, 120 fps without the slowdown, about 0.8 million triangles. No real phone tested.
## Next
- The owner's phone: an iPhone (Safari). Waiting for the fps number, tap accuracy and button reach. If it holds 60 fps, try `?lite=0` (full graphics) and make it the default for fast phones.
- Cleanup waits for the owner's yes: scratchpad `video` and `out`, the build-check folder `ft27`, raw/*.blend1 (about 205 MB). The full paths are in the private project memory, not here. Keep `assets` and `blenderhome` there (needed to rebuild the player).
The owner plays it and reports feel: pass aim, player switching, difficulty. Those need a person.
## Open items
- Publishing: repo name `opus-5.6-football-game`, MIT licence, the two video pictures stay with credit. `.github/workflows/pages.yml` tests, builds and publishes the game and the journey. The build uses relative paths (`--base=./`). raw/ is in .gitignore because its .blend files contain a path from the build computer. The repo and the page are public. The title is a working title: the first title was "Full Time 27", and the owner will choose a new one.
- Do not run `npm ci`, also not with `--dry-run`, while the game server runs: it deleted part of node_modules.
- Teams score about three times their expected goals. Cause not known.
- Once, Escape showed the main menu and not the pause menu. Not reproduced, cause not known.
- The standing tackle and the keeper's throw have no clips of their own.
- The automatic pause when the phone turns upright is not tested.
- The Prompt Potato reference page has three errors. The owner decides if they are corrected.
## Measured on the final build
- Before the phone version: 25 of 25 tests passed. 114 fps over 20 s on the plain URL (1925x915 pixels, laptop with a separate graphics card, window in front). Built-in graphics chip not measured.
- AI v AI, 16 matches: 3.8 goals, 17 shots, 75% pass success, 2.6 offsides, 3.9 corners per match.
- Scripted player, 4 matches per level: 0.45 = 1 win, 1 draw; 0.75 = 1 draw; 1 = 1 win, 1 draw; 1.3 = 0. Dribble-only: 0.45 = 1 win, 3 draws; 0.75 = 3 draws, 1 loss.

- `DEVELOPMENT-JOURNEY.html`: how and why the game was built, from the two videos to the phone version (one file, pictures inside).
