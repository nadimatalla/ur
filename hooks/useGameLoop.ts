import { chooseBotMove } from '@/services/perfectBot';
import { useGameStore } from '@/store/useGameStore';
import { useEffect } from 'react';

/** Counted from when the dice stop, so the player sees the roll before the move covers it. */
export const BOT_MOVE_DELAY_MS = 300;
/** Long enough for the board to report that it has started animating a move, too short to notice. */
const ANIMATION_START_GRACE_MS = 60;

type UseGameLoopOptions = {
    enabled?: boolean;
    /** True while the last move is still sliding or a capture is still playing. */
    isBoardBusy?: boolean;
    /** True while the dice are still rolling. */
    isRolling?: boolean;
    onBotSelectPiece?: (pieceId: string | null) => void;
};

export const useGameLoop = ({
    enabled = true,
    isBoardBusy = false,
    isRolling = false,
    onBotSelectPiece,
}: UseGameLoopOptions = {}) => {
    const phase = useGameStore(state => state.gameState.phase);
    const currentTurn = useGameStore(state => state.gameState.currentTurn);
    const winner = useGameStore(state => state.gameState.winner);
    const rollValue = useGameStore(state => state.gameState.rollValue);
    const historyCount = useGameStore(state => state.gameState.history.length);
    const botDifficulty = useGameStore(state => state.botDifficulty);
    const roll = useGameStore(state => state.roll);
    const makeMove = useGameStore(state => state.makeMove);

    useEffect(() => {
        if (!enabled || winner || currentTurn !== 'dark') {
            onBotSelectPiece?.(null);
            return;
        }

        if (phase === 'rolling') {
            onBotSelectPiece?.(null);
            if (isBoardBusy) return;
            const timer = setTimeout(() => roll(), ANIMATION_START_GRACE_MS);
            return () => clearTimeout(timer);
        }

        if (phase === 'moving' && rollValue !== null && !isRolling) {
            let isCancelled = false;
            let timer: ReturnType<typeof setTimeout> | undefined;
            const diceStoppedAt = Date.now();

            // The perfect bot may ask the server, so the answer can arrive after this turn is gone.
            void chooseBotMove(useGameStore.getState().gameState, rollValue, botDifficulty).then((move) => {
                // With no legal move the turn passes on its own.
                if (isCancelled || !move) return;

                onBotSelectPiece?.(move.pieceId);
                const waitedMs = Date.now() - diceStoppedAt;
                timer = setTimeout(() => makeMove(move), Math.max(0, BOT_MOVE_DELAY_MS - waitedMs));
            });

            return () => {
                isCancelled = true;
                clearTimeout(timer);
                onBotSelectPiece?.(null);
            };
        }
    }, [botDifficulty, currentTurn, enabled, historyCount, isBoardBusy, isRolling, makeMove, onBotSelectPiece, phase, roll, rollValue, winner]);
};
