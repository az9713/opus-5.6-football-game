# HANDOFF - Opus 5.6 Football
**Read this first in each new session.** There is no CLAUDE.md in this repo. The player guide is README.md, the design is docs/DESIGN.md, the formulas are in MOVEMENT-MATH.html, and the full history is DEVELOPMENT-JOURNEY.html.

## Current state (verified 2026-12-28)
- The game is finished, public and playable: https://az9713.github.io/opus-5.6-football-game/ (repo: https://github.com/az9713/opus-5.6-football-game, branch `main`, MIT licence).
- Each push to `main` starts `.github/workflows/pages.yml`: 31 tests, build, then publish of the game, the journey page and the mathematics page only. The run for commit `74c34cd` passed. The live mathematics page and the live game script contain the changes of 2026-12-28. One earlier run failed with `No artifacts named "github-pages" were found`, although tests and build passed; the next push published correctly.
- README.md has a first-match guide, all controls, and "How the other players think": the rules in words, with links to exact code lines. MOVEMENT-MATH.html has the same rules with the formulas (MathJax from a CDN), because the GitHub phone app does not show formulas in README.md. The code links point to commit `c07f98f`. Each of the 66 formulas has a "Why" list below it (90 reasons, with examples calculated from the code). The page says that most numbers were set by hand; do not add reasons from real football without a source. If the rules in src/ change, update both files. Then calculate the examples again.
- Difficulty changes only the computer team (commit `c07f98f`, `press` and `carry` in src/sim/ai.js). Before, it also changed the tackles of the own team-mates and the decisions of the own keeper with the ball at the feet. A test in tests/human.test.mjs checks the tackles; the keeper part has no test. No code in src/ changed after that commit.
- Decided by the owner: the title stays "Opus 5.6 Football" (the first title was "Full Time 27"). README.md only, no README.html. The two video pictures stay, with credit. No Higgsfield and no paid services.
- Not in the repo: `raw/` (in .gitignore), because its .blend files contain a path from the build computer. It exists only on the build computer.

## Next task
- **Start here: ask the owner for play feedback, then fix what they report.** No person has reported yet how the game feels. Ask about pass aim, player switching, difficulty and sound. Change numbers in src/sim, run the checks below, then push.
- iPhone test (Safari, live page): ask for the fps number, tap accuracy and button reach. If it holds 60 fps, try `?lite=0` (full graphics) and make it the default for fast phones.
- Offered, not decided: make long shot presses less extreme. Measured on simulated shots at the middle of the goal, from 13 and 19 m, no keeper in the way: hold 0.3 s = 1 to 7% over the goal, 0.5 s = 11 to 22%, 0.7 s = about 58%, 0.8 s or more = 93 to 98%. The height is set in `humanKick` in src/sim/match.js.
- Mathematics page: ask the owner if the formulas look correct in Safari on the phone. Checked only in Chrome at a phone size of 402 px: no errors, no formula wider than the screen (checked again with the "Why" lists on 2026-12-28). Chrome shows one warning: the MathJax font file is 4.1.3 and the page uses 4.0.0.
- If the owner asks for something else, that comes first.

## Open faults and gaps
- Teams score about three times their expected goals. Cause not known.
- Once, Escape showed the main menu and not the pause menu. Not reproduced, cause not known.
- The standing tackle and the keeper's throw have no clips of their own.
- Not tested: a real phone, a real gamepad, the built-in graphics chip, sound by ear, the automatic pause when the phone turns upright.

## Run and check
- `npm start` (port 5270). `npm run phone` builds and serves on the local network. Windows must allow Node.js through the firewall for a Public network.
- `npm test` (18 rule tests, 13 control tests). `npm run matches` (AI v AI averages). `node tests/play.mjs <0.45|0.75|1|1.3> <matches>` (scripted player per difficulty).
- Browser: `?test` exposes window.G (m, view, pose, run, paused). `?test&auto&me=0&time=rain&a=3&b=5&half=4&win=pens&seed=6` skips the menu. `?phone` forces touch controls. `?lite=1` or `?lite=0` sets the light graphics.
- Before a push: search the files for names, computer paths and device models. The owner wants no personal details in the docs.

## Code map
- src/sim = rules + AI, no graphics, fixed 60 Hz, seeded. src/view = three.js. src/main.js = loop, cameras, HUD, menus. src/touch.js = phone stick, buttons, taps.
- Rebuild body, rig and clips: `sh tools/build_all.sh <unzipped MakeHuman CC0 pack>` (needs raw/, Blender 5.3 and MPFB 2.0.18; set BLENDER_USER_RESOURCES to the profile with MPFB).

