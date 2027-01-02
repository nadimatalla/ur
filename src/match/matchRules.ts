import type { MatchConfig } from '@/logic/matchConfigs';
import { getPathLength } from '@/logic/pathVariants';

/**
 * The rules of the match being played, built from its settings so they can't disagree with the game.
 * One fact a line, in the order a player needs them.
 */
export const getMatchRules = (config: MatchConfig): string => {
  const pieces = config.pieceCountPerSide;
  const canCapture = config.rulesVariant !== 'no-capture';
  const isMiddleRosetteSafe = config.rosetteSafetyMode !== 'open';
  const isStandardThrow = (config.throwProfile ?? 'standard') === 'standard';

  const rules = [
    `Goal: bring all ${pieces} of your checkers home before your opponent does.`,
    isStandardThrow
      ? 'Roll: four dice give 0 to 4. Move one checker that many squares. A 0 skips your turn.'
      : 'Roll the dice, then move one checker.',
    'Enter: new checkers come from your tray onto your side of the board.',
    config.pathVariant === 'default'
      ? 'Path: up your own side, along the shared middle column, then back to your side to leave the board.'
      : `Path: this board uses a different route of ${getPathLength(config.pathVariant)} squares. Tap a checker to see where it goes.`,
    'Blocked: you can’t land on your own checker.',
    canCapture
      ? config.eliminationMode === 'eliminated'
        ? 'Capture: land on an opponent in the middle column to take that checker out of the game.'
        : 'Capture: land on an opponent in the middle column to send that checker back to its tray.'
      : 'No captures: checkers can share a square in this mode.',
    config.bonusTurnOnRosette === false ? null : 'Rosettes: landing on a flower square gives you another roll.',
    canCapture
      ? isMiddleRosetteSafe
        ? 'Safe square: a checker on the middle rosette can’t be captured.'
        : 'No safe square: checkers on the middle rosette can be captured too.'
      : null,
    config.bonusTurnOnCapture ? 'Bonus: a capture also gives you another roll.' : null,
    'Finish: you need the exact roll to leave the board.',
  ];

  return rules
    .filter((rule) => rule !== null)
    .map((rule) => `• ${rule}`)
    .join('\n');
};
