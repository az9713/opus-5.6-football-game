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

Each rule below has three parts: the words, the mathematics and a link to the code. The mathematics uses these symbols:

| Symbol | Meaning |
|---|---|
| $`x, z`$ | Place on the pitch in metres. The centre spot is $`(0, 0)`$. $`x`$ goes along the pitch and $`z`$ goes across it. |
| $`L = 52.5,\ W = 34,\ G = 3.66`$ | Half the pitch length, half the pitch width and half the goal width, in metres |
| $`s = \pm 1`$ | The direction in which the team attacks |
| $`f = s\,x`$ | Distance up the pitch: $`-L`$ at the team's own goal line, $`+L`$ at the other goal line |
| $`\mathbf p,\ \mathbf v`$ | Place and velocity of a player. $`\mathbf p^{*}`$ is the target place. |
| $`\Delta t = 1/60`$ | Length of one step in seconds |
| $`U`$ | A random number from 0 to 1, new each time |
| $`\delta`$ | Difficulty: Amateur 0.45, Semi-pro 0.75, Professional 1, World class 1.3 |
| $`E = 1.5\,\max(0,\ 1-\delta)`$ | How much easier the level is than Professional. For your own team, $`E = 0`$ in the formulas for marking and speed. |
| $`\mathrm{clamp}(v, a, b)`$ | $`v`$, but not less than $`a`$ and not more than $`b`$ |
| $`S(v;\,a, b) = u^2(3-2u)`$ | A smooth change from 0 (at $`v \le a`$) to 1 (at $`v \ge b`$), with $`u = \mathrm{clamp}\left(\frac{v-a}{b-a}, 0, 1\right)`$ |

The scores and "chances" in rules 3 and 4 are values that the rules compare. They are not measured from real football.

#### 1. Team plan, 10 times per second

For each team, the code calculates who can reach the ball first. It gives out jobs: one player goes to the ball or presses its owner, a second player covers, and others mark opponents. Code: [`team`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L39-L49), [`press`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L87-L93).

**Time to reach a place** $`\mathbf q`$, in seconds ([`eta`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L5)):

```math
T(\mathbf q) = 0.22 + \frac{\max(0,\ |\mathbf p + 0.25\,\mathbf v - \mathbf q| - 0.45)}{0.95\,v_{\max}} + T_{\text{busy}}
```

$`v_{\max}`$ is the top speed (see "Running" below). $`T_{\text{busy}}`$ is the time that is left in a kick, a tackle or another action. The player with the smallest $`T`$ gets the job.

**Target of each job.** $`\mathbf o`$ and $`\mathbf v_o`$ are the place and velocity of the opponent. $`\hat{\mathbf g}`$ is the direction from that opponent to the goal that the team defends, and $`D_g`$ is the distance to that goal. If the ball is loose, the cover player uses the place where that player can reach the ball.

```math
\begin{aligned}
\text{press:}\quad & \mathbf p^{*} = \mathbf o + 0.35\,\mathbf v_o + c\,\hat{\mathbf g} \\
\text{cover:}\quad & \mathbf p^{*} = \mathbf o + \mathrm{clamp}(5/D_g,\ 0,\ 0.6)\,D_g\,\hat{\mathbf g} \\
\text{mark:}\quad & \mathbf p^{*} = (1-w)\,\mathbf h + w\,(\mathbf o + 0.3\,\mathbf v_o + m\,\hat{\mathbf g})
\end{aligned}
```

For press, $`c = 1.15`$ m if the player is between the opponent and the goal and nearer than 3 m, or 0.2 m if not. For mark, $`\mathbf h`$ is the home place from rule 2. The gap $`m`$ and the weight $`w`$ depend on how deep the marking player is:

```math
\beta = S(-f;\ 5,\ 38), \qquad m = 1.4 + 3(1-\beta) + 3E, \qquad w = (0.35 + 0.55\,\beta)(1 - 0.6E)
```

