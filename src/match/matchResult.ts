import { BOT_DIFFICULTIES, type BotDifficulty } from '@/logic/bot/types';

const BOT_NAMES: Record<BotDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  perfect: 'Perfect',
};

/** One line that says how the match went. */
export const getResultLine = ({
  didWin,
  own,
  opponent,
  total,
}: {
  didWin: boolean;
  own: number;
  opponent: number;
  total: number;
}): string => (didWin ? `You won ${own} to ${opponent}.` : `You brought ${own} of ${total} home.`);

/** The bot to offer after a win, or null when there is no harder one. */
export const getNextBotDifficulty = (didWin: boolean, difficulty: BotDifficulty): BotDifficulty | null =>
  didWin ? (BOT_DIFFICULTIES[BOT_DIFFICULTIES.indexOf(difficulty) + 1] ?? null) : null;

export const getTryBotLabel = (difficulty: BotDifficulty) => `Try ${BOT_NAMES[difficulty]}`;

export const getNextGoal = (didWin: boolean, difficulty: BotDifficulty): string => {
  const next = getNextBotDifficulty(didWin, difficulty);
  if (next) return `Next: beat the ${BOT_NAMES[next]} Bot.`;
  return didWin ? 'Next: beat the Perfect Bot again.' : `Next: beat the ${BOT_NAMES[difficulty]} Bot.`;
};