## Facts that cost time
- Do not run `npm ci` while the game server runs, also not with `--dry-run`: it deleted part of node_modules. To test a clean install, copy the files to another folder first.
- Chrome slows a covered window to 1 frame/s. Bring it to the front before you measure fps.
- Element ids: menu selects are `o_*`; the HUD card is `me`. A clash here left the player without control.
- The receiver ignores a stick still held from the pass (m.stick) and runs on to through balls (m.lead).
- `ease` in match.js makes levels below Professional easier. Default level: Semi-pro.
- `m.auto` = automatic switching in defence (menu option, on by default). `i.to` in the input = the tapped team-mate.
- Below 60 fps one frame holds several steps. The stick must stay in each step (before the fix, players ran at about 0.3 m/s at 30 fps).
- The build uses relative paths (`--base=./`), because the page is in a subfolder of the site.

- Formulas: GitHub's converter leaves ```math blocks inside lists as plain code, and the GitHub phone app shows all formulas as source text. Put formulas only in MOVEMENT-MATH.html.
- MathJax 4 with `displayOverflow: 'linebreak'` prints parts of an `aligned` block on top of each other on a narrow screen. Use one `\[...\]` for each line, with the label in HTML.

## Measured (2026-12-28)
- Scripted player, 8 matches per level, before and after commit `c07f98f` (won-drawn-lost): 0.45 = 2-2-4, then 1-3-4; 0.75 = 0-2-6, then 0-3-5; 1.3 = 0-0-8 both times. Too few matches to show a real effect. Level 1 was not run, because the change does nothing there. Run the levels at the same time: 6 runs of 8 matches took 42 s.

## Measured (2026-12-27)
- Laptop with a separate graphics card, window in front: 114 fps over 20 s. Live page: about 144 fps in a short check.
- Emulated phone (844x390, CPU slowed 4 times): 17 to 45 fps, 120 fps without the slowdown.
- AI v AI, 16 matches: 3.8 goals, 17 shots, 75% pass success, 2.6 offsides, 3.9 corners per match.
- Scripted player, 4 matches per level: 0.45 = 1 win, 1 draw; 0.75 = 1 draw; 1 = 1 win, 1 draw; 1.3 = 0. Dribble-only: 0.45 = 1 win, 3 draws; 0.75 = 3 draws, 1 loss.

## How the work was done
- Skills used: superpowers:brainstorming (plan), dev-journey (the journey page), handoff-after-clear (this file). No other skill was used for the "Why" lists or the difficulty change. Always on: ponytail (smallest change that works) and asd-ste100 (short, plain English).
- Small measuring scripts were temporary. The shot test puts one player with the ball at 13 or 19 m, calls `m.step({ mx: 1, mz, release: { shoot: seconds } })` for 150 seeds, and records the ball height at the goal line. `free()` in tests/human.test.mjs gives the starting position.
- MOVEMENT-MATH.html was made one time by temporary scripts. Edit the HTML directly. The "Why" lists are `<ul class="why">` with one `<li><b>name</b>: reason</li>` for each formula, after the paragraph that defines the symbols.
- 2026-12-28: a temporary script calculated the examples in the "Why" lists. It used `solve`, `step` and `groundSpeed` from src/sim/ball.js, and the other formulas written again by hand. If a number in src/ changes, calculate the affected examples again.
- To move the code links after a change in src/: commit src first, replace the old full commit hash in README.md and MOVEMENT-MATH.html with the new one, and check that each function is still on its linked lines.
- Formula check (temporary script, 2026-12-28): copy src/sim to a temporary folder, export `threat`, `lane`, `open`, `options` and `press` from ai.js, write the formulas again from the page, and compare them with the code during simulated matches at 0.45, 0.75, 1 and 1.3. Agreed: running, turn limit, top speed, reach time, place value, pressure, goal chance, pass lane, pass score, home place (without defenders and keepers), press target, ball in air and on grass. Compared only by reading: goalkeeper, clip mixing, kick error, tackle, dribble, cover and mark.
- Cleanup of the temporary files from the build (2026-12-27) is finished. The MakeHuman pack and the Blender profile with MPFB are in `../player-build-files` on the build computer (`assets` and `blenderhome`).