Near their own goal, players mark more tightly. Code: [`press`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L87-L89), [cover](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L64), [mark](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L66).

#### 2. Position, 60 times per second

Each player has a home place from the formation, for example 4-3-3. That place moves with the ball, and changes between attack and defence. Code: [`shape`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L19-L37), [`players`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L51-L70).

$`F_x`$ and $`F_z`$ are the formation numbers of the player, from −1 to 1 ([`FORM`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/data.js#L2-L6)). $`b_f`$ is the distance of the ball up the pitch, and $`b_z`$ is its place across the pitch. The home place $`\mathbf h`$ is:

```math
\begin{aligned}
\text{attack:}\quad & f = 0.62\,b_f + 27F_x + 5, & z &= 0.84\,s\,W F_z + 0.16\,b_z \\
\text{defence:}\quad & f = 0.56\,b_f + 23F_x - 9, & z &= 0.60\,s\,W F_z + 0.34\,b_z
\end{aligned}
```

Then the code applies limits. For example, a defender stays at $`f \le \max(-6,\ b_f - 6)`$ in attack and at $`f \le \min(b_f - 3,\ 4)`$ in defence. In attack, a full-back on the side of the ball goes 9 m further up if $`b_f \gt -10`$.

The keeper stands on the line from the centre of the goal to the ball. If the ball is $`D`$ metres from the goal, the keeper stands $`\mathrm{clamp}(0.11D,\ 0.7,\ 11)`$ metres out, and not more than 5 m to the side.

#### 3. Movement without the ball

Attackers look at 7 nearby places and choose one with space and a clear line for a pass. Sometimes they run behind the defence, and some runs start too early. That is how offsides happen. Code: [`support`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L94-L102).

The 7 places are the home place and 6 places around it, 4.5 to 7.5 m away. The player chooses the place with the highest score:

```math
\text{score} = 0.6\,P_{\text{lane}} + \frac{n}{9} + 0.12\,[\text{home place}], \qquad n = \min(9,\ d_{\text{opponent}},\ 0.7\,d_{\text{team-mate}})
```

$`P_{\text{lane}}`$ is the chance that a pass arrives (rule 4). The two $`d`$ values are the distances from the place to the nearest opponent and to the nearest team-mate. A part in square brackets counts only if it is true. The player chooses again after $`0.45 + 0.4U`$ seconds.

The offside line and the limit for an attacker are:

```math
f_{\text{line}} = \max(f_{\text{second-last opponent}},\ b_f,\ 0), \qquad f \le f_{\text{line}} - 0.5 + 1.7\,[U > 0.72]
```

In about 28% of the choices, the limit is therefore 1.2 m past the offside line. Those are the runs that start too early. Code: [`offLine`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L35).

#### 4. Decision with the ball, about 3 to 5 times per second

The player compares a shot, a pass to each team-mate, a cross and 9 dribble directions. Each option gets a score: how much it helps to score a goal, against the risk of losing the ball. If no pass or shot has a better score, the player keeps dribbling. Code: [`carry`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L112-L124), [`options`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L104-L110), [chance of a goal, `xg`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L7-L11), [chance that a pass arrives, `lane`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L12-L16).

**Value of a place.** $`D`$ is a distance to the goal in which the sideways part counts 1.1 times ([`threat`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L6)):

```math
V(f, z) = 0.004 + A\left(0.055\,e^{-D/20} + 0.24\,e^{-D/7.5}\right)
```

```math
D = \sqrt{(L-f)^2 + (1.1z)^2}, \qquad A = \mathrm{clamp}\left(1 - \frac{0.35\,|z|}{L - f + 4},\ 0.15,\ 1\right)
```

**Chance that a pass arrives.** For each opponent, $`a`$ is the distance along the pass to the point nearest to that opponent. $`r`$ is the distance from the opponent to that point. The most dangerous opponent decides:

```math
P_{\text{lane}} = \min_{\text{opponents}} S\left(r - 0.7 - 5.2\,\max\left(0,\ \tfrac{a}{13} - 0.18\right);\ -2.2,\ 1.6\right)
```

The value 5.2 becomes 80% of that for an opponent beside the receiver (the last 3% of the pass). A high ball uses other numbers, and only opponents near its end count.

**Score of a pass** over the distance $`d`$. $`O`$ shows how free the receiver is, and $`d_{\text{opp}}`$ is the distance from the receiver to the nearest opponent. $`\rho`$ is the cost of a lost ball, which is highest near the player's own goal:

```math
\text{score} = q\,V_{\text{receiver}}\,(0.65 + 0.6\,O) - (1-q)\,\rho
```

```math
q = P_{\text{lane}}(1 - 0.004d), \qquad O = S(d_{\text{opp}};\ 1,\ 7), \qquad \rho = 0.011 + 0.05\,e^{-(f+L)/14}
```

A pass to the keeper gets half the value. High balls and through balls use the same form with other numbers.

**Chance of a goal from a shot.** $`\alpha`$ is the angle of the goal mouth in radians, seen from the ball. $`k`$ is the number of opponents in the line of the shot, without the keeper:

```math
x_G = 0.8\left(1 - e^{-1.1\,\alpha^{1.9}}\right) \cdot 0.62^{k} \cdot (1 - 0.3P)
```

```math
\alpha = \left|\arctan\frac{z+G}{L-f} - \arctan\frac{z-G}{L-f}\right|, \qquad P = \mathrm{clamp}\left(\frac{3.2 - d_{\text{opp}}}{3},\ 0,\ 1\right)
```

$`P`$ is the pressure from the nearest opponent. If the keeper is far out of the goal and the ball is past the keeper, the first part doubles, up to 0.95.

**The other scores:**

```math
\begin{aligned}
\text{shot:}\quad & 1.05\,x_G + 0.006 \quad (\text{less than 31 m from the goal, and } x_G > 0.035) \\
\text{cross:}\quad & 0.018 + 0.05\,O \quad (\text{less than 22 m from the goal line, and } |z| > 11) \\
\text{dribble:}\quad & 1.02\,c\,V - 0.016\,(1-c), \quad c = S(n;\ 0.8,\ 5.5)
\end{aligned}
```

For a dribble, $`V`$ is the value of the place 6 m ahead, and $`n`$ is the space around the way to it. The 9 directions are 0.55 rad (about 32°) apart.

**Choice.** A random factor changes the score of each shot, pass and cross. A lower difficulty makes it larger:

```math
\text{score} \leftarrow \text{score} \cdot \left[1 + (U_1 + U_2 - 1)\,(0.35 + 0.3(1-\delta))\right]
```

The player kicks if the best score is more than 1.02 times the best dribble score. In the first 0.5 s with the ball, it must be more than 1.35 times. A pass gets a bonus of 0.004 under high pressure, and 0.004 after 2.2 s with the ball. Two exceptions come first: a player in trouble can kick the ball out of play or far up the pitch.

#### 5. The goalkeeper

The keeper calculates where the shot will arrive, waits for a short reaction time, then moves or dives. At penalties, a computer keeper guesses a side. Code: [`keeperShot`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L133-L140).

The reaction time in seconds depends on the keeper rating $`g`$. The last part is only for the keeper of the computer team:

```math
t_{\text{react}} = 0.17 + 0.004\,(100 - g) + 0.08\,(1-\delta)
```

At a penalty, or for a shot with $`x_G \gt 0.7`$, it is 0.05 s. The keeper then calculates when and where the ball will pass, on a straight line, without the curl:

```math
t_c = \frac{x_k + 0.1s - x_b}{v_{b,x}}, \qquad z_c = z_b + v_{b,z}\,t_c, \qquad n = \max(0,\ |z_c - z_k| - 1.35)
```

$`n`$ is the distance that the arms cannot cover. If the ball will pass less than 0.7 m away, the keeper only steps across. If not, the keeper dives when $`n \gt 1`$ or $`t_c \lt \max(0.42,\ n/4 + 0.1)`$. The speed of the dive is:

```math
v_{\text{dive}} = \mathrm{clamp}\left(\frac{n}{\mathrm{clamp}(t_c,\ 0.12,\ 0.55)} + 0.5,\ \ 0.5,\ \ 4.4 + 0.012g\right)
```

A ball higher than 1.05 m gets a high dive. At penalties, a computer keeper chooses the correct side with a chance of 0.46.

If the hands reach the ball, the chance of a save depends on the ball speed $`v`$ in m/s. The last part is again only for the computer team ([`save`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L191-L197)):

```math
\begin{aligned}
P_{\text{save}} &= \mathrm{clamp}(h,\ 0.3,\ 0.97) \\
h &= 1.08 + 0.006\,(g-80) - 0.018\,\max(0,\ v-17) \\
&\quad - 0.12\,[\text{shot less than 0.4 s ago}] + 0.06\,(\delta-1)
\end{aligned}
```

To move a player, these rules choose only a target place and a speed. Two other parts turn that into movement:

#### Running

The player speeds up, slows down and turns within limits, and players cannot overlap. Code: [`move`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L56-L73). The full order of one step, 60 times per second, is in [`step`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L39-L53).

**Top speed** in m/s, from the pace rating and the stamina $`\sigma`$ (0.3 to 1). The factor $`k_\delta`$ is 1 for your team ([`vmax`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L27)):

```math
v_{\max} = \big(6.7 + 0.055\,(\text{pace} - 60)\big)\,(0.86 + 0.14\,\sigma)\,k_\delta, \qquad k_\delta = 0.94 + 0.045\,\delta - 0.1E
```

**Speeding up, slowing down and changing direction.** $`d`$ is the distance to the target, and $`v_{\text{rule}}`$ is the speed that the rule chose. The part $`3d`$ slows the player near the target:

```math
\mathbf u = \min(v_{\text{rule}},\ v_{\max},\ 3d)\ \frac{\mathbf p^{*} - \mathbf p}{d}
```

```math
\mathbf v \leftarrow \mathbf v + (\mathbf u - \mathbf v)\,\min\left(1,\ \frac{a\,\Delta t}{|\mathbf u - \mathbf v|}\right), \qquad \mathbf p \leftarrow \mathbf p + \mathbf v\,\Delta t
```

The limit $`a`$ is 11.5 m/s², or 9.5 m/s² with the ball. During a kick or a tackle it is 7 m/s², and the wanted speed is 45%, or 0 in actions such as a throw-in. A slide and a dive have their own speeds. A slide has $`7.6\,(1 - 0.9t)`$ m/s for 0.55 s.

**Turning the body.** $`\theta`$ is the direction in which the player faces. The difference is always the shorter way around:

```math
\theta \leftarrow \theta + \mathrm{clamp}(\theta^{*} - \theta,\ -\omega\,\Delta t,\ \omega\,\Delta t), \qquad \omega = 10 \text{ rad/s, or } 7.5 \text{ rad/s with the ball}
```

**No overlap.** If two players are $`d \lt 0.62`$ m apart, each one moves $`(0.62 - d)/2`$ away from the other.

#### The body on the screen

The drawing code mixes the walk, jog, run and sprint clips to match the speed. Code: [`players.js`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/view/players.js#L43-L61).

**Which clips.** $`v`$ is the speed of the player, smoothed over a short time. The clips have the speeds $`v_i`$ = 1.25 (walk), 2.8 (jog), 3.8 (run) and 6.4 m/s (sprint) in this calculation. Between two of them, the weight of the faster clip is:

```math
k = \mathrm{clamp}\left(\frac{v - v_i}{v_{i+1} - v_i},\ 0,\ 1\right)
```

**Mixing two poses.** Each joint rotation is a quaternion $`\mathbf q`$, four numbers that describe a rotation in 3D. The sign is chosen so that the joint turns the shorter way ([`nl`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/view/players.js#L66)):

```math
\mathbf q = \frac{(1-k)\,\mathbf q_i \pm k\,\mathbf q_{i+1}}{\left|(1-k)\,\mathbf q_i \pm k\,\mathbf q_{i+1}\right|}
```

**Steps that match the speed.** $`\ell_i`$ is the distance that clip $`i`$ covers in one cycle. $`\varphi`$ is the place in the cycle, from 0 to 1, and $`\Delta t`$ is here the time of one picture:

```math
\ell = \big((1-k)\,\ell_i + k\,\ell_{i+1}\big)\left(1 + 0.38\,\mathrm{clamp}\left(\tfrac{v - 4.2}{4},\ 0,\ 1\right)\right)
```

```math
\varphi \leftarrow \left(\varphi + \mathrm{clamp}(v/\ell,\ 0,\ 2.3)\,\Delta t\right) \bmod 1
```

When a player moves backwards, the clip runs backwards.

**Kicks at the correct moment.** $`t`$ is the time since the action started, and $`t_c`$ is the contact time in the match rules. $`t_e`$ is the contact time in the clip, and $`r`$ is the play speed. The clip then shows the contact when the ball leaves:

```math
t_{\text{clip}} = t_e + r\,(t - t_c)
```

**Leaning**, in radians, before smoothing. $`\dot v`$ is the change of speed and $`\dot\theta`$ is the turning speed:

```math
\text{forward} = \mathrm{clamp}(0.02\,\dot v,\ -0.14,\ 0.16), \qquad \text{sideways} = \mathrm{clamp}(0.012\,\dot\theta\,v,\ -0.22,\ 0.22)
```

**Where the clips come from.** For recorded movement, a script turns the recorded rotation of each main bone into a rotation of the game skeleton ([`retarget.py`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/tools/retarget.py#L83-L100)):

```math
\mathbf q_{\text{world}} = \mathbf y\,\mathbf q_{\text{recorded}}\,\mathbf a\,\mathbf q_{\text{rest}}, \qquad \mathbf q_{\text{joint}} = \mathbf q_{\text{parent}}^{-1}\,\mathbf q_{\text{world}}
```

$`\mathbf y`$ turns the movement to face forward, $`\mathbf a`$ corrects the different bone directions, and $`\mathbf q_{\text{rest}}`$ is the bone at rest. The hip path is multiplied by the ratio of the leg lengths. For hand-made moves, a script gives the place of the hips, hands and feet at chosen times ([`author_moves.py`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/tools/author_moves.py#L34-L48)). Blender then calculates the elbows and knees (inverse kinematics).

**Example:** you run at a defender. One opponent presses you, and a second one covers the way to the goal. If you pass, the jobs change within a tenth of a second.

### How the ball moves

The real ball, the aim and the landing marker use the same step. Code: [`step`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ball.js#L6-L23).

**In the air**, gravity, air resistance and spin change the velocity $`\mathbf v`$. $`\boldsymbol\omega`$ is the spin in rad/s:

```math
\dot{\mathbf v} = -9.81\,\hat{\mathbf y} - 0.013\,|\mathbf v|\,\mathbf v + 0.0045\,\boldsymbol\omega \times \mathbf v
```

**On the grass**, the ball slows down. $`w`$ is 1 in rain and 0 in dry weather:

```math
\dot v = -\left(1.5\,(1 - 0.3w) + 0.013\,v^2\right)
```

**At a bounce**, the ball keeps 58% of its vertical speed. It keeps 80% of its speed along the ground, or 90% in rain, and the spin adds or removes a small part.

**Aiming.** To hit the target $`\mathbf q`$ after $`T`$ seconds, the code starts with a throw without air. It then simulates the flight 5 times, and corrects the start velocity by the miss each time ([`solve`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ball.js#L58-L66)):

```math
\mathbf v_0 = \frac{\mathbf q - \mathbf b}{T} + \frac{9.81\,T}{2}\,\hat{\mathbf y}, \qquad \mathbf v_0 \leftarrow \mathbf v_0 + \frac{\mathbf q - \mathbf b(T)}{T}
```

**A pass goes ahead of the receiver.** $`T`$ is the travel time of the ball. A through ball goes $`3 + 3.4T`$ metres further towards the goal ([`aimPass`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L114-L120)):

```math
\mathbf q = \mathbf p_{\text{receiver}} + 0.85\,T\,\mathbf v_{\text{receiver}}
```

**At a player's feet**, the ball is pulled to a point in front of the player. $`v`$ is the speed of the player and $`t`$ is the time with the ball. A player with a high touch rating keeps the ball closer ([`dribble`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L75-L83)):

```math
d = 0.42 + 0.035v + \tfrac12\big(1 + \cos((4.5 + 0.7v)\,t)\big)\,v\,\big(0.045 + 0.0012\,(100 - \text{touch})\big)
```

### Why each match is different

- **You:** the other players react to each move that you make.
- **Chance:** each match starts with a new random number. It makes small differences in decisions, kicks and tackles. Code: [the start number](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/main.js#L10), [`rng`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L6).
- **Player ratings:** pace, passing, shooting, tackling and other skills differ for each player. Code: [`squad`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/data.js#L16-L26).
- **Difficulty:** on lower levels, the opponents are slower, mark less closely and control the ball less well. Your own team-mates do not change. Code: [`vmax` and `ease`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L27-L28).

**Error of a kick.** $`R`$ is a random number from −1 to 1, and values near 0 are more frequent. $`P`$ is the pressure from rule 4. The angle of the error in radians is ([`strike`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L121-L140)):

```math
\varepsilon_{\text{pass}} = 2.4R\,\big(0.016 + 0.0018\,(100 - \text{pass}) + 0.05P + \kappa\big)
```

```math
\varepsilon_{\text{shot}} = 2.3R\,\big(0.048 + 0.0026\,(100 - \text{shot}) + 0.05P + \kappa\big)
```

```math
R = \frac{U_1 + U_2 + U_3 - 1.5}{1.5}, \qquad \kappa = 0.012\,(2-\delta) + 0.05E \ \text{ for the computer team, 0 for your team}
```

These are the values for a pass along the ground and for a shot in open play. The height of a shot also gets a random error.

**Chance to win a tackle**, if the ball is near enough to the foot. $`r`$ is the reach (1.35 m, or 1.25 m for a slide), and $`d_b`$ is the distance from the foot to the ball ([`challenge`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/match.js#L158-L165)):

```math
P_{\text{win}} = 0.42 + 0.008\,(\text{tackle} - \text{touch}_{\text{opponent}}) + 0.12\,[\text{slide}] - 0.22\,[\text{from behind}] + 0.22\,(r - d_b)
```

**Player ratings.** $`Q`$ is the quality of the club (77 to 84), and $`B`$ is a bonus or a reduction for the position, from −16 to 6:

```math
\text{rating} = \mathrm{clamp}\big(\mathrm{round}(Q + B + 14\,(U - 0.5)),\ 40,\ 97\big)
```

### What is fixed

- **The rules of football**, such as offside and throw-ins.
- **Set positions** at restarts, for example at corners and in the free-kick wall. Code: [`shape`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L21-L29), [`takeRestart`](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/sim/ai.js#L144-L153).
- **The body movements.** Runs, kicks and dives are recorded or hand-made clips. The rules choose which clip plays and when. Code: [the list of clips](https://github.com/az9713/opus-5.6-football-game/blob/aecb88c3f6899716e59073d2d0eebad36aa1269e/src/view/players.js#L63-L64).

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
