import { getBotMove } from '@/logic/bot/bot';
import { toSide } from '@/logic/bot/position';
import { toMove, usesStandardRules } from '@/logic/bot/standardBot';
import type { BotDifficulty } from '@/logic/bot/types';
import { getValidMoves } from '@/logic/engine';
import type { GameState, MoveAction } from '@/logic/types';
import { nakamaService } from './nakama';

const TIMEOUT_MS = 3_000;

const timeout = () =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The server took too long.')), TIMEOUT_MS));

/** Asks the server for the best move. Rejects when the server cannot answer. */
export const getPerfectMove = async (state: GameState, roll: number): Promise<MoveAction | null> => {
  const session = await nakamaService.ensureAuthenticatedDevice();
  const response = await nakamaService.getClient().rpc(session, 'perfect_moves', {
    me: toSide(state, state.currentTurn),
    opponent: toSide(state, state.currentTurn === 'light' ? 'dark' : 'light'),
    roll,
  });
  const moves = (response.payload as { moves?: { from: number }[] } | undefined)?.moves;
  if (!Array.isArray(moves)) throw new Error('The server sent no moves.');
  return moves.length > 0 ? toMove(state, roll, moves[0].from) : null;
};

/** The bot's move at any level. The perfect bot falls back to the one on the device without a server. */
export const chooseBotMove = async (
  state: GameState,
  roll: number,
  difficulty: BotDifficulty,
): Promise<MoveAction | null> => {
  const needsServer =
    difficulty === 'perfect' && usesStandardRules(state.matchConfig) && getValidMoves(state, roll).length > 1;
  if (!needsServer) return getBotMove(state, roll, difficulty);

  try {
    return await Promise.race([getPerfectMove(state, roll), timeout()]);
  } catch (error) {
    console.warn('[Bot][perfect]', error);
    return getBotMove(state, roll, difficulty);
  }
};
