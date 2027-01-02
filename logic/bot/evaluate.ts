import { PATH_LENGTH } from '../constants';
import { Side, finishedCount } from './position';

/*
  A quick estimate of the chance that the player about to roll wins.
  Each number says how much a piece in that place helps (above 0) or hurts (below 0).
  Order: reserve, path squares 0 to 13, finished. They were learned by letting the
  evaluation play 20,000 games against itself.
*/
const MINE = [-0.27, -0.19, -0.17, -0.14, -0.17, -0.12, -0.09, -0.05, 0.11, 0.03, 0.08, 0.14, 0.19, 0.27, 0.2, 0.3];
const THEIRS = [0.28, 0.2, 0.17, 0.14, 0.17, 0.15, 0.13, 0.09, -0.16, -0.01, -0.04, -0.1, -0.16, -0.26, -0.19, -0.29];
const ROLLS_NEXT = 0.02;
const FINISHED = PATH_LENGTH + 1;

const total = (side: Side, weights: number[]): number => {
  let sum = side.reserve * weights[0] + finishedCount(side) * weights[FINISHED];
  for (let square = 0; square < PATH_LENGTH; square += 1) {
    if (side.board & (1 << square)) sum += weights[square + 1];
  }
  return sum;
};

export const evaluate = (me: Side, opponent: Side): number =>
  1 / (1 + Math.exp(-(ROLLS_NEXT + total(me, MINE) + total(opponent, THEIRS))));
