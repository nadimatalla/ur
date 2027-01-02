import { getNoMoveReason } from '@/logic/noMoveReason';
import type { GameState, PlayerColor } from '@/logic/types';

/** How long the reason for a lost turn stays up after the dice settle, before the turn passes. */
export const NO_MOVE_MESSAGE_MS = 1_500;
const MESSAGE_MS = 2_500;
const IMPORTANT_MESSAGE_MS = 4_000;

export interface MatchMessage {
  text: string;
  /** Who acted: the arrow points to this side. */
  actor: PlayerColor;
  durationMs: number;
}

interface MessageContext {
  /** The player on this device, or null when two people share it or someone is watching. */
  viewer: PlayerColor | null;
}

const MOVED_RE = /^(light|dark) moved to (\d+)\. Rosette: (true|false)$/;
const CAPTURED_RE = /^(light|dark) captured (light|dark)$/;
const NO_MOVE_RE = /^(light|dark) rolled (\d+) but had no moves\.$/;

const nameOf = (color: PlayerColor) => (color === 'light' ? 'Light' : 'Dark');

export const getNoMoveMessage = (
  state: GameState,
  roll: number,
  { viewer }: MessageContext,
): MatchMessage => {
  const actor = state.currentTurn;
  const reason = getNoMoveReason(state, roll);

  if (viewer !== null && actor !== viewer) {
    return {
      actor,
      durationMs: NO_MOVE_MESSAGE_MS,
      text: reason === 'zero' ? 'Opponent rolled 0. Your turn next.' : `Opponent rolled ${roll} and can't move.`,
    };
  }

  const text = {
    zero: 'Rolled 0. Turn passes.',
    ownCheckers: `Rolled ${roll}. Your own checkers are in the way.`,
    needsExactRoll: `Rolled ${roll}. You need an exact roll to finish.`,
    protectedRosette: `Rolled ${roll}. That rosette is protected.`,
    mixed: `Rolled ${roll}. No checker can move ${roll}.`,
  }[reason ?? 'mixed'];

  return { actor, durationMs: NO_MOVE_MESSAGE_MS, text };
};

/** The one message worth showing for what changed between two states. A capture outranks everything else. */
export const getMatchMessage = (
  previous: GameState,
  next: GameState,
  newEntries: readonly string[],
  context: MessageContext,
): MatchMessage | null => {
  const { viewer } = context;
  let message: MatchMessage | null = null;

  for (const entry of newEntries) {
    const noMove = entry.match(NO_MOVE_RE);
    if (noMove) {
      const currentTurn = noMove[1] as PlayerColor;
      message = getNoMoveMessage({ ...previous, currentTurn }, Number(noMove[2]), context);
      continue;
    }

    const capture = entry.match(CAPTURED_RE);
    if (capture) {
      const actor = capture[1] as PlayerColor;
      message = {
        actor,
        durationMs: IMPORTANT_MESSAGE_MS,
        text:
          viewer === null
            ? `${nameOf(actor)} captured a checker.`
            : actor === viewer
              ? 'You captured a checker!'
              : next.matchConfig.eliminationMode === 'eliminated'
                ? 'Captured! Your checker is out of the game.'
                : 'Captured! Your checker returns to your tray.',
      };
      continue;
    }

    const moved = entry.match(MOVED_RE);
    if (!moved) continue;

    const actor = moved[1] as PlayerColor;
    const wasCapture = message?.durationMs === IMPORTANT_MESSAGE_MS && message.actor === actor;
    if (next[actor].finishedCount > previous[actor].finishedCount) {
      message = {
        actor,
        durationMs: MESSAGE_MS,
        text:
          viewer === null
            ? `${nameOf(actor)} brought a checker home.`
            : actor === viewer
              ? 'You brought a checker home!'
              : 'Opponent brought a checker home.',
      };
    } else if (!wasCapture && moved[3] === 'true' && next.currentTurn === actor && next.phase === 'rolling') {
      message = {
        actor,
        durationMs: MESSAGE_MS,
        text:
          viewer === null
            ? `Rosette! ${nameOf(actor)} rolls again.`
            : actor === viewer
              ? 'Rosette! Roll again.'
              : 'Rosette! Opponent rolls again.',
      };
    }
  }

  return message;
};

export const getTimeUpMessage = (actor: PlayerColor): MatchMessage => ({
  actor,
  durationMs: IMPORTANT_MESSAGE_MS,
  text: "Time's up. We moved for you.",
});

/** What the bar says when nothing has just happened. */
export const getTurnHint = (
  state: Pick<GameState, 'currentTurn' | 'phase'>,
  { viewer, canMove }: MessageContext & { canMove: boolean },
): string | null => {
  if (state.phase === 'ended') return null;
  if (viewer !== null && state.currentTurn !== viewer) return "Opponent's turn";

  const who = viewer === null ? `${nameOf(state.currentTurn)}'s turn` : 'Your turn';
  if (state.phase === 'rolling') return `${who}. Roll the dice.`;
  return canMove ? `${who}. Choose a checker to move.` : who;
};
