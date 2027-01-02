import { createInitialState } from '@/logic/engine';
import type { GameState } from '@/logic/types';
import { getMatchMessage, getNoMoveMessage, getTurnHint } from './matchMessages';
import { getNextBotDifficulty, getNextGoal, getResultLine } from './matchResult';

const withHomeCount = (state: GameState, color: 'light' | 'dark', finishedCount: number): GameState => ({
  ...state,
  [color]: { ...state[color], finishedCount },
});

describe('match messages', () => {
  const state = createInitialState();
  const asLight = { viewer: 'light' } as const;

  it('explains a zero to each side', () => {
    expect(getNoMoveMessage(state, 0, asLight).text).toBe('Rolled 0. Turn passes.');
    expect(getNoMoveMessage({ ...state, currentTurn: 'dark' }, 0, asLight).text).toBe(
      'Opponent rolled 0. Your turn next.',
    );
  });

  it('asks for an exact roll when only the last squares are left', () => {
    const light = { ...state.light, pieces: state.light.pieces.map((piece, index) => ({
      ...piece,
      position: index === 0 ? 13 : 14,
      isFinished: index !== 0,
    })) };
    expect(getNoMoveMessage({ ...state, light }, 3, asLight).text).toBe(
      'Rolled 3. You need an exact roll to finish.',
    );
  });

  it('lets a capture outrank the rosette it landed on', () => {
    const message = getMatchMessage(
      state,
      state,
      ['dark captured light', 'dark moved to 7. Rosette: true'],
      asLight,
    );
    expect(message).toMatchObject({ actor: 'dark', text: 'Captured! Your checker returns to your tray.' });
  });

  it('announces a checker brought home', () => {
    expect(
      getMatchMessage(state, withHomeCount(state, 'light', 1), ['light moved to 14. Rosette: false'], asLight)?.text,
    ).toBe('You brought a checker home!');
  });

  it('names the colours when two people share the device', () => {
    expect(getTurnHint(state, { viewer: null, canMove: false })).toBe("Light's turn. Roll the dice.");
  });
});

describe('match result', () => {
  it('sums up a win and a loss', () => {
    expect(getResultLine({ didWin: true, own: 7, opponent: 4, total: 7 })).toBe('You won 7 to 4.');
    expect(getResultLine({ didWin: false, own: 5, opponent: 7, total: 7 })).toBe('You brought 5 of 7 home.');
  });

  it('offers the next bot only after a win', () => {
    expect(getNextBotDifficulty(true, 'easy')).toBe('medium');
    expect(getNextBotDifficulty(false, 'easy')).toBeNull();
    expect(getNextBotDifficulty(true, 'perfect')).toBeNull();
    expect(getNextGoal(true, 'easy')).toBe('Next: beat the Medium Bot.');
    expect(getNextGoal(false, 'hard')).toBe('Next: beat the Hard Bot.');
  });
});
