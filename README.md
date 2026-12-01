# TIDEWARDEN — Guardian of the Heart Coral

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Indodegen/tidewarden-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Indodegen/tidewarden-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/c/best-arcade-game-20261201-2000).

## The game

You are the Tidewarden, guardian of the Heart Coral at the bottom of the reef.
Ink eels spiral in from the deep to bite the coral. Swim, aim, and shoot them
down before they reach it.

- **Move** with WASD or the arrow keys; **aim** with the mouse; **hold click** to shoot.
- **Risk pays:** a kill earns more the closer the eel is to the coral when it dies.
- **Combo:** hits in a row without a miss multiply the score, up to x5.
- **Waves escalate:** more eels, faster eels, and new kinds — swift eels, armored
  eels that take two hits, and splitters that break into two minis.
- **Pearls** drift in now and then: shoot or touch one for a Pearl Bomb that
  clears the screen, or a Heart that restores a life (max 3).
- **Game over** when the coral loses its third heart. Instant restart with Space.

All art is drawn procedurally on canvas and all sound is synthesized with
WebAudio — no external files, no network requests. Open `game/index.html` in
desktop Chrome and play.

## Layout

- `game/index.html` + `game/src/*.js` — the whole game, static files only.
- `screenshots/` — 1-title, 2-play, 3-action and 4-gameover, real renders of the
  game's own code at 1280x720.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
