# Opus 5.6 Football

**Play it now: https://az9713.github.io/opus-5.6-football-game/**

Opus 5.6 Football is an 11 against 11 football game for the browser. You control one player at a time, and the computer moves the others. All clubs, players and sponsors are invented.

[![A goal replay: the ball is in the net, with the score, the radar and the player card on the screen](shot-play.jpg)](https://az9713.github.io/opus-5.6-football-game/)

The match rules and the computer players are plain JavaScript. three.js draws the picture. Blender scripts built the players. No paid service was used.

**How it was made:** [Development journey](https://az9713.github.io/opus-5.6-football-game/DEVELOPMENT-JOURNEY.html). The page covers the two videos, the design, the technical decisions, the tests, what went wrong, and what is still not checked.

## Where the idea came from

Two videos inspired this game. Thank you to their creators.

- [ChatGPT vs Claude Make FIFA From Scratch](https://www.youtube.com/watch?v=w6H_uKJW9ek) by [Prompt Potato](https://www.youtube.com/@ThePromptPotato)
- [I Recreated FIFA 27 Using Only AI](https://www.youtube.com/watch?v=TCd--E3qyiU) by [Tikoco](https://www.youtube.com/@tikocoAI), with build notes in a [blog post](https://higgsfield.ai/@tikoco/blogs/how-i-built-an-11v11-football-game-in-unreal-engine-5-with-claude-and-higgsfield)

The game contains no code, models or images from the two videos. The development journey shows one picture from each video.

This project is not connected with, or approved by, FIFA, EA or the creators of the two videos.

## How to play

### Requirements

- A desktop browser with WebGL (tested in Chrome).
- A keyboard. The game also accepts a gamepad, but no real gamepad was tested.

### Start a match

1. Open https://az9713.github.io/opus-5.6-football-game/ in a desktop browser.
2. Choose the clubs, the difficulty and the half length. **Amateur** is the easiest level.
3. Select **Kick off**.

A half takes 2, 4, 6 or 10 real minutes. The match clock still goes to 90:00.

### Controls

You control the player with the orange ring.

| Action | Keyboard | Gamepad |
|---|---|---|
| Move | **W A S D** or the arrow keys | Left stick |
| Sprint | **Shift** | RT |
| Pass. Without the ball: switch player | **Space** or **J** | A |
| Shoot (hold for power). Without the ball: slide tackle | **K** | B |
| Lob or cross. Without the ball: standing tackle | **L** | X |
| Through ball | **I** | Y |
| Standing tackle | **U** | X |
| Switch player | **Q** | RB |
| Jockey (hold) | **E** | LT |
| Camera | **C** | |
| Replay (when play is stopped) | **R** | |
| Pause | **Esc** | Start |
| Sound, commentary | **M**, **V** | |

At a penalty, hold left or right to pick the side, then hold and release the shoot key. When you defend, hold left or right to dive that way.

When the other team has the ball, the game gives you a player who can reach it much sooner. To change this, use **Switch player in defence** in the menu.

## Play on a phone

The phone version was tested only in phone emulation, not on a real phone.

1. On the phone, open https://az9713.github.io/opus-5.6-football-game/.
2. Turn the phone sideways.

On an iPhone, open the address in Safari, then use Share and **Add to Home Screen**. Start the game from that icon to play without the Safari bars.

| Action | Touch |
|---|---|
| Move, sprint | Put your left thumb anywhere on the left side and push. Push past the ring to sprint |
| Pass | Tap a team-mate, or use the Pass button with the stick |
| Lob or cross | Hold your finger on a team-mate, then let go |
| Shoot | Hold Shoot for power, then let go |
| Through ball | Through button with the stick |
| Defend | The buttons become Switch, Slide and Tackle. Tap a player to take over that player |
| Skip a replay | Tap |

## Rules

**In the game:** goals and own goals, throw-ins, corners, goal kicks, offside (judged when the ball is kicked), direct free kicks, penalties, advantage, yellow and red cards, back-pass to the keeper, 5 substitutions, added time, half-time change of ends, penalty shoot-out.

**Not in the game:** handball, extra time, assistant referees, video review, injuries, indirect free kicks (offside and back-pass restarts can be shot directly), time limits for keepers and restarts, your own choice of substitute or formation, two-player mode, leagues and careers.

## Run it on your computer

You need [Node.js](https://nodejs.org) (tested with version 22).

1. Open a terminal in this folder.
2. Type `npm install`.
3. Type `npm start`. The browser opens `http://localhost:5270`.
4. Press `Ctrl+C` in the terminal to stop the game.

To play on a phone from your computer, type `npm run phone`. Then open the `Network` address that it prints, on a phone on the same Wi-Fi. While this command runs, each device on the same network can open the game.

The Blender source files and the raw movement recordings are not in this repo, so the scripts in `tools` do not run without them.

## Tests

- `npm test` runs 30 tests: 18 for the rules and 12 for the controls.
- `npm run matches` plays computer matches without graphics and prints the averages.

## Credits and licences

The code and the parts made for this game have the [MIT licence](LICENSE). The other parts keep their own licences.

| Part | Source | Licence |
|---|---|---|
| Recorded movement (walk, run, pass, shot and others) | Carnegie Mellon University motion capture database, BVH conversion by B. Hahne, downloaded from the GitHub copy [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap) | Free for research and commercial projects. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| Base body, skin and hair images | MakeHuman system assets | CC0 (public domain) |
| three.js, Vite | npm | MIT |
| Blender with the MPFB add-on | Build tools only, not part of the game files | GPL |
| Two video pictures in the development journey | Prompt Potato and Tikoco | They belong to their creators. The MIT licence does not include them. |
| Dives, slide, header, throw-in, catch, keeper stance, bicycle kick, card and cheer | Posed by hand on a Blender control rig | Made for this game (MIT) |
| Kits, eyes, stadium, grass, crowd, sound | Made in code | Made for this game (MIT) |
