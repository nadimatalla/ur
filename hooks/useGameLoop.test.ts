import { createInitialState } from '@/logic/engine';
import type { MoveAction } from '@/logic/types';
import { chooseBotMove } from '@/services/perfectBot';
import { useGameStore } from '@/store/useGameStore';
import { act, renderHook } from '@testing-library/react-native';
import { BOT_MOVE_DELAY_MS, useGameLoop } from './useGameLoop';

jest.mock('@/services/perfectBot', () => ({ chooseBotMove: jest.fn() }));

const mockedChoose = chooseBotMove as jest.MockedFunction<typeof chooseBotMove>;
const move: MoveAction = { pieceId: 'dark-0', fromIndex: -1, toIndex: 1 };

describe('useGameLoop', () => {
  const makeMove = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    makeMove.mockClear();
    useGameStore.setState({
      gameState: { ...createInitialState(), currentTurn: 'dark', phase: 'moving', rollValue: 2 },
      makeMove,
    });
  });

  afterEach(() => jest.useRealTimers());

  it('moves the bot a moment after the dice stop', async () => {
    mockedChoose.mockResolvedValue(move);
    const { rerender } = renderHook(({ isRolling }: { isRolling: boolean }) => useGameLoop({ isRolling }), {
      initialProps: { isRolling: true },
    });
    await act(async () => jest.advanceTimersByTime(2_000));
    expect(makeMove).not.toHaveBeenCalled();

    await act(async () => rerender({ isRolling: false }));
    await act(async () => jest.advanceTimersByTime(BOT_MOVE_DELAY_MS - 1));
    expect(makeMove).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1));
    expect(makeMove).toHaveBeenCalledWith(move);
  });

  it('ignores an answer that arrives after the match was left', async () => {
    let answer: (value: MoveAction) => void = () => undefined;
    mockedChoose.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { unmount } = renderHook(() => useGameLoop());
    unmount();
    answer(move);
    await act(async () => jest.advanceTimersByTime(5_000));
    expect(makeMove).not.toHaveBeenCalled();
  });
});
