/*
  A compact copy of the game for the bot, so it can look at thousands of positions per move.
  It only covers the standard rules (see standardBot.ts) and must match logic/engine.ts there.
  logic/tests/standardBot.test.ts compares the two.
*/
import { PATH_LENGTH } from '../constants';
import { GameState, PlayerColor } from '../types';

/** A game with fewer pieces is the same as a seven-piece game where the others are already home. */
const PIECES_PER_SIDE = 7;

/** Bit i of `board` is set when the player has a piece on path square i. */
export type Side = { board: number; reserve: number };

/** The chance of rolling 0 to 4 with four two-sided dice. */
export const ROLL_CHANCES = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];

// Path squares. Both paths share squares 4 to 11, and only there can pieces meet.
const FIRST_SHARED = 4;
const LAST_SHARED = 11;
const SAFE_SHARED_ROSETTE = 7;
const ROSETTE_BITS = (1 << 3) | (1 << SAFE_SHARED_ROSETTE) | (1 << 13);

const isShared = (square: number) => square >= FIRST_SHARED && square <= LAST_SHARED;

export const countPieces = (board: number): number => {
  let count = 0;
  for (let rest = board; rest !== 0; rest &= rest - 1) count += 1;
  return count;
};

export const hasWon = (side: Side): boolean => side.reserve === 0 && side.board === 0;

export const finishedCount = (side: Side): number => PIECES_PER_SIDE - side.reserve - countPieces(side.board);

/** The squares the player can move a piece from. -1 means a new piece from the reserve. */
export const legalOrigins = (me: Side, opponent: Side, roll: number): number[] => {
  const origins: number[] = [];
  if (roll === 0) return origins;

  for (let from = me.reserve > 0 ? -1 : 0; from < PATH_LENGTH; from += 1) {
    if (from >= 0 && !(me.board & (1 << from))) continue;
    const to = from + roll;
    if (to > PATH_LENGTH) break;
    if (to < PATH_LENGTH) {
      if (me.board & (1 << to)) continue;
      if (to === SAFE_SHARED_ROSETTE && opponent.board & (1 << to)) continue;
    }
    origins.push(from);
  }
  return origins;
};

export type Outcome = { me: Side; opponent: Side; rollsAgain: boolean };

export const play = (me: Side, opponent: Side, from: number, roll: number): Outcome => {
  const to = from + roll;
  const next: Side =
    from === -1
      ? { board: me.board, reserve: me.reserve - 1 }
      : { board: me.board & ~(1 << from), reserve: me.reserve };
  if (to === PATH_LENGTH) return { me: next, opponent, rollsAgain: false };

  const bit = 1 << to;
  next.board |= bit;
  const captures = isShared(to) && (opponent.board & bit) !== 0;
  return {
    me: next,
    opponent: captures ? { board: opponent.board & ~bit, reserve: opponent.reserve + 1 } : opponent,
    rollsAgain: (ROSETTE_BITS & bit) !== 0,
  };
};

export const toSide = (state: GameState, color: PlayerColor): Side => {
  const side: Side = { board: 0, reserve: 0 };
  for (const piece of state[color].pieces) {
    if (piece.isFinished) continue;
    if (piece.position === -1) side.reserve += 1;
    else side.board |= 1 << piece.position;
  }
  return side;
};
