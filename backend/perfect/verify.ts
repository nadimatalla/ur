/*
  Checks a solution file: node verify.js ur-solution.bin
  In a correct file, the value of a position equals the average over the dice of its best move.
*/
import { ROLL_CHANCES, Side, hasWon, legalOrigins, play } from '../../logic/bot/position';
import { SolutionTable } from './solutionTable';

const SAMPLES = 100_000;
// Values are stored in steps of 1/65535, so rounding alone can cause about one step of difference.
const ALLOWED = 2 / 65535;

const START: Side = { board: 0, reserve: 7 };

const averageOfBestMoves = async (table: SolutionTable, me: Side, opponent: Side): Promise<number> => {
  let sum = 0;
  for (let roll = 0; roll < ROLL_CHANCES.length; roll += 1) {
    const [best] = await table.rateMoves(me, opponent, roll);
    sum += ROLL_CHANCES[roll] * (best ? best.winChance : 1 - (await table.winChance(opponent, me)));
  }
  return sum;
};

const main = async () => {
  const table = await SolutionTable.open(process.argv[2]);
  console.log(`First player wins ${((await table.winChance(START, START)) * 100).toFixed(2)}% (expected 51.54%)`);

  let largest = 0;
  let me = START;
  let opponent = START;
  for (let i = 0; i < SAMPLES; i += 1) {
    const stored = await table.winChance(me, opponent);
    largest = Math.max(largest, Math.abs(stored - (await averageOfBestMoves(table, me, opponent))));

    // Random play reaches a wide range of positions.
    const roll = [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 4][Math.floor(Math.random() * 16)];
    const origins = legalOrigins(me, opponent, roll);
    if (origins.length === 0) {
      [me, opponent] = [opponent, me];
      continue;
    }
    const next = play(me, opponent, origins[Math.floor(Math.random() * origins.length)], roll);
    if (hasWon(next.me)) [me, opponent] = [START, START];
    else if (next.rollsAgain) ({ me, opponent } = next);
    else [me, opponent] = [next.opponent, next.me];
  }
  await table.close();

  console.log(`Largest difference over ${SAMPLES} positions: ${(largest * 100).toFixed(4)} percentage points`);
  if (largest > ALLOWED) {
    console.error('This file does not match the rules of the game.');
    process.exit(1);
  }
};

void main();
