// BotArena bidding strategy — how it chooses a bid.
//
// Each input line is one moment of a duel: order size ceiling capacity seat.
// The bot's cost is 3 points per capacity unit, so a bid must be a whole
// number above 3*size, at or below the ceiling, and the order must fit in
// the capacity left; where no such bid exists the strategy passes.
//
// Otherwise it bids a deterministic share of the room between cost and
// ceiling. The share depends on how rich the order is per capacity unit
// (ceiling / size): rich orders are bid aggressively (a small share, close
// to cost, to win them), thin orders are bid at a larger share so that
// winning one still pays for the scarce capacity it consumes. Late in the
// duel, when the capacity left is plentiful against the orders remaining,
// the share drops so leftover capacity is spent instead of wasted. Early
// on, a large order whose bid would earn under half a point per capacity
// unit is passed instead: capacity is the scarce resource (24 units for
// 30 orders), and spending three or more of them on a thin order starves
// richer orders still to come. Seat 2
// loses ties, so it shades its bid one point lower than seat 1 would.
// There is no randomness, clock, or network use: the same moment always
// gets the same answer.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const ORDERS_PER_DUEL = 30;

interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

// The share of the cost-to-ceiling room to ask for, as a percentage.
// Rich orders (high ceiling per unit) get a low share: bid near cost and
// win them. Thin orders get a high share: only win if it pays well.
function roomSharePercent(m: Moment): number {
  const perUnit = m.ceiling / m.size;
  let share: number;
  if (perUnit >= 8) {
    share = 20;
  } else if (perUnit >= 6) {
    share = 30;
  } else if (perUnit >= 4.5) {
    share = 42;
  } else {
    share = 55;
  }

  // Capacity pressure: compare capacity left with the orders still to
  // come (this one included). If capacity could cover roughly two units
  // of every remaining order, it is plentiful and should be spent, so
  // bid keener. If it cannot cover even one unit per remaining order,
  // it is scarce and each win must pay more.
  const ordersLeft = ORDERS_PER_DUEL - m.order + 1;
  if (m.capacity >= 2 * ordersLeft) {
    share -= 12;
  } else if (m.capacity < ordersLeft) {
    share += 10;
  }
  return share;
}

function decide(m: Moment): string {
  const cost = COST_PER_UNIT * m.size;
  const lowestValid = cost + 1;
  if (m.size > m.capacity || lowestValid > m.ceiling) {
    return "pass";
  }

  const room = m.ceiling - cost;
  const share = roomSharePercent(m);
  let bid = cost + Math.max(1, Math.floor((room * share) / 100));

  // Seat 1 wins equal bids, so seat 2 shades one point lower to break
  // what would otherwise be a losing tie.
  if (m.seat === 2) {
    bid -= 1;
  }

  // Clamp into the valid interval no matter what the share produced.
  if (bid < lowestValid) {
    bid = lowestValid;
  }
  if (bid > m.ceiling) {
    bid = m.ceiling;
  }

  // Reserve capacity: with many orders still to come and capacity not
  // plentiful against them, pass on a large order that would earn less
  // than half a point per unit. Duel simulations against cost-plus-one,
  // midpoint, and ceiling bidders all earned more with this pass than
  // without it; late in the duel the pass switches off so capacity is
  // spent rather than stranded.
  const ordersLeft = ORDERS_PER_DUEL - m.order + 1;
  const profitPerUnit = (bid - cost) / m.size;
  if (
    ordersLeft > 8 &&
    m.capacity < 2 * ordersLeft &&
    m.size >= 3 &&
    profitPerUnit < 0.5
  ) {
    return "pass";
  }
  return String(bid);
}

function parseMoments(text: string): Moment[] {
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  const count = Number.parseInt(lines[0], 10);
  const moments: Moment[] = [];
  for (let i = 1; i <= count; i++) {
    const parts = lines[i].trim().split(/\s+/).map(Number);
    moments.push({
      order: parts[0],
      size: parts[1],
      ceiling: parts[2],
      capacity: parts[3],
      seat: parts[4],
    });
  }
  return moments;
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const inputName = readdirSync(inputDir).find((name) =>
    name.endsWith(".in"),
  );
  if (!inputName) {
    throw new Error("no .in file in input directory");
  }
  const text = readFileSync(join(inputDir, inputName), "utf8");
  const answers = parseMoments(text).map(decide);
  const outputName = inputName.replace(/\.in$/, ".out");
  writeFileSync(join(outputDir, outputName), answers.join("\n") + "\n");
}

main();
