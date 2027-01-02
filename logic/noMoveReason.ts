import { getValidMoves } from './engine';
import { resolveThrowOutcome } from './matchConfigs';
import { getPathCoord, getPathLength } from './pathVariants';
import { isProtectedFromCapture } from './rules';
import type { GameState } from './types';

export type NoMoveReason = 'zero' | 'ownCheckers' | 'needsExactRoll' | 'protectedRosette' | 'mixed';

/** Why the player whose turn it is cannot use this roll, or null when a move exists. */
export const getNoMoveReason = (state: GameState, roll: number): NoMoveReason | null => {
  if (getValidMoves(state, roll).length > 0) {
    return null;
  }

  const { moveDistance } = resolveThrowOutcome(state.matchConfig.throwProfile ?? 'standard', roll);
  if (moveDistance === 0) {
    return 'zero';
  }

  const player = state[state.currentTurn];
  const opponent = state[state.currentTurn === 'light' ? 'dark' : 'light'];
  const { pathVariant } = state.matchConfig;
  const pathLength = getPathLength(pathVariant);
  const reasons = new Set<NoMoveReason>();

  for (const piece of player.pieces) {
    if (piece.isFinished) continue;

    const target = piece.position + moveDistance;
    if (target > pathLength) {
      reasons.add('needsExactRoll');
      continue;
    }
    if (player.pieces.some((other) => !other.isFinished && other.position === target)) {
      reasons.add('ownCheckers');
      continue;
    }

    const coord = getPathCoord(pathVariant, player.color, target);
    const isOpponentThere = opponent.pieces.some((other) => {
      if (other.isFinished || other.position === -1) return false;
      const otherCoord = getPathCoord(pathVariant, opponent.color, other.position);
      return otherCoord?.row === coord?.row && otherCoord?.col === coord?.col;
    });
    reasons.add(isOpponentThere && isProtectedFromCapture(state.matchConfig, coord) ? 'protectedRosette' : 'mixed');
  }

  return reasons.size === 1 ? [...reasons][0] : 'mixed';
};
