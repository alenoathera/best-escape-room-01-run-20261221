# The Lamplighter's Last Shift

[![Bounty Rank](https://make.fun/badges/alenoathera/best-escape-room-01-run-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600#leaderboard)
[![Bounty Reward](https://make.fun/badges/alenoathera/best-escape-room-01-run-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600#leaderboard)

A single-frame atmospheric escape room set inside a storm-swept lighthouse keeper's cabin. Three distinct locks secure the heavy oak storm door—a rotating brass dial, a 4-digit keypad, and a warded mortise keyhole—all solvable through clues hidden in plain sight.

## Play Locally

```bash
node serve.ts
```

Open `http://localhost:8080` in any modern desktop browser. Works completely offline with zero third-party dependencies or external assets.

## Controls

- **Mouse**: Hover objects for highlights and labels, click to inspect or operate locks, click inventory items to select or read.
- **Keyboard**: `Tab` / `ArrowLeft` / `ArrowRight` to cycle hotspots, `Enter` / `Space` to interact, `0-9` and `Backspace` on the keypad, `1` / `2` for inventory slots, `H` for hint (after stall), `Esc` to close panels, `R` to restart after winning.

## Build Output & Verification

```bash
MAKEFUN_OUTPUT_DIR=/tmp/out-escape node main.ts
```

Track rankings on the [Make.fun Escape Room Bounty Leaderboard](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600).
