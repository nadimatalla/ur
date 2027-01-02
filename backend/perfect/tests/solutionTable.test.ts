import { Side } from '../../../logic/bot/position';
import { POSITION_COUNT, isPossiblePosition, positionIndex } from '../solutionTable';

const side = (board: number, reserve: number): Side => ({ board, reserve });

it('gives every position in a full block its own place', () => {
  // All positions with nobody on the shared squares come first, with no gaps.
  const privateBoards = Array.from({ length: 64 }, (_, layout) => (layout & 15) | ((layout >> 4) << 12));
  const sides = privateBoards.flatMap((board) =>
    Array.from({ length: 8 }, (_, reserve) => side(board, reserve)).filter((s) => isPossiblePosition(s, side(0, 0))),
  );
  const places = new Set(sides.flatMap((me) => sides.map((opponent) => positionIndex(me, opponent))));
  expect(places.size).toBe(sides.length ** 2);
  expect(Math.max(...places)).toBe(sides.length ** 2 - 1);
});

it('uses the whole file and nothing beyond it', () => {
  // The last position: they fill 7 shared squares, and my 7 pieces are on the eighth and my private squares.
  const mine = side((3 << 12) | (1 << 4) | 15, 0);
  const theirs = side(0b1111_1110 << 4, 0);
  expect(positionIndex(mine, theirs)).toBe(POSITION_COUNT - 1);
});

it('refuses positions that cannot happen', () => {
  expect(isPossiblePosition(side(0, 7), side(0, 7))).toBe(true);
  expect(isPossiblePosition(side(1, 7), side(0, 7))).toBe(false);
  expect(isPossiblePosition(side(1 << 5, 0), side(1 << 5, 0))).toBe(false);
  expect(isPossiblePosition(side(1 << 3, 0), side(1 << 3, 0))).toBe(true);
  expect(isPossiblePosition(side(1 << 14, 0), side(0, 0))).toBe(false);
  expect(isPossiblePosition(side(-1, 0), side(0, 0))).toBe(false);
  expect(isPossiblePosition(side(0.5, 0), side(0, 0))).toBe(false);
});
