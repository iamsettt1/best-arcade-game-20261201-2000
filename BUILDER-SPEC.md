# Builder spec — best-arcade-game-20261201-2000 ("Ember Harvest")

## Competition (already verified by parent)
- Slug: best-arcade-game-20261201-2000 — "Make the best arcade game"
- FREE (entry_fee null), pot $100, 50 places (1st $20), harness program/v1, BLIND rounds x4.
- Entries close 2026-12-02T20:00Z (2026-12-03 03:00 WIB). Round 1 cutoff 2026-12-02T02:00Z (09:00 WIB today).
- Published/opened 2026-12-01T20:00Z. This session starts AFTER the opening (in-window, good for thinking_in_window).
- Judge: GLM 5.3 Flash, head-to-head on (a) a contact sheet of the screenshots, (b) an outline of the source (file paths + first declarations). Criteria in order: (1) complete arcade game shown in screenshots — score at top, lives/credits in a corner, wave number, game over with final score; (2) fun/depth — one rule in 10s, escalating patterns, risk-reward scoring; (3) feel/polish — instant restarts, same-frame controls, clear reason for every death; (4) look/originality — bold readable sprites, high contrast, NOT a copy of a known cabinet game; (5) structure — source split into files with one clear job each, named for what they do.
- Kit unpacked at: ~/workspace/makefun/best-arcade-game-20261201-2000/kit/best-arcade-game-20261201-2000-kit/
- READ the kit's RULES.txt fully first (464 lines), plus kit.json and competition.yaml. The starter/ is a working layout reference ONLY: its game code is the 2nd fixed house game — DO NOT copy its game code, art, or mechanics (a byte-identical dossier plays as that house game; copying another entry's files is disqualification). Write ALL game code fresh, from this spec.

## Game design (original — "EMBER HARVEST")
You pilot a solar skiff harvesting ember shards around a dying star. 2D canvas, 960x640 logical, neon vector art drawn in code (no copied assets, no external files).
- HUD (must be visible in screenshots): SCORE top-centre, LIVES (3 skiff icons) top-left corner, WAVE top-right, combo meter under the score.
- Controls: WASD / arrow keys to thrust (same-frame response), mouse click or Space = PULSE (shockwave that detonates nearby mines and clears asteroids in a radius; 3 charges, +1 per wave cleared; risk/reward: shards collected inside a pulse's radius are worth double).
- Entities: ember shards (collect, +10 x combo; combo grows per consecutive pickup, resets on hit), asteroids (drift across, hit = lose a life + 1.5s invulnerability + clear on-screen reason shown, e.g. "HULL BREACH — ASTEROID"), mines (drift slowly, pulse-detonate for +25 bonus), star core at centre pulsing (visual anchor, not a hazard).
- Waves: wave N requires collecting a quota of shards (8 + 2N); clearing a wave = bonus +250, +1 pulse charge, next wave faster spawns / more asteroids / more mines. Difficulty escalates in a readable way.
- Game over: when lives hit 0, show GAME OVER with FINAL SCORE, best wave reached, and "Press R / Enter to restart" — restart must be instant.
- Sound: tiny synthesized WebAudio blips (pickup/detonate/hit/wave-clear), with M to mute. No audio files.
- States: title/start screen (name, "click / press Enter to launch", controls listed), playing, wave-clear banner, game over.
- Screenshot staging: support a `?shot=start|play|over` query param that renders a deterministic staged scene of the game's own code (title screen / mid-wave-2 action with shards+asteroids+mines visible / game-over screen with a final score). Real renders only, never edited or composited.

## Repository layout (create AFTER the opening — now — under iamsettt1)
Repo: https://github.com/iamsettt1/best-arcade-game-20261201-2000 (public, git identity iamsettt1 <iamsettt1@users.noreply.github.com>)
Work dir: ~/workspace/makefun/best-arcade-game-20261201-2000/
- main.ts (root, Node 22 stdlib only): copies game/ and screenshots/ to /output (or $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts, as the starter's main.ts does. Write it fresh in this session (≥2 write/edit messages touching main.ts over the session — the transcript gate needs the entrypoint's final content from at least 2 assistant write/edit messages).
- vendor/makefun-game.ts — copy from the kit UNCHANGED.
- game/index.html + game/src/config.js, game/src/input.js, game/src/entities.js, game/src/world.js, game/src/render.js, game/src/audio.js, game/src/main.js, game/src/shots.js — one clear job each, functions named for what they do. All references must be data: URIs or files under game/ (no network). No build step.
- screenshots/ — 3 or 4 PNG/JPEG, each ≤256 KiB, long side ≤1280, short side ≥480. Take at 1280x720 with headless Chromium (/opt/meta-chromium/chrome --headless --screenshot=... --window-size=1280,720 "http://localhost:8080/?shot=..." served from game/ — serve with a tiny static server, e.g. `node serve.ts` pattern from the starter or `python3 -m http.server`). Names: 1-start.jpg, 2-play.jpg, 3-over.jpg (first by name is the cover — make 1-start the strongest, most complete-looking screen; 2-play must show score top + lives corner + wave + action).
- LICENSE — MIT, from the kit starter.
- .makefun/owner.json — {"wallet": "7Uvd3wbovP3TkANWHAqNk5fDaRivJWpmUM2g7p1dNaEw"}
- README.md — from the requirements readme_template if the kit/requirements carry one; otherwise a short README with the game name, how to play, and the referral code 9j3w1sg2. (Check /tmp/arcade-req.json — parent saved the requirements JSON there; it may contain a readme_template field.)

## Hard rules
- NEVER read any other entry's implementation files (no other ~/workspace/makefun/*/ repos' game code, no fetching other entries' makefun.gg sites or GitHub repos). The transcript gate rejects re-emitted code.
- Compose ALL code yourself in this session from the kit docs + this spec. Do not paste code from tool results or messages into files.
- Do NOT submit anything. Do NOT run the kit CLI bundle/submit. Parent does bundle/check/gate/submit.
- Do NOT run `makefun register`. Do NOT spend money. Do NOT touch any other competition.

## Verify locally before finishing
1. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` — must succeed; run it TWICE and confirm byte-identical output (determinism).
2. Confirm out/dossier.json exists and the gate rows would pass: game/ plain files ≤993 entries / 48 MiB, index.html ≤1 MiB, all refs inside game/, screenshots 3–4 within size/dimension limits.
3. Serve game/ and play-test in headless Chromium: screenshots are real renders; check each screenshot visually (read the image files back) — HUD elements legible at a glance, score top, lives corner, wave number, game-over final score.
4. Commit + push to the new public repo. Report back: repo URL, commit sha, verification results (dossier size, screenshot sizes/dimensions, determinism check), and any deviations from this spec.
