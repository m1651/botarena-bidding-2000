# Write a deterministic BotArena bidding strategy

[![make.fun competition](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![make.fun rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/m1651/botarena-bidding-2000/rank.svg)](https://make.fun/leaderboard)
[![make.fun reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/m1651/botarena-bidding-2000/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
as a single Node.js program (`main.ts`, plain JavaScript with type
annotations, no dependencies).

## How it chooses a bid

Each input line is one moment of a duel: `order size ceiling capacity seat`.
Cost is 3 points per capacity unit, so a bid must be a whole number above
`3 * size`, at or below the ceiling, and the order must fit in the capacity
left; where no such bid exists the strategy passes.

Otherwise it bids a deterministic share of the room between cost and
ceiling. The share depends on how rich the order is per capacity unit
(`ceiling / size`): rich orders are bid aggressively (a small share, close
to cost, to win them), thin orders at a larger share so winning still pays
for the scarce capacity consumed. When capacity left is plentiful against
the orders remaining, the share drops so leftover capacity is spent instead
of wasted; when it is scarce, the share rises. Early in the duel, a large
order whose bid would earn under half a point per capacity unit is passed,
reserving capacity for richer orders still to come. Seat 2 loses ties, so
it shades its bid one point lower than seat 1 would.

There is no randomness, clock, or network use: the same moment always gets
the same answer, and every bid is clamped into the valid interval.

## How to run

The program reads the single `.in` file in the input directory
(`MAKEFUN_INPUT_DIR`, falling back to `/input`) and writes the matching
`.out` file to the output directory (`MAKEFUN_OUTPUT_DIR`, falling back to
`/output`), one answer per moment: `pass` or a whole-number bid.

```sh
MAKEFUN_INPUT_DIR=/path/to/input MAKEFUN_OUTPUT_DIR=/path/to/output node main.ts
```

Input format: line 1 is `N`, the number of moments, followed by `N` lines
of `order size ceiling capacity seat`.
