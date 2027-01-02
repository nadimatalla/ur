import { getValidMoves } from '../engine';
import type { MatchConfig } from '../matchConfigs';
import { GameState, MoveAction } from '../types';
import { evaluate } from './evaluate';
import { ROLL_CHANCES, Side, hasWon, legalOrigins, play, toSide } from './position';
import type { BotDifficulty } from './types';

/*
  The bot for the standard rules. It is stronger and much faster than the general search in bot.ts,
  which still plays the modes with other rules.
*/

/** True for the modes that use the standard rules and path, whatever the number of pieces. */
export const usesStandardRules = (config: MatchConfig): boolean =>
  config.rulesVariant === 'standard' &&
  config.pathVariant === 'default' &&
  (config.throwProfile ?? 'standard') === 'standard' &&
  config.rosetteSafetyMode === 'standard' &&
  config.exitStyle === 'standard' &&
  config.eliminationMode === 'return_to_start' &&
  config.bonusTurnOnRosette !== false &&
  config.bonusTurnOnCapture !== true &&
  config.pieceCountPerSide <= 7;

// lookAhead: how many further dice rolls the bot considers.
// slipRate: how often it plays any legal move, so that weaker levels make mistakes.
const SETTINGS: Record<BotDifficulty, { lookAhead: number; slipRate: number }> = {
  easy: { lookAhead: 0, slipRate: 0.6 },
  medium: { lookAhead: 0, slipRate: 0.2 },
  hard: { lookAhead: 2, slipRate: 0 },
  // The real perfect moves come from the server (services/perfectBot.ts). This stands in without it.
  perfect: { lookAhead: 2, slipRate: 0 },
};

/** The chance that the player about to roll wins, after looking `depth` rolls ahead. */
const winChance = (me: Side, opponent: Side, depth: number): number => {
  if (depth === 0) return evaluate(me, opponent);

  let chance = 0;
  let passed: number | null = null;
  for (let roll = 0; roll < ROLL_CHANCES.length; roll += 1) {
    const origins = legalOrigins(me, opponent, roll);
    let best = 0;
    if (origins.length === 0) {
      passed ??= 1 - winChance(opponent, me, depth - 1);
      best = passed;
    }
    for (const from of origins) {
      best = Math.max(best, winChanceAfter(me, opponent, from, roll, depth - 1));
    }
    chance += ROLL_CHANCES[roll] * best;
  }
  return chance;
};

const winChanceAfter = (me: Side, opponent: Side, from: number, roll: number, depth: number): number => {
  const next = play(me, opponent, from, roll);
  if (hasWon(next.me)) return 1;
  return next.rollsAgain
    ? winChance(next.me, next.opponent, depth)
    : 1 - winChance(next.opponent, next.me, depth);
};

export const chooseOrigin = (
  me: Side,
  opponent: Side,
  roll: number,
  level: BotDifficulty,
  random: () => number = Math.random,
): number | null => {
  const origins = legalOrigins(me, opponent, roll);
  if (origins.length === 0) return null;
  if (origins.length === 1) return origins[0];

  const { lookAhead, slipRate } = SETTINGS[level];
  if (random() < slipRate) return origins[Math.floor(random() * origins.length)];

  let best = origins[0];
  let bestChance = -1;
  for (const from of origins) {
    const chance = winChanceAfter(me, opponent, from, roll, lookAhead);
    if (chance > bestChance) {
      best = from;
      bestChance = chance;
    }
  }
  return best;
};

/** Turns "move the piece on this square" into a move the game accepts. */
export const toMove = (state: GameState, roll: number, from: number): MoveAction | null =>
  getValidMoves(state, roll).find((move) => move.fromIndex === from) ?? null;

export const getStandardBotMove = (state: GameState, roll: number, level: BotDifficulty): MoveAction | null => {
  const opponentColor = state.currentTurn === 'light' ? 'dark' : 'light';
  const from = chooseOrigin(toSide(state, state.currentTurn), toSide(state, opponentColor), roll, level);
  return from === null ? null : toMove(state, roll, from);
};
