# Design: 11v11 football match, browser, code-first
- Three.js + Vite, no other runtime dependency. Simulation (src/sim) is pure JS, fixed 60 Hz, seeded, no DOM, so Node can run headless matches.
- Bodies: MakeHuman (via MPFB in Blender, headless script tools/build_player.py). Motion: CMU mocap BVH, transferred by tools/retarget.py, plus moves posed by hand on a Blender control rig (raw/player_rig.blend, tools/author_moves.py). Everything else is code.
- Order (Tikoco): pitch -> ball -> passing -> full match -> looks -> sound.
- Scope: one match mode done well. Out: league, card packs, chaos mode.
- Rules as tests: offside, throw-in, corner, goal kick, fouls/cards, penalties.
- Controls as tests: tests/human.test.mjs. tests/play.mjs plays scripted matches at each difficulty.
- Phone: the same game with touch controls (src/touch.js), automatic player switching in defence and lighter graphics. No separate version.
- Quality gate: Node batch of AI v AI matches logs goals, shots, corners, offsides, pass completion.
