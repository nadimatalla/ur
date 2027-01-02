import { FileHandle, open } from 'node:fs/promises';

import { INITIAL_PIECE_COUNT } from '../../logic/engine';
import { Outcome, Side, hasWon, legalOrigins, play } from '../../logic/bot/position';

/*
  Reads the solution file made by solve.c: one 16-bit number per position, 0 for a certain loss and
  65535 for a certain win, for the player about to roll.

  Order: the 8 shared squares as a base-3 number (0 empty, 1 mine, 2 theirs), then my private squares
  and reserve, then theirs. Every position has exactly one place and no space is wasted.
*/

export const POSITION_COUNT = 137_913_936;

const BYTES = 2;
const SHARED_LAYOUTS = 3 ** 8;
const PRIVATE_LAYOUTS = 64;

const countBits = (value: number): number => {
  let count = 0;
  for (let rest = value; rest !== 0; rest &= rest - 1) count += 1;
  return count;
};

const sharedSquares = (board: number) => (board >> 4) & 0xff;
const privateSquares = (board: number) => (board & 0xf) | ((board >> 12) << 4);

// How many reserve sizes are possible with this many pieces on the board.
const reserveSizes = (onBoard: number) => Math.max(0, INITIAL_PIECE_COUNT + 1 - onBoard);

// PRIVATE_START[s][p]: where layout p of the private squares starts, with s pieces on shared squares.
// The entry after the last layout is the total.
const PRIVATE_START = Array.from({ length: 9 }, (_, onShared) => {
  const starts = [0];
  for (let layout = 0; layout < PRIVATE_LAYOUTS; layout += 1) {
    starts.push(starts[layout] + reserveSizes(onShared + countBits(layout)));
  }
  return starts;
});
const sideCount = (onShared: number) => PRIVATE_START[onShared][PRIVATE_LAYOUTS];

const SHARED_START = (() => {
  const starts = [0];
  for (let layout = 0; layout < SHARED_LAYOUTS; layout += 1) {
    let mine = 0;
    let theirs = 0;
    for (let rest = layout; rest > 0; rest = Math.floor(rest / 3)) {
      if (rest % 3 === 1) mine += 1;
      if (rest % 3 === 2) theirs += 1;
    }
    starts.push(starts[layout] + sideCount(mine) * sideCount(theirs));
  }
  return starts;
})();

export const positionIndex = (me: Side, opponent: Side): number => {
  const mine = sharedSquares(me.board);
  const theirs = sharedSquares(opponent.board);
  let layout = 0;
  for (let square = 7; square >= 0; square -= 1) {
    layout = layout * 3 + ((mine >> square) & 1) + 2 * ((theirs >> square) & 1);
  }
  const mineOnShared = countBits(mine);
  const theirsOnShared = countBits(theirs);
  const myPlace = PRIVATE_START[mineOnShared][privateSquares(me.board)] + me.reserve;
  const theirPlace = PRIVATE_START[theirsOnShared][privateSquares(opponent.board)] + opponent.reserve;
  return SHARED_START[layout] + myPlace * sideCount(theirsOnShared) + theirPlace;
};

export const isPossiblePosition = (me: Side, opponent: Side): boolean =>
  [me, opponent].every(
    ({ board, reserve }) =>
      Number.isInteger(board) &&
      Number.isInteger(reserve) &&
      board >= 0 &&
      board < 1 << 14 &&
      reserve >= 0 &&
      reserve + countBits(board) <= INITIAL_PIECE_COUNT,
  ) && (sharedSquares(me.board) & sharedSquares(opponent.board)) === 0;

export type RatedMove = { from: number; winChance: number };

export class SolutionTable {
  private constructor(private readonly file: FileHandle) {}

  static async open(path: string): Promise<SolutionTable> {
    const file = await open(path, 'r');
    const { size } = await file.stat();
    if (size !== POSITION_COUNT * BYTES) {
      await file.close();
      throw new Error(`${path} is not a complete solution file (${size} bytes).`);
    }
    return new SolutionTable(file);
  }

  close(): Promise<void> {
    return this.file.close();
  }

  /** The chance that `me`, about to roll, wins if both players play perfectly. */
  async winChance(me: Side, opponent: Side): Promise<number> {
    const buffer = Buffer.alloc(BYTES);
    await this.file.read(buffer, 0, BYTES, positionIndex(me, opponent) * BYTES);
    return buffer.readUInt16LE() / 65535;
  }

  private async winChanceAfter({ me, opponent, rollsAgain }: Outcome): Promise<number> {
    if (hasWon(me)) return 1;
    return rollsAgain ? this.winChance(me, opponent) : 1 - (await this.winChance(opponent, me));
  }

  /** Every legal move with the win chance it leaves, best first. */
  async rateMoves(me: Side, opponent: Side, roll: number): Promise<RatedMove[]> {
    const moves = await Promise.all(
      legalOrigins(me, opponent, roll).map(async (from) => ({
        from,
        winChance: await this.winChanceAfter(play(me, opponent, from, roll)),
      })),
    );
    return moves.sort((a, b) => b.winChance - a.winChance);
  }
}
