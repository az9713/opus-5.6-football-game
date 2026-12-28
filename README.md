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

### Your first match, step by step

For the first match, choose **You play: Home**, **Amateur**, and **Switch player in defence: Automatic**.

1. **Find your player.** You control the player with the orange ring and the arrow above the head. The card at the bottom left shows the name and the energy bar.
2. **Know your direction.** In the first half, the Home team attacks to the right. The teams change ends at half-time.
3. **Take the kick-off.** If the ball is yours, press **Space** to pass. All your free kicks, corners and throw-ins also wait for you. After about 12 seconds, the computer takes them.
4. **Move.** Use **W A S D** or the arrow keys. Hold **Shift** to sprint. Sprinting uses energy, so release **Shift** when you do not need speed.
5. **Pass.** Hold a direction towards a team-mate and press **Space**. Hold the key longer to reach a team-mate who is farther away. You then control the player who receives the ball.
6. **Go forward.** Press **I** for a through ball into the space in front of a team-mate. Near the side line and close to the goal, press **L** to cross the ball to the middle.
7. **Shoot.** Go near the goal, hold **K** for a short time (about 0.3 seconds), then release it. A longer press makes the shot faster but higher. After about 0.7 seconds, most shots go over the goal. Hold up or down at the same time to aim at a corner of the goal. This is harder for the keeper to reach, but more shots go wide.
8. **Defend.** Run between the ball and your goal. Press **L** or **U** when you are close to the ball to tackle. The slide tackle (**K**) reaches farther, but it causes more fouls and cards. Do not slide from behind.
9. **Change player.** The game gives you a better placed player in defence. Press **Q** to change player yourself.
10. **Pause.** Press **Esc** or **P**. The pause menu shows the statistics and the controls. There you can also substitute your most tired player, up to 5 times.

Your goalkeeper moves automatically. You only choose the dive at a penalty.

**If you lose the ball often:** pass earlier, and do not sprint towards an opponent. **If your passes go to the wrong player:** hold the direction until you release the pass key.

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
| Pause, continue | **Esc** or **P** | Start |
| All sound on or off | **M** | |
| Commentary voice on or off | **V** | |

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
| Pause | Tap the **II** button |
| Change the camera | Tap the **View** button |
| Sound | Use the volume buttons of the phone |

## Rules

**In the game:** goals and own goals, throw-ins, corners, goal kicks, offside (judged when the ball is kicked), direct free kicks, penalties, advantage, yellow and red cards, back-pass to the keeper, 5 substitutions, added time, half-time change of ends, penalty shoot-out.

**Not in the game:** handball, extra time, assistant referees, video review, injuries, indirect free kicks (offside and back-pass restarts can be shot directly), time limits for keepers and restarts, your own choice of substitute or formation, two-player mode, leagues and careers.

## How the other players think

The match is not scripted: no goal, pass or result is written in advance. The players follow rules, and the match develops from how those rules meet your actions and some chance. The players do not learn, and no AI model runs during the game. Claude wrote the rules when it built the game. They are ordinary code in [`src/sim/ai.js`](src/sim/ai.js).

### What decides the movement

**With the formulas:** [The mathematics of the moves](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html) has the same rules with the formulas, and also explains how the ball moves.

1. **Team plan, 10 times per second.** For each team, the code calculates who can reach the ball first. It gives out jobs: one player goes to the ball or presses its owner, a second player covers, and others mark opponents. Code: [`team`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L39-L49), [`press`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L87-L93). Formulas: [team plan](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#team-plan).
2. **Position, 60 times per second.** Each player has a home place from the formation, for example 4-3-3. That place moves with the ball, and changes between attack and defence. Code: [`shape`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L19-L37), [`players`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L51-L70). Formulas: [position](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#position).
3. **Movement without the ball.** Attackers look at 7 nearby places and choose one with space and a clear line for a pass. Sometimes they run behind the defence, and some runs start too early. That is how offsides happen. Code: [`support`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L94-L102). Formulas: [movement without the ball](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#without-the-ball).
4. **Decision with the ball, about 3 to 5 times per second.** The player compares a shot, a pass to each team-mate, a cross and 9 dribble directions. Each option gets a score: how much it helps to score a goal, against the risk of losing the ball. If no pass or shot has a better score, the player keeps dribbling. Code: [`carry`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L112-L124), [`options`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L104-L110), [chance of a goal, `xg`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L7-L11), [chance that a pass arrives, `lane`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L12-L16). Formulas: [decision](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#with-the-ball).
5. **The goalkeeper.** The keeper calculates where the shot will arrive, waits for a short reaction time, then moves or dives. At penalties, a computer keeper guesses a side. Code: [`keeperShot`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L133-L140). Formulas: [goalkeeper](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#goalkeeper).

To move a player, these rules choose only a target place and a speed. Two other parts turn that into movement:

- **Running:** the player speeds up, slows down and turns within limits, and players cannot overlap. Code: [`move`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/match.js#L56-L73). The full order of one step, 60 times per second, is in [`step`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/match.js#L39-L53). Formulas: [running](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#running).
- **The body on the screen:** the drawing code mixes the walk, jog, run and sprint clips to match the speed. Code: [`players.js`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/view/players.js#L43-L61). Formulas: [body](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#body).

**Example:** you run at a defender. One opponent presses you, and a second one covers the way to the goal. If you pass, the jobs change within a tenth of a second.

### Why each match is different

- **You:** the other players react to each move that you make.
- **Chance:** each match starts with a new random number. It makes small differences in decisions, kicks and tackles. Code: [the start number](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/main.js#L10), [`rng`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/match.js#L6). Formulas: [kick error and tackles](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#why-each-match-is-different).
- **Player ratings:** pace, passing, shooting, tackling and other skills differ for each player. Code: [`squad`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/data.js#L16-L26). Formulas: [ratings](https://az9713.github.io/opus-5.6-football-game/MOVEMENT-MATH.html#why-each-match-is-different).
- **Difficulty:** on lower levels, the opponents are slower, mark less closely and control the ball less well. Your own team-mates do not change. Code: [`vmax` and `ease`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/match.js#L27-L28).

### What is fixed

- **The rules of football**, such as offside and throw-ins.
- **Set positions** at restarts, for example at corners and in the free-kick wall. Code: [`shape`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L21-L29), [`takeRestart`](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/sim/ai.js#L144-L153).
- **The body movements.** Runs, kicks and dives are recorded or hand-made clips. The rules choose which clip plays and when. Code: [the list of clips](https://github.com/az9713/opus-5.6-football-game/blob/c07f98f53c5470173a83d756162ac780713f7a28/src/view/players.js#L63-L64).

**The limit:** the players have no long-term plan and do not notice your habits. If you find a trick that works, they do not adapt to it. The numbers in the rules were set by hand and tested with matches between two computer teams.

## Run it on your computer

You need [Node.js](https://nodejs.org) (tested with version 22).

1. Open a terminal in this folder.
2. Type `npm install`.
3. Type `npm start`. The browser opens `http://localhost:5270`.
4. Press `Ctrl+C` in the terminal to stop the game.

To play on a phone from your computer, type `npm run phone`. Then open the `Network` address that it prints, on a phone on the same Wi-Fi. While this command runs, each device on the same network can open the game.

The Blender source files and the raw movement recordings are not in this repo, so the scripts in `tools` do not run without them.

## Tests

- `npm test` runs 31 tests: 18 for the rules and 13 for the controls.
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
