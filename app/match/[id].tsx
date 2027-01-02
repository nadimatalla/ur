import {
  Board,
  BoardImageLayoutFrame,
  BOARD_IMAGE_SOURCE,
  VERTICAL_BOARD_ART_INSETS,
  getBoardPiecePixelSize,
  getVerticalBoardDisplayRowCenterRatio,
} from '@/components/game/Board';
import { AudioSettingsModal } from '@/components/game/AudioSettingsModal';
import { AmbientBackgroundEffects } from '@/components/game/AmbientBackgroundEffects';
import { BoardDropIntro } from '@/components/game/BoardDropIntro';
import { FeedbackComposerModal } from '@/components/feedback/FeedbackComposerModal';
import { Dice, DiceStageVisual } from '@/components/game/Dice';
import { EdgeScore } from '@/components/game/EdgeScore';
import { EmojiReactionMenu } from '@/components/game/EmojiReactionMenu';
import {
  FloatingEmojiReactions,
  type FloatingEmojiReactionItem,
} from '@/components/game/FloatingEmojiReactions';
import { describeRoll } from '@/components/game/boardDescriptions';
import { getMoveSlideDurationMs } from '@/components/game/moveTiming';
import {
  getMatchMessage,
  getNoMoveMessage,
  getTimeUpMessage,
  getTurnHint,
  NO_MOVE_MESSAGE_MS,
  type MatchMessage,
} from '@/src/match/matchMessages';
import { getMatchRules } from '@/src/match/matchRules';
import { getNextBotDifficulty, getNextGoal, getResultLine, getTryBotLabel } from '@/src/match/matchResult';
import { MatchMessageBar } from '@/components/game/MatchMessageBar';
import { GameStageHUD } from '@/components/game/GameStageHUD';
import {
  computeBoardGapControlLayout,
  computeMobileBoardGapControlMetrics,
  computeMobileWebTrayColumnControlLayout,
} from '@/components/game/matchDiceStageLayout';
import { MatchDiceRollStage } from '@/components/game/MatchDiceRollStage';
import { MatchMomentIndicator } from '@/components/game/MatchMomentIndicator';
import type { MatchMomentIndicatorCue } from '@/components/game/MatchMomentIndicator';
import {
  getNoMoveRollValueFromHistoryEntry,
  ROLL_RESULT_HOLD_MS,
} from '@/components/game/rollResultHold';
import { MatchResultSummaryContent } from '@/components/match/MatchResultSummaryContent';
import { PieceRail, PieceRailFrameMeasurement, ReserveSlotMeasurement } from '@/components/game/PieceRail';
import { ReserveCascadeIntro, ReserveCascadePieceTarget } from '@/components/game/ReserveCascadeIntro';
import { DEFAULT_DICE_ROLL_DURATION_MS } from '@/components/game/slotDiceShared';
import { TournamentWaitingRoom } from '@/components/tournaments/TournamentWaitingRoom';
import { PlayTutorialCoachModal } from '@/components/tutorial/PlayTutorialCoachModal';
import { Modal } from '@/components/ui/Modal';
import { SketchButton } from '@/components/ui/SketchButton';
import { boxShadow, textShadow } from '@/constants/styleEffects';
import { urTheme, urTypography } from '@/constants/urTheme';
import { hasNakamaConfig, isNakamaEnabled } from '@/config/nakama';
import { useGameLoop } from '@/hooks/useGameLoop';
import { DEFAULT_BOT_DIFFICULTY, isBotDifficulty } from '@/logic/bot/types';
import { BOARD_COLS, BOARD_ROWS } from '@/logic/constants';
import { applyMove as applyEngineMove, getValidMoves } from '@/logic/engine';
import { getMatchConfig, getMatchRulesIntro, isMatchModeId, type MatchConfig } from '@/logic/matchConfigs';
import type { GameState, MoveAction, PlayerColor } from '@/logic/types';
import { gameAudio } from '@/services/audio';
import { submitCompletedBotMatchResult } from '@/services/botMatchRewards';
import {
  DEFAULT_MATCH_PREFERENCES,
  getMatchPreferences,
  type DiceAnimationSpeed,
  type TurnTimerSeconds,
  updateMatchPreferences,
} from '@/services/matchPreferences';
import { nakamaService } from '@/services/nakama';
import { resolveGameModeMatchConfig } from '@/services/gameModes';
import { stripProgressionAwardEnvelope } from '@/services/progression';
import { getPublicTournamentStatus } from '@/services/tournaments';
import { buildMatchChallengeRewardSummary, type MatchChallengeRewardSummary } from '@/src/challenges/challengeUi';
import { useAuth } from '@/src/auth/useAuth';
import { useChallenges } from '@/src/challenges/useChallenges';
import { useEloRating } from '@/src/elo/useEloRating';
import { resolveAuthoritativeRemainingMs } from '@/src/match/authoritativeTimer';
import { resolveDidPlayerWin, resolveMatchPlayerColor } from '@/src/match/playerOutcome';
import { buildMatchRoutePath } from '@/src/match/buildMatchRoutePath';
import { isSuddenDeathState } from '@/src/match/suddenDeath';
import {
  buildForfeitTransitionCopy,
  buildReconnectGraceBannerText,
  FORFEIT_RESULT_TRANSITION_DELAY_MS,
  MATCH_EXIT_TRANSITION_POST_DELAY_MS,
  MATCH_EXIT_TRANSITION_PRE_DELAY_MS,
  TOURNAMENT_AUTO_RETURN_COUNTDOWN_MS,
  TOURNAMENT_WAITING_ROOM_TRANSITION_DELAY_MS,
} from '@/src/match/transitionPresentation';
import {
  buildOfflineCompletedMatchSummary,
  createOfflineMatchTelemetry,
  getBotOpponentType,
  recordOfflineHistoryEntries,
  recordOfflineRoll,
} from '@/src/offlineMatch/offlineMatchRewards';
import { useProgression } from '@/src/progression/useProgression';
import { useWallet } from '@/src/wallet/useWallet';
import {
  deriveServerConfirmedTournamentOutcome,
  isServerConfirmedTournamentTerminal,
} from '@/src/tournaments/terminalOutcome';
import { useTournamentAdvanceFlow } from '@/src/tournaments/useTournamentAdvanceFlow';
import { useScreenTransition } from '@/src/transitions/ScreenTransitionContext';
import { useInventory } from '@/src/store/InventoryContext';
import {
  getBotScoreTitle,
  getHumanScoreTitle,
  getPlayerColorForUserId,
  getSnapshotScoreTitle,
} from '@/src/match/playerTitles';
import { resolveMatchScoreRankTitles } from '@/src/match/scoreRankTitles';
import { isTournamentBotUserId } from '@/shared/tournamentBots';
import type { CosmeticDefinition } from '@/shared/cosmetics';
import {
  ALL_EMOJI_REACTION_OPTIONS,
  DEFAULT_EMOJI_REACTION_OPTIONS,
  EQUIPPABLE_EMOJI_REACTION_OPTIONS,
} from '@/shared/emojiReactions';
import { getAppendedHistoryEntries } from '@/shared/historyWindow';
import { useGameStore } from '@/store/useGameStore';
import { useShallow } from 'zustand/react/shallow';
import {
  resolveMatchStageBoardScale,
  resolveMobileBoardRowInset,
  resolveMobileBoardViewportSafetyInsets,
  resolveMobileReserveRailTopOffset,
  resolveMobileWebBoardTrayAlignmentCorrection,
  resolveMobileWebHeaderLift,
  resolveMatchStageReserveTrayScale,
  resolveMatchStageSideColumnWidth,
  resolveMatchStageTabletPortraitTuning,
  resolveMatchStageViewportHorizontalPadding,
  resolveMatchStageViewportMode,
} from '@/src/layout/matchStageViewport';
import { resolveVisibleViewportSize } from '@/src/layout/matchViewport';
import {
  PLAYTHROUGH_TUTORIAL_COMPLETION_MODAL,
  PLAYTHROUGH_TUTORIAL_ID,
  PLAYTHROUGH_TUTORIAL_LESSONS,
  PLAYTHROUGH_TUTORIAL_OPENING_PAGES,
  PLAYTHROUGH_TUTORIAL_SCRIPT,
  ROYAL_ROAD_LESSON_ID,
  ROYAL_ROAD_PAGES,
  getPlaythroughTutorialInstruction,
  getPlaythroughTutorialLessonState,
  isPlaythroughTutorialId,
} from '@/tutorials/playthroughTutorial';
import type { TutorialResultModalContent } from '@/tutorials/tutorialTypes';
import type { CompletedBotMatchRewardMode } from '@/shared/challenges';
import { isEloRatingChangeNotificationPayload } from '@/shared/elo';
import { isProgressionAwardNotificationPayload, type ProgressionAwardResponse, type ProgressionSnapshot } from '@/shared/progression';
import {
  EmojiReactionBroadcastPayload,
  EmojiReactionKey,
  EmojiReactionRequestPayload,
  MatchOpCode,
  MAX_EMOJI_REACTIONS_PER_MATCH,
  MoveRequestPayload,
  PieceSelectionRequestPayload,
  RematchDecision,
  RematchResponsePayload,
  RollRequestPayload,
  TournamentMatchRewardSummaryPayload,
  decodePayload,
  encodePayload,
  isEmojiReactionBroadcastPayload,
  isPieceSelectionBroadcastPayload,
  isServerErrorPayload,
  isStateSnapshotPayload,
  isTournamentMatchRewardSummaryPayload,
} from '@/shared/urMatchProtocol';
import { MatchData, MatchPresenceEvent, Socket } from '@heroiclabs/nakama-js';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Asset } from 'expo-asset';
import { useFonts } from 'expo-font';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Image,
  Platform,
  Pressable,
  Share,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const UR_BG_IMAGE = require('../../assets/images/ur_bg.png');
const MATCH_PRESENTATION_ASSETS = [
  UR_BG_IMAGE,
  BOARD_IMAGE_SOURCE,
  require('../../assets/trays/tray_light.png'),
  require('../../assets/trays/tray_dark.png'),
  require('../../assets/pieces/piece_light.png'),
  require('../../assets/pieces/piece_dark.png'),
  require('../../assets/dice/dice_marked.png'),
  require('../../assets/dice/dice_unmarked.png'),
  require('../../assets/buttons/roll_button.png'),
  require('../../assets/buttons/emoji_reaction_trigger.png'),
];

const MATCH_AMBIENT_EFFECTS = {
  bugEnabled: true,
  dustEnabled: true,
  leafEnabled: true,
  maxVisibleBugs: 1,
  maxVisibleLeaves: 1,
} as const;
const TOP_CHROME_ACCENT = '#C89820';
const TOP_CHROME_BORDER = urTheme.colors.cedar;
const VISUAL_TURN_TIMER_WARNING_THRESHOLD = 0.22;
const MOBILE_WEB_REEL_BOX_SCALE = 1.55;
const MOBILE_WEB_REEL_DICE_SIZE_SCALE = 1.2;
const MOBILE_WEB_REEL_DICE_IMAGE_SCALE = MOBILE_WEB_REEL_DICE_SIZE_SCALE / MOBILE_WEB_REEL_BOX_SCALE;
const MOBILE_WEB_REEL_RIGHT_SHIFT_RATIO = 0.18;
const MOBILE_WEB_ROLL_BUTTON_SCALE = 1.2;
const MOBILE_WEB_ROLL_BUTTON_SIZE_BOOST = 1.2;
const MOBILE_WEB_TOP_CHROME_SIZE_SCALE = 0.8;
const MATCH_CUE_FONT_FAMILY = 'CinzelDecorativeBold';
const HOURGLASS_HEIGHT_RATIO = 156 / 100;
const AUTO_ROLL_DELAY_MS = 550;
const BOARD_INTRO_FALLBACK_DELAY_MS = 400;
const TUTORIAL_PACING_MULTIPLIER = 2;
const TUTORIAL_BOT_ROLL_DELAY_MS = 850 * TUTORIAL_PACING_MULTIPLIER;
const TUTORIAL_BOT_MOVE_DELAY_MS = 1200 * TUTORIAL_PACING_MULTIPLIER;
const TUTORIAL_NO_MOVE_DELAY_MS = 850 * TUTORIAL_PACING_MULTIPLIER;
const ONLINE_MATCH_REWARD_REFRESH_RETRY_MS = 1200;
const MATCH_PRESENTATION_READY_FALLBACK_MS = 1200;
const XP_REWARD_WAIT_TIMEOUT_MS = 1_200;
const TOURNAMENT_REWARD_SUMMARY_FALLBACK_MS = 4_000;
const TOURNAMENT_EXIT_VALIDATION_TIMEOUT_MS = 5_000;
const MATCH_LEAVE_TIMEOUT_MS = 1_500;
const SHOULD_BYPASS_CINEMATIC_INTROS = process.env.NODE_ENV === 'test';
const JACKPOT_ROLL_VALUE = '4';
const JACKPOT_ROLL_PULSE_IN_MS = 180;
const JACKPOT_ROLL_GLOW_HOLD_MS = 500;
const JACKPOT_ROLL_PULSE_OUT_MS = 240;
const MOBILE_WEB_TUTORIAL_BANNER_MIN_SCORE_BOX_WIDTH = 74;
const MOBILE_WEB_TUTORIAL_BANNER_MAX_SCORE_BOX_WIDTH = 96;

const estimateMobileWebScoreBoxWidth = (viewportWidth: number): number =>
  Math.max(
    MOBILE_WEB_TUTORIAL_BANNER_MIN_SCORE_BOX_WIDTH,
    Math.min(MOBILE_WEB_TUTORIAL_BANNER_MAX_SCORE_BOX_WIDTH, Math.round(Math.max(0, viewportWidth) * 0.22)),
  );

const balanceBannerTextAcrossTwoLines = (text: string): string => {
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (words.length < 4) {
    return text;
  }

  let bestSplit = text;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let index = 1; index < words.length - 1; index += 1) {
    const firstLine = words.slice(0, index).join(' ');
    const secondLine = words.slice(index).join(' ');
    const score = Math.abs(firstLine.length - secondLine.length);

    if (score < bestScore) {
      bestScore = score;
      bestSplit = `${firstLine}\n${secondLine}`;
    }
  }

  return bestSplit;
};

type PostMatchPresentationStage = 'hidden' | 'xp_reward_wait' | 'xp_reward_play' | 'result';

type ResolvedXpRewardPresentation = {
  previousTotalXp: number;
  newTotalXp: number;
  awardedXp: number;
};

const sanitizeXpPresentationValue = (value: number): number =>
  Math.max(0, Number.isFinite(value) ? Math.floor(value) : 0);

const buildResolvedXpRewardPresentation = (
  previousTotalXp: number,
  newTotalXp: number,
): ResolvedXpRewardPresentation | null => {
  const sanitizedPreviousTotalXp = sanitizeXpPresentationValue(previousTotalXp);
  const sanitizedNewTotalXp = sanitizeXpPresentationValue(newTotalXp);

  if (sanitizedNewTotalXp <= sanitizedPreviousTotalXp) {
    return null;
  }

  return {
    previousTotalXp: sanitizedPreviousTotalXp,
    newTotalXp: sanitizedNewTotalXp,
    awardedXp: sanitizedNewTotalXp - sanitizedPreviousTotalXp,
  };
};

const resolvePreferredXpRewardPresentation = (params: {
  matchId: string | string[] | undefined;
  tournamentRewardSummary: TournamentMatchRewardSummaryPayload | null;
  preMatchTotalXp: number | null;
  progression: ProgressionSnapshot | null;
  lastProgressionAward: ProgressionAwardResponse | null;
}): ResolvedXpRewardPresentation | null => {
  const resolvedMatchId = typeof params.matchId === 'string' ? params.matchId : null;

  if (
    resolvedMatchId &&
    params.tournamentRewardSummary &&
    params.tournamentRewardSummary.matchId === resolvedMatchId
  ) {
    return buildResolvedXpRewardPresentation(
      params.tournamentRewardSummary.totalXpOld,
      params.tournamentRewardSummary.totalXpNew,
    );
  }

  if (params.progression) {
    if (params.preMatchTotalXp !== null) {
      const fromPreMatchSnapshot = buildResolvedXpRewardPresentation(
        params.preMatchTotalXp,
        params.progression.totalXp,
      );

      if (fromPreMatchSnapshot) {
        return fromPreMatchSnapshot;
      }
    }

    if (resolvedMatchId && params.lastProgressionAward?.matchId === resolvedMatchId) {
      const fromAwardBackfill = buildResolvedXpRewardPresentation(
        params.lastProgressionAward.previousTotalXp,
        params.progression.totalXp,
      );

      if (fromAwardBackfill) {
        return fromAwardBackfill;
      }
    }
  }

  return null;
};

const resolveFallbackXpRewardPresentation = (params: {
  matchId: string | string[] | undefined;
  lastProgressionAward: ProgressionAwardResponse | null;
}): ResolvedXpRewardPresentation | null => {
  const resolvedMatchId = typeof params.matchId === 'string' ? params.matchId : null;

  if (!resolvedMatchId || params.lastProgressionAward?.matchId !== resolvedMatchId) {
    return null;
  }

  return buildResolvedXpRewardPresentation(
    params.lastProgressionAward.previousTotalXp,
    params.lastProgressionAward.newTotalXp,
  );
};

// Shrinks the board so the lesson card fits below it on a phone.
const ROYAL_ROAD_BOARD_SCALE = 0.6;
const PHONE_LANDSCAPE_RAIL_WIDTH = 44;
const PHONE_LANDSCAPE_DICE_WIDTH = 232;

const JackpotRollResultText = ({
  active,
  children,
  numberOfLines = 1,
  style,
}: {
  active: boolean;
  children: string;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
}) => {
  const glow = useRef(new Animated.Value(0)).current;
  const shouldUseNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    glow.stopAnimation();
    glow.setValue(0);

    if (!active) {
      return;
    }

    const animation = Animated.sequence([
      Animated.timing(glow, {
        toValue: 1,
        duration: JACKPOT_ROLL_PULSE_IN_MS,
        useNativeDriver: shouldUseNativeDriver,
      }),
      Animated.delay(JACKPOT_ROLL_GLOW_HOLD_MS),
      Animated.timing(glow, {
        toValue: 0,
        duration: JACKPOT_ROLL_PULSE_OUT_MS,
        useNativeDriver: shouldUseNativeDriver,
      }),
    ]);

    animation.start();

    return () => {
      glow.stopAnimation();
    };
  }, [active, children, glow, shouldUseNativeDriver]);

  return (
    <View pointerEvents="none" style={[styles.jackpotRollTextWrap, children ? styles.rollResultPlate : null]}>
      <Animated.Text
        numberOfLines={numberOfLines}
        style={[
          style,
          styles.jackpotRollGlowText,
          {
            opacity: glow.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
            transform: [
              {
                scale: glow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.08],
                }),
              },
            ],
            textShadowColor: 'rgba(232, 191, 66, 0.95)',
            textShadowRadius: 14,
          },
        ]}
      >
        {children}
      </Animated.Text>
      <Animated.Text
        numberOfLines={numberOfLines}
        style={[
          style,
          styles.jackpotRollGlowText,
          {
            opacity: glow.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.92],
            }),
            transform: [
              {
                scale: glow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.04],
                }),
              },
            ],
            textShadowColor: 'rgba(246, 225, 136, 0.98)',
            textShadowRadius: 8,
          },
        ]}
      >
        {children}
      </Animated.Text>
      <Text numberOfLines={numberOfLines} style={style}>
        {children}
      </Text>
    </View>
  );
};

const measureViewInWindow = (
  view: View | null,
  onMeasured: (x: number, y: number, width: number, height: number) => void,
): void => {
  if (!view) {
    return;
  }

  try {
    view.measureInWindow(onMeasured);
  } catch {
    // Ignore stale-node layout probes during web reflows/unmounts.
  }
};

const isMatchNotFoundSocketError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const record = error as Record<string, unknown>;
  return record.code === 4 && typeof record.message === 'string' && /match not found/i.test(record.message);
};

const isUnauthorizedNakamaError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const record = error as Record<string, unknown>;
  if (record.status === 401 || record.statusCode === 401 || record.code === 401) {
    return true;
  }

  return typeof record.message === 'string' && /unauthorized|expired|token/i.test(record.message);
};

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number): Promise<T | null> => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
};

type TournamentStatusSnapshot = Awaited<ReturnType<typeof getPublicTournamentStatus>>;

const getSingleEliminationRoundCountFromSnapshot = (
  snapshot: TournamentStatusSnapshot | null | undefined,
): number | null => {
  const sizeCandidates = [snapshot?.tournament?.maxEntrants, snapshot?.tournament?.entrants];

  for (const candidate of sizeCandidates) {
    if (typeof candidate !== 'number' || !Number.isFinite(candidate)) {
      continue;
    }

    const normalized = Math.floor(candidate);
    if (normalized < 2 || (normalized & (normalized - 1)) !== 0) {
      continue;
    }

    return Math.log2(normalized);
  }

  return null;
};

const deriveFinalRoundTournamentTerminalOutcome = (
  snapshot: TournamentStatusSnapshot | null | undefined,
  options: {
    didPlayerWin: boolean;
    initialRound: number | null;
  },
): 'champion' | 'runner_up' | null => {
  const totalRounds = getSingleEliminationRoundCountFromSnapshot(snapshot);
  const currentRound =
    options.initialRound ??
    snapshot?.tournament?.participation?.currentRound ??
    snapshot?.tournament?.currentRound ??
    null;

  if (totalRounds === null || currentRound !== totalRounds) {
    return null;
  }

  return options.didPlayerWin ? 'champion' : 'runner_up';
};

const isTerminalTournamentStatusSnapshot = (
  snapshot: TournamentStatusSnapshot | null | undefined,
  options: {
    didPlayerWin: boolean;
    initialRound: number | null;
  },
): boolean => {
  const lifecycle = snapshot?.tournament?.lifecycle ?? null;
  const participationState = snapshot?.tournament?.participation?.state ?? null;

  return (
    lifecycle === 'finalized' ||
    lifecycle === 'closed' ||
    participationState === 'champion' ||
    participationState === 'runner_up' ||
    participationState === 'eliminated' ||
    deriveFinalRoundTournamentTerminalOutcome(snapshot, options) !== null
  );
};

const deriveTerminalTournamentOutcomeFromSnapshot = (
  snapshot: TournamentStatusSnapshot | null | undefined,
  options: {
    didPlayerWin: boolean;
    initialRound: number | null;
  },
): 'champion' | 'runner_up' | 'eliminated' | null => {
  const lifecycle = snapshot?.tournament?.lifecycle ?? null;
  const participationState = snapshot?.tournament?.participation?.state ?? null;
  const finalPlacement = snapshot?.tournament?.participation?.finalPlacement ?? null;

  if (
    participationState === 'champion' ||
    participationState === 'runner_up' ||
    participationState === 'eliminated'
  ) {
    return participationState;
  }

  if (lifecycle === 'finalized' || lifecycle === 'closed') {
    if (finalPlacement === 1) {
      return 'champion';
    }

    if (finalPlacement === 2) {
      return 'runner_up';
    }
  }

  return deriveFinalRoundTournamentTerminalOutcome(snapshot, options);
};

const isServerConfirmedTournamentStatusSnapshot = (
  snapshot: TournamentStatusSnapshot | null | undefined,
): boolean => isServerConfirmedTournamentTerminal(snapshot?.tournament);

const deriveServerConfirmedTournamentOutcomeFromSnapshot = (
  snapshot: TournamentStatusSnapshot | null | undefined,
): 'champion' | 'runner_up' | 'eliminated' | null =>
  deriveServerConfirmedTournamentOutcome(snapshot?.tournament);

type MatchMomentCueKind = 'play' | 'opponentJoined' | 'opponentDisconnected' | 'suddenDeath';
type RollButtonLatchPhase = 'idle' | 'awaitingOutcome' | 'awaitingTurnReset';
type TutorialCoachPhase =
  | 'idle'
  | 'opening'
  | 'interlude'
  | 'lesson_play'
  | 'lesson_result'
  | 'completion'
  | 'freeplay';

const MATCH_MOMENT_CUES: Record<MatchMomentCueKind, Omit<MatchMomentIndicatorCue, 'id'>> = {
  play: {
    message: 'Play!',
    accent: urTheme.colors.goldBright,
    border: 'rgba(240, 192, 64, 0.86)',
    glow: 'rgba(240, 192, 64, 0.26)',
    background: 'rgba(48, 28, 14, 0.94)',
    durationMs: 1100,
  },
  opponentJoined: {
    message: 'Opponent Joined',
    accent: urTheme.colors.goldBright,
    border: 'rgba(246, 214, 151, 0.86)',
    glow: 'rgba(90, 168, 255, 0.16)',
    background: 'rgba(20, 32, 37, 0.94)',
    durationMs: 1450,
  },
  opponentDisconnected: {
    message: 'Opponent Disconnected',
    accent: urTheme.colors.carnelianBright,
    border: 'rgba(232, 98, 46, 0.86)',
    glow: 'rgba(232, 98, 46, 0.2)',
    background: 'rgba(47, 20, 15, 0.94)',
    durationMs: 1500,
  },
  suddenDeath: {
    message: 'Sudden Death',
    accent: '#8EA6FF',
    border: 'rgba(116, 145, 230, 0.88)',
    glow: 'rgba(27, 60, 142, 0.24)',
    background: 'rgba(13, 20, 44, 0.95)',
    durationMs: 1650,
  },
};

const EMOJI_BY_KEY: Record<EmojiReactionKey, string> = ALL_EMOJI_REACTION_OPTIONS.reduce(
  (entries, option) => ({
    ...entries,
    [option.key]: option.emoji,
  }),
  {} as Record<EmojiReactionKey, string>,
);

interface BoardTargetFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface HeldRollDisplay {
  value: number;
  label: string | null;
}

type QueuedFloatingReaction = FloatingEmojiReactionItem;

const isMoveMatch = (left: MoveAction, right: MoveAction) =>
  left.pieceId === right.pieceId && left.fromIndex === right.fromIndex && left.toIndex === right.toIndex;

const getRematchDecisionLabel = (decision: RematchDecision): 'Yes' | 'No' | 'Not answered' => {
  if (decision === 'accepted') {
    return 'Yes';
  }
  if (decision === 'declined') {
    return 'No';
  }
  return 'Not answered';
};

export function GameRoom() {
  const {
    id,
    offline,
    botDifficulty,
    tutorial,
    modeId,
    privateMatch,
    privateHost,
    privateCode,
    tournamentRunId,
    tournamentId,
    tournamentName,
    tournamentRound,
    spectator,
  } = useLocalSearchParams<{
    id?: string | string[];
    offline?: string | string[];
    botDifficulty?: string | string[];
    tutorial?: string | string[];
    modeId?: string | string[];
    privateMatch?: string | string[];
    privateHost?: string | string[];
    privateCode?: string | string[];
    tournamentRunId?: string | string[];
    tournamentId?: string | string[];
    tournamentName?: string | string[];
    tournamentRound?: string | string[];
    spectator?: string | string[];
  }>();
  const router = useRouter();
  const runScreenTransition = useScreenTransition();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [webVisualViewportSize, setWebVisualViewportSize] = React.useState<{ width: number; height: number } | null>(null);
  const [arePresentationAssetsReady, setArePresentationAssetsReady] = React.useState(SHOULD_BYPASS_CINEMATIC_INTROS);
  const [haveLoadedMatchPreferences, setHaveLoadedMatchPreferences] = React.useState(SHOULD_BYPASS_CINEMATIC_INTROS);
  const [hasMatchPresentationFallbackElapsed, setHasMatchPresentationFallbackElapsed] = React.useState(false);
  const isMatchStageExternal = Platform.OS === 'ios';
  const [ancientCueFontLoaded, ancientCueFontError] = useFonts({
    [MATCH_CUE_FONT_FAMILY]: require('../../assets/fonts/CinzelDecorative-Bold.ttf'),
  });
  const { user } = useAuth();
  const { equippedEmoteCosmetics } = useInventory();

  const matchId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);
  const offlineParam = useMemo(() => (Array.isArray(offline) ? offline[0] : offline), [offline]);
  const botDifficultyParam = useMemo(
    () => (Array.isArray(botDifficulty) ? botDifficulty[0] : botDifficulty),
    [botDifficulty],
  );
  const tutorialParam = useMemo(() => (Array.isArray(tutorial) ? tutorial[0] : tutorial), [tutorial]);
  const modeIdParam = useMemo(() => (Array.isArray(modeId) ? modeId[0] : modeId), [modeId]);
  const privateMatchParam = useMemo(
    () => (Array.isArray(privateMatch) ? privateMatch[0] : privateMatch),
    [privateMatch],
  );
  const privateHostParam = useMemo(
    () => (Array.isArray(privateHost) ? privateHost[0] : privateHost),
    [privateHost],
  );
  const privateCodeParam = useMemo(
    () => (Array.isArray(privateCode) ? privateCode[0] : privateCode),
    [privateCode],
  );
  const tournamentRunIdParam = useMemo(
    () => (Array.isArray(tournamentRunId) ? tournamentRunId[0] : tournamentRunId),
    [tournamentRunId],
  );
  const tournamentIdParam = useMemo(
    () => (Array.isArray(tournamentId) ? tournamentId[0] : tournamentId),
    [tournamentId],
  );
  const tournamentNameParam = useMemo(
    () => (Array.isArray(tournamentName) ? tournamentName[0] : tournamentName),
    [tournamentName],
  );
  const tournamentRoundParam = useMemo(
    () => (Array.isArray(tournamentRound) ? tournamentRound[0] : tournamentRound),
    [tournamentRound],
  );
  const spectatorParam = useMemo(
    () => (Array.isArray(spectator) ? spectator[0] : spectator),
    [spectator],
  );
  const resolvedBotDifficulty = useMemo(
    () => (isBotDifficulty(botDifficultyParam) ? botDifficultyParam : DEFAULT_BOT_DIFFICULTY),
    [botDifficultyParam],
  );
  const tutorialId = useMemo(
    () => (isPlaythroughTutorialId(tutorialParam) ? tutorialParam : null),
    [tutorialParam],
  );
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const syncVisualViewport = () => {
      const nextSize = resolveVisibleViewportSize(
        { width, height },
        window.visualViewport
          ? {
            width: window.visualViewport.width,
            height: window.visualViewport.height,
          }
          : {
            width: window.innerWidth,
            height: window.innerHeight,
          },
      );

      setWebVisualViewportSize((current) => {
        if (current && current.width === nextSize.width && current.height === nextSize.height) {
          return current;
        }

        return nextSize;
      });
    };

    syncVisualViewport();

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('resize', syncVisualViewport);
    }
    if (typeof window.visualViewport?.addEventListener === 'function') {
      window.visualViewport.addEventListener('resize', syncVisualViewport);
      window.visualViewport.addEventListener('scroll', syncVisualViewport);
    }

    return () => {
      if (typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', syncVisualViewport);
      }
      if (typeof window.visualViewport?.removeEventListener === 'function') {
        window.visualViewport.removeEventListener('resize', syncVisualViewport);
        window.visualViewport.removeEventListener('scroll', syncVisualViewport);
      }
    };
  }, [height, width]);
  useEffect(() => {
    if (SHOULD_BYPASS_CINEMATIC_INTROS) {
      return;
    }

    let isMounted = true;

    const preloadPresentationAssets = async () => {
      try {
        await Asset.loadAsync(MATCH_PRESENTATION_ASSETS);
      } catch {
        // Fall back to the normal render path if preloading fails.
      } finally {
        if (isMounted) {
          setArePresentationAssetsReady(true);
        }
      }
    };

    void preloadPresentationAssets();

    return () => {
      isMounted = false;
    };
  }, []);
  const { width: viewportWidth, height: viewportHeight } = useMemo(
    () =>
      resolveVisibleViewportSize(
        { width, height },
        Platform.OS === 'web' ? webVisualViewportSize : null,
      ),
    [height, webVisualViewportSize, width],
  );
  const isOffline = useMemo(
    () =>
      offlineParam === '1' ||
      !isNakamaEnabled() ||
      !hasNakamaConfig() ||
      String(matchId ?? '').startsWith('local-'),
    [matchId, offlineParam],
  );

  const {
    gameState,
    roll,
    makeMove,
    validMoves,
    reset,
    userId,
    playerColor,
    matchPresences,
    lastProgressionAward,
    lastEloRatingChange,
    initGame,
    setMatchId,
    matchId: storedMatchId,
    matchToken,
    serverRevision,
    authoritativeServerTimeMs,
    authoritativeTurnDurationMs,
    authoritativeTurnDeadlineMs,
    authoritativeTurnRemainingMs,
    authoritativeActiveTimedPlayerColor,
    authoritativeActiveTimedPhase,
    authoritativeHistoryCount = 0,
    authoritativePlayers,
    authoritativeRollDisplayValue,
    authoritativeRollDisplayLabel,
    authoritativeReconnectingPlayerColor,
    authoritativeReconnectGraceDurationMs,
    authoritativeReconnectDeadlineMs,
    authoritativeReconnectRemainingMs,
    authoritativeMatchEnd,
    authoritativeRematch,
    authoritativeSnapshotReceivedAtMs,
    applyServerSnapshot,
    setGameStateFromServer,
    setPlayerColor,
    setUserId,
    setOnlineMode,
    setMatchPresences,
    updateMatchPresences,
    setLastProgressionAward,
    setLastProgressionSnapshot,
    setLastEloRatingChange,
    setLastEloRatingProfileSnapshot,
    setLastChallengeProgressSnapshot,
    setSocketState,
    socketState,
    setRollCommandSender,
    setMoveCommandSender,
    spectatorPlayerLabels,
    passTurn,
    setAutoPassNoMoveTurns,
  } = useGameStore(
    useShallow((state) => ({
      gameState: state.gameState,
      roll: state.roll,
      makeMove: state.makeMove,
      passTurn: state.passTurn,
      setAutoPassNoMoveTurns: state.setAutoPassNoMoveTurns,
      validMoves: state.validMoves,
      reset: state.reset,
      userId: state.userId,
      playerColor: state.playerColor,
      matchPresences: state.matchPresences,
      lastProgressionAward: state.lastProgressionAward,
      lastEloRatingChange: state.lastEloRatingChange,
      initGame: state.initGame,
      setMatchId: state.setMatchId,
      matchId: state.matchId,
      matchToken: state.matchToken,
      serverRevision: state.serverRevision,
      authoritativeServerTimeMs: state.authoritativeServerTimeMs,
      authoritativeTurnDurationMs: state.authoritativeTurnDurationMs,
      authoritativeTurnDeadlineMs: state.authoritativeTurnDeadlineMs,
      authoritativeTurnRemainingMs: state.authoritativeTurnRemainingMs,
      authoritativeActiveTimedPlayerColor: state.authoritativeActiveTimedPlayerColor,
      authoritativeActiveTimedPhase: state.authoritativeActiveTimedPhase,
      authoritativeHistoryCount: state.authoritativeHistoryCount,
      authoritativePlayers: state.authoritativePlayers,
      authoritativeRollDisplayValue: state.authoritativeRollDisplayValue,
      authoritativeRollDisplayLabel: state.authoritativeRollDisplayLabel,
      authoritativeReconnectingPlayerColor: state.authoritativeReconnectingPlayerColor,
      authoritativeReconnectGraceDurationMs: state.authoritativeReconnectGraceDurationMs,
      authoritativeReconnectDeadlineMs: state.authoritativeReconnectDeadlineMs,
      authoritativeReconnectRemainingMs: state.authoritativeReconnectRemainingMs,
      authoritativeMatchEnd: state.authoritativeMatchEnd,
      authoritativeRematch: state.authoritativeRematch,
      authoritativeSnapshotReceivedAtMs: state.authoritativeSnapshotReceivedAtMs,
      applyServerSnapshot: state.applyServerSnapshot,
      setGameStateFromServer: state.setGameStateFromServer,
      setPlayerColor: state.setPlayerColor,
      setUserId: state.setUserId,
      setOnlineMode: state.setOnlineMode,
      setMatchPresences: state.setMatchPresences,
      updateMatchPresences: state.updateMatchPresences,
      setLastProgressionAward: state.setLastProgressionAward,
      setLastProgressionSnapshot: state.setLastProgressionSnapshot,
      setLastEloRatingChange: state.setLastEloRatingChange,
      setLastEloRatingProfileSnapshot: state.setLastEloRatingProfileSnapshot,
      setLastChallengeProgressSnapshot: state.setLastChallengeProgressSnapshot,
      setSocketState: state.setSocketState,
      socketState: state.socketState,
      setRollCommandSender: state.setRollCommandSender,
      setMoveCommandSender: state.setMoveCommandSender,
      spectatorPlayerLabels: state.spectatorPlayerLabels,
    })),
  );
  const [resolvedRouteMatchConfig, setResolvedRouteMatchConfig] = React.useState<{
    key: string | null;
    config: MatchConfig | null | undefined;
  }>({
    key: null,
    config: undefined,
  });
  const routeMatchConfigKey = useMemo(
    () => (matchId && modeIdParam ? `${matchId}:${modeIdParam}` : null),
    [matchId, modeIdParam],
  );
  const fallbackResolvedMatchConfig = useMemo(() => getMatchConfig(modeIdParam), [modeIdParam]);
  const hasResolvedRouteMatchConfigForCurrentRoute =
    resolvedRouteMatchConfig.key === routeMatchConfigKey && resolvedRouteMatchConfig.config !== undefined;
  const resolvedMatchConfig = useMemo(() => {
    if (storedMatchId === matchId) {
      return gameState.matchConfig;
    }

    return hasResolvedRouteMatchConfigForCurrentRoute && resolvedRouteMatchConfig.config
      ? resolvedRouteMatchConfig.config
      : fallbackResolvedMatchConfig;
  }, [
    fallbackResolvedMatchConfig,
    gameState.matchConfig,
    hasResolvedRouteMatchConfigForCurrentRoute,
    matchId,
    resolvedRouteMatchConfig.config,
    storedMatchId,
  ]);
  const shouldWaitForRouteMatchConfig =
    routeMatchConfigKey !== null &&
    storedMatchId !== matchId &&
    !isMatchModeId(modeIdParam) &&
    !hasResolvedRouteMatchConfigForCurrentRoute;
  useEffect(() => {
    if (!routeMatchConfigKey || storedMatchId === matchId || isMatchModeId(modeIdParam) || !modeIdParam) {
      return;
    }

    let cancelled = false;
    setResolvedRouteMatchConfig({ key: routeMatchConfigKey, config: undefined });

    void (async () => {
      try {
        const resolvedCustomMatchConfig = await resolveGameModeMatchConfig(modeIdParam, {
          allowsXp: true,
          allowsChallenges: true,
          allowsCoins: true,
          allowsOnline: true,
          allowsRankedStats: true,
          isPracticeMode: false,
        });

        if (!cancelled) {
          setResolvedRouteMatchConfig(
            resolvedCustomMatchConfig.modeId === modeIdParam
              ? { key: routeMatchConfigKey, config: resolvedCustomMatchConfig }
              : { key: routeMatchConfigKey, config: null },
          );
        }
      } catch {
        if (!cancelled) {
          setResolvedRouteMatchConfig({ key: routeMatchConfigKey, config: null });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [matchId, modeIdParam, routeMatchConfigKey, storedMatchId]);
  const { progression, refresh: refreshProgression, errorMessage: progressionError } = useProgression();
  const { refresh: refreshWallet } = useWallet();
  const { ratingProfile, refresh: refreshElo } = useEloRating();
  const {
    definitions: challengeDefinitions,
    progress: challengeProgress,
    refresh: refreshChallenges,
  } = useChallenges();
  const isPlaythroughTutorialMatch = tutorialId === PLAYTHROUGH_TUTORIAL_ID;
  const useAuthoritativeRollDisplay = !isOffline && !isPlaythroughTutorialMatch;
  const effectiveMatchConfig = storedMatchId === matchId ? gameState.matchConfig : resolvedMatchConfig;
  const isOfflineBotMatch = isOffline && effectiveMatchConfig.opponentType === 'bot';
  const isOfflineLocalPvPMatch = isOffline && effectiveMatchConfig.opponentType === 'human';
  const isPrivateMatch = privateMatchParam === '1';
  const isPrivateMatchHost = privateHostParam === '1';
  const privateMatchCode = privateCodeParam ?? null;
  const isTournamentMatch = Boolean(tournamentRunIdParam && tournamentIdParam);
  const isSpectatorMode = !isOffline && spectatorParam === '1';
  const tournamentDisplayName = tournamentNameParam ?? 'Tournament Match';
  const pieceCountPerSide = effectiveMatchConfig.pieceCountPerSide;
  const isPracticeModeMatch = effectiveMatchConfig.isPracticeMode;
  const rulesIntro = useMemo(
    () => (isMatchModeId(effectiveMatchConfig.modeId) ? getMatchRulesIntro(effectiveMatchConfig.modeId) : null),
    [effectiveMatchConfig.modeId],
  );
  const offlineBotRewardMode: CompletedBotMatchRewardMode | undefined =
    isPlaythroughTutorialMatch ? 'base_win_only' : undefined;
  const authenticatedUserId = userId ?? user?.nakamaUserId ?? user?.id ?? null;
  const playerRankTitle = user?.provider === 'guest' ? 'Laborer' : progression?.currentRank ?? null;
  const effectiveHistoryCount = isOffline
    ? gameState.history.length
    : Math.max(authoritativeHistoryCount, gameState.history.length);
  const humanScoreTitle = useMemo(() => getHumanScoreTitle(user), [user]);
  const resolvedPlayerColor = useMemo(
    () =>
      resolveMatchPlayerColor({
        playerColor,
        authoritativePlayers,
        userId: authenticatedUserId,
      }),
    [authenticatedUserId, authoritativePlayers, playerColor],
  );
  const cosmeticPlayerColor = isOfflineLocalPvPMatch ? null : resolvedPlayerColor;
  const scoreTitles = useMemo<Record<PlayerColor, string>>(() => {
    if (isOffline) {
      if (isOfflineLocalPvPMatch) {
        return {
          light: 'Player 1',
          dark: 'Player 2',
        };
      }

      return {
        light: humanScoreTitle,
        dark: getBotScoreTitle(resolvedBotDifficulty),
      };
    }

    return {
      light:
        getSnapshotScoreTitle(authoritativePlayers, 'light') ??
        spectatorPlayerLabels?.[0] ??
        (resolvedPlayerColor === 'light' ? humanScoreTitle : 'LIGHT'),
      dark:
        getSnapshotScoreTitle(authoritativePlayers, 'dark') ??
        spectatorPlayerLabels?.[1] ??
        (resolvedPlayerColor === 'dark' ? humanScoreTitle : 'DARK'),
    };
  }, [authoritativePlayers, humanScoreTitle, isOffline, isOfflineLocalPvPMatch, resolvedBotDifficulty, resolvedPlayerColor, spectatorPlayerLabels]);
  const scoreRankTitles = useMemo<Record<PlayerColor, string | null>>(
    () =>
      resolveMatchScoreRankTitles({
        authoritativePlayers,
        isOffline,
        isOfflineLocalPvPMatch,
        humanScoreTitle,
        playerRankTitle,
        resolvedPlayerColor,
        scoreTitles,
      }),
    [authoritativePlayers, humanScoreTitle, isOffline, isOfflineLocalPvPMatch, playerRankTitle, resolvedPlayerColor, scoreTitles],
  );
  const hasAssignedColor = resolvedPlayerColor === 'light' || resolvedPlayerColor === 'dark';
  const canSyncOfflineBotRewards =
    isOfflineBotMatch && effectiveMatchConfig.allowsXp && isNakamaEnabled() && hasNakamaConfig() && Boolean(user);
  const shouldShowAccountRewards =
    !isSpectatorMode && ((!isOffline && (effectiveMatchConfig.allowsXp || isPrivateMatch)) || canSyncOfflineBotRewards);
  const shouldShowChallengeRewards =
    shouldShowAccountRewards &&
    effectiveMatchConfig.allowsChallenges &&
    !isPlaythroughTutorialMatch;
  const isRankedHumanMatch =
    !isSpectatorMode &&
    !isOffline &&
    (effectiveMatchConfig.allowsRankedStats || isTournamentMatch) &&
    !isPlaythroughTutorialMatch;
  const eloUnchangedReason = isRankedHumanMatch
    ? null
    : isOffline
        ? 'Offline matches do not affect Elo.'
        : !effectiveMatchConfig.allowsRankedStats && !isTournamentMatch
          ? 'This mode does not affect Elo.'
          : 'Elo was unchanged for this match.';
  const effectiveMatchToken = storedMatchId === matchId ? matchToken : null;
  const localInteractionColor = isOfflineLocalPvPMatch ? gameState.currentTurn : resolvedPlayerColor;
  const hasInteractiveColor = localInteractionColor === 'light' || localInteractionColor === 'dark';
  const isMyTurn = hasInteractiveColor && gameState.currentTurn === localInteractionColor;
  const activeTurnColor: PlayerColor = gameState.currentTurn;
  const resolvedDidPlayerWin = resolveDidPlayerWin({
    winnerColor: gameState.winner,
    resolvedPlayerColor,
    authoritativeMatchEnd,
    userId: authenticatedUserId,
  });
  const didPlayerWin = resolvedDidPlayerWin === true;
  const tournamentPlayerUserId = authenticatedUserId;
  const initialTournamentRound = useMemo(() => {
    if (!tournamentRoundParam) {
      return null;
    }

    const parsed = Number(tournamentRoundParam);
    return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : null;
  }, [tournamentRoundParam]);
  const onlineMatchEnd = isOffline ? null : authoritativeMatchEnd;
  const localPvPWinnerColor = isOfflineLocalPvPMatch && gameState.winner ? gameState.winner : null;
  const winModalTitle = localPvPWinnerColor
    ? `${scoreTitles[localPvPWinnerColor]} Wins`
    : resolvedDidPlayerWin === null
      ? 'Match Complete'
      : didPlayerWin
        ? 'Victory'
        : 'Defeat';
  const isOnlineForfeit =
    onlineMatchEnd?.reason === 'forfeit_inactivity' || onlineMatchEnd?.reason === 'forfeit_disconnect';
  const tournamentEliminationMessage =
    onlineMatchEnd?.reason === 'forfeit_disconnect'
      ? 'You disconnected and did not return in time, so you were eliminated from the tournament.'
      : onlineMatchEnd?.reason === 'forfeit_inactivity'
        ? 'You forfeited due to inactivity and were eliminated from the tournament.'
        : 'Your tournament run has ended.';
  const winModalMessage = useMemo(() => {
    if (localPvPWinnerColor) {
      return `${scoreTitles[localPvPWinnerColor]} bore off all ${pieceCountPerSide} pieces in this local PvP match.`;
    }

    if (hasAssignedColor && onlineMatchEnd?.reason === 'forfeit_inactivity') {
      return didPlayerWin ? 'Opponent forfeited due to inactivity.' : 'You forfeited due to inactivity.';
    }

    if (hasAssignedColor && onlineMatchEnd?.reason === 'forfeit_disconnect') {
      return didPlayerWin ? 'Opponent disconnected and did not return.' : 'You disconnected and did not return in time.';
    }

    const own = resolvedPlayerColor ?? 'light';
    const line = getResultLine({
      didWin: didPlayerWin,
      own: gameState[own].finishedCount,
      opponent: gameState[own === 'light' ? 'dark' : 'light'].finishedCount,
      total: pieceCountPerSide,
    });
    return isOfflineBotMatch ? `${line}\n\n${getNextGoal(didPlayerWin, resolvedBotDifficulty)}` : line;
  }, [
    didPlayerWin,
    gameState,
    hasAssignedColor,
    isOfflineBotMatch,
    localPvPWinnerColor,
    onlineMatchEnd,
    pieceCountPerSide,
    resolvedBotDifficulty,
    resolvedPlayerColor,
    scoreTitles,
  ]);
  const nextBotDifficulty = isOfflineBotMatch ? getNextBotDifficulty(didPlayerWin, resolvedBotDifficulty) : null;
  const joinedPlayerCount = useMemo(() => {
    if (isOffline) {
      return 0;
    }

    const presenceIds = new Set(matchPresences);
    if (userId) {
      presenceIds.add(userId);
    }

    return presenceIds.size;
  }, [isOffline, matchPresences, userId]);
  const tournamentBotOpponentColor = useMemo<PlayerColor | null>(() => {
    if (isOffline || !isTournamentMatch || !authoritativePlayers) {
      return null;
    }

    if (
      authoritativePlayers.light.userId !== authenticatedUserId &&
      isTournamentBotUserId(authoritativePlayers.light.userId)
    ) {
      return 'light';
    }

    if (
      authoritativePlayers.dark.userId !== authenticatedUserId &&
      isTournamentBotUserId(authoritativePlayers.dark.userId)
    ) {
      return 'dark';
    }

    return null;
  }, [authoritativePlayers, authenticatedUserId, isOffline, isTournamentMatch]);
  const tournamentBotOpponentTitle = useMemo(() => {
    if (!tournamentBotOpponentColor) {
      return null;
    }

    return (
      getSnapshotScoreTitle(authoritativePlayers, tournamentBotOpponentColor) ??
      scoreTitles[tournamentBotOpponentColor]
    );
  }, [authoritativePlayers, scoreTitles, tournamentBotOpponentColor]);
  const hasTournamentBotOpponent = tournamentBotOpponentColor !== null;
  const hasOpponentJoined =
    !isOffline &&
    (joinedPlayerCount >= 2 || gameState.winner !== null || authoritativeMatchEnd !== null || hasTournamentBotOpponent);
  const isOnlineHumanMatch = !isOffline && !hasTournamentBotOpponent;
  const isEligibleForRematch =
    !isSpectatorMode &&
    isOnlineHumanMatch &&
    !isTournamentMatch &&
    authoritativeMatchEnd !== null;
  const opponentUserId = useMemo(() => {
    if (!authoritativePlayers || !authenticatedUserId) {
      return null;
    }

    if (authoritativePlayers.light.userId && authoritativePlayers.light.userId !== authenticatedUserId) {
      return authoritativePlayers.light.userId;
    }

    if (authoritativePlayers.dark.userId && authoritativePlayers.dark.userId !== authenticatedUserId) {
      return authoritativePlayers.dark.userId;
    }

    return null;
  }, [authoritativePlayers, authenticatedUserId]);
  const opponentFeedbackLabel = useMemo(() => {
    if (!authoritativePlayers || !opponentUserId) {
      return null;
    }

    const opponentColor =
      authoritativePlayers.light.userId === opponentUserId
        ? 'light'
        : authoritativePlayers.dark.userId === opponentUserId
          ? 'dark'
          : null;

    if (!opponentColor) {
      return opponentUserId;
    }

    const opponent = authoritativePlayers[opponentColor];
    return opponent.title ?? opponent.rankTitle ?? opponent.userId ?? opponentUserId;
  }, [authoritativePlayers, opponentUserId]);
  const myRematchDecision = useMemo<RematchDecision>(() => {
    if (!authoritativeRematch || !authenticatedUserId) {
      return 'pending';
    }

    const decisionsByUserId = authoritativeRematch.decisionsByUserId ?? {};
    const decision = decisionsByUserId[authenticatedUserId];
    if (decision) {
      return decision;
    }

    return authoritativeRematch.acceptedUserIds.includes(authenticatedUserId) ? 'accepted' : 'pending';
  }, [authoritativeRematch, authenticatedUserId]);
  const opponentRematchDecision = useMemo<RematchDecision>(() => {
    if (!authoritativeRematch || !opponentUserId) {
      return 'pending';
    }

    const decisionsByUserId = authoritativeRematch.decisionsByUserId ?? {};
    const decision = decisionsByUserId[opponentUserId];
    if (decision) {
      return decision;
    }

    return authoritativeRematch.acceptedUserIds.includes(opponentUserId) ? 'accepted' : 'pending';
  }, [authoritativeRematch, opponentUserId]);
  const myRematchDecisionLabel = getRematchDecisionLabel(myRematchDecision);
  const opponentRematchDecisionLabel = getRematchDecisionLabel(opponentRematchDecision);
  const hasReconnectGraceActive = !isOffline && authoritativeReconnectingPlayerColor !== null;
  const hasPrivateReconnectFallback =
    isPrivateMatch &&
    !hasReconnectGraceActive &&
    gameState.winner === null &&
    gameState.phase !== 'ended' &&
    gameState.history.length > 0 &&
    joinedPlayerCount < 2;
  const isOpponentReconnecting =
    (hasReconnectGraceActive &&
      hasAssignedColor &&
      authoritativeReconnectingPlayerColor !== resolvedPlayerColor) ||
    hasPrivateReconnectFallback;
  const shouldShowEmojiControls = !isSpectatorMode && isOnlineHumanMatch && hasOpponentJoined;
  const requiresOpponentPresence = isPrivateMatch || (isTournamentMatch && !hasTournamentBotOpponent);
  const isOpponentReadyToPlay = !hasReconnectGraceActive && (!requiresOpponentPresence || hasOpponentJoined);
  const isOnlineInteractionReady = isOffline || socketState === 'connected';
  const canRoll =
    !isSpectatorMode && isMyTurn && gameState.phase === 'rolling' && isOpponentReadyToPlay && isOnlineInteractionReady;
  const isMatchFinished = gameState.winner !== null || gameState.phase === 'ended' || authoritativeMatchEnd !== null;
  const shouldFreezeForfeitMotion = !isOffline && isOnlineForfeit && isMatchFinished;
  const onlineMatchStatusPillText = useMemo(() => {
    if (isOffline) {
      return null;
    }

    if (hasReconnectGraceActive || hasPrivateReconnectFallback) {
      const reconnectStatus = isOpponentReconnecting ? 'Opponent Reconnecting' : 'Player Reconnecting';
      if (isPrivateMatch) {
        return reconnectStatus;
      }
      if (isTournamentMatch) {
        return `${tournamentDisplayName} - ${reconnectStatus}`;
      }
      return `Online Match - ${reconnectStatus}`;
    }

    if (isSpectatorMode) {
      return 'Spectator Mode - Watching Live';
    }

    if (isPrivateMatch) {
      return privateMatchCode ? `Private Match - ${privateMatchCode}` : 'Private Match';
    }

    const opponentStatus = tournamentBotOpponentTitle
      ? `${tournamentBotOpponentTitle} Ready`
      : hasOpponentJoined
        ? 'Opponent Joined'
        : 'Waiting for Opponent';

    if (isTournamentMatch) {
      return `${tournamentDisplayName} - ${opponentStatus}`;
    }

    return `Online Match - ${opponentStatus}`;
  }, [
    hasOpponentJoined,
    hasPrivateReconnectFallback,
    hasReconnectGraceActive,
    isOpponentReconnecting,
    isOffline,
    isPrivateMatch,
    isSpectatorMode,
    isTournamentMatch,
    privateMatchCode,
    tournamentBotOpponentTitle,
    tournamentDisplayName,
  ]);

  const handleCopyPrivateCode = React.useCallback(async () => {
    if (!privateMatchCode) {
      return;
    }

    try {
      if (Platform.OS === 'web') {
        const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
        if (clipboard?.writeText) {
          await clipboard.writeText(privateMatchCode);
          return;
        }
      }

      await Share.share({
        message: `Royal Game of Ur private game code: ${privateMatchCode}`,
      });
    } catch {
      // Copy/share is best-effort.
    }
  }, [privateMatchCode]);

  const [postMatchPresentationStage, setPostMatchPresentationStage] =
    React.useState<PostMatchPresentationStage>('hidden');
  const [xpRewardPresentation, setXpRewardPresentation] = React.useState<ResolvedXpRewardPresentation | null>(null);
  const [didPlayXpRewardReveal, setDidPlayXpRewardReveal] = React.useState(false);
  const [preMatchTotalXp, setPreMatchTotalXp] = React.useState<number | null>(null);
  const [tournamentRewardSummary, setTournamentRewardSummary] =
    React.useState<TournamentMatchRewardSummaryPayload | null>(null);
  const [tournamentRewardFallbackActive, setTournamentRewardFallbackActive] = React.useState(false);
  const [tournamentTerminalOutcomeOverride, setTournamentTerminalOutcomeOverride] = React.useState<
    'champion' | 'runner_up' | 'eliminated' | null
  >(null);
  const [tournamentAdvanceResolutionState, setTournamentAdvanceResolutionState] = React.useState<
    'idle' | 'checking' | 'waiting' | 'terminal'
  >('idle');
  const [hasEnteredTournamentWaitingRoom, setHasEnteredTournamentWaitingRoom] = React.useState(false);
  const [postResultCountdownMs, setPostResultCountdownMs] = React.useState<number | null>(null);
  const [isValidatingTournamentExit, setIsValidatingTournamentExit] = React.useState(false);
  const [tournamentExitValidationFailed, setTournamentExitValidationFailed] = React.useState(false);
  const [showAudioSettings, setShowAudioSettings] = React.useState(false);
  const [showFeedbackComposer, setShowFeedbackComposer] = React.useState(false);
  const [showTopMenu, setShowTopMenu] = React.useState(false);
  const [showMatchStatusInfo, setShowMatchStatusInfo] = React.useState(false);
  const [showEmojiReactionMenu, setShowEmojiReactionMenu] = React.useState(false);
  const [emojiReactionsRemaining, setEmojiReactionsRemaining] = React.useState(MAX_EMOJI_REACTIONS_PER_MATCH);
  const [emojiReactionTriggerWidth, setEmojiReactionTriggerWidth] = React.useState<number | null>(null);
  const [showRulesIntroModal, setShowRulesIntroModal] = React.useState(Boolean(rulesIntro));
  const [matchChallengeSummary, setMatchChallengeSummary] = React.useState<MatchChallengeRewardSummary | null>(null);
  const [matchRewardsErrorMessage, setMatchRewardsErrorMessage] = React.useState<string | null>(null);
  const [isRefreshingMatchRewards, setIsRefreshingMatchRewards] = React.useState(false);
  const [floatingReactions, setFloatingReactions] = React.useState<QueuedFloatingReaction[]>([]);
  const [rollingVisual, setRollingVisual] = React.useState(false);
  const [rollButtonLatchPhase, setRollButtonLatchPhase] = React.useState<RollButtonLatchPhase>('idle');
  const [hasActiveBoardMoveAnimation, setHasActiveBoardMoveAnimation] = React.useState(false);
  const [heldRollDisplay, setHeldRollDisplay] = React.useState<HeldRollDisplay | null>(null);
  const [matchMessage, setMatchMessage] = React.useState<MatchMessage | null>(null);
  const [musicEnabled, setMusicEnabled] = React.useState(true);
  const [musicVolume, setMusicVolume] = React.useState(1);
  const [sfxEnabled, setSfxEnabled] = React.useState(true);
  const [sfxVolume, setSfxVolume] = React.useState(1);
  const [announcementCuesEnabled, setAnnouncementCuesEnabled] = React.useState(
    DEFAULT_MATCH_PREFERENCES.announcementCuesEnabled,
  );
  const [botTimerEnabled, setBotTimerEnabled] = React.useState(DEFAULT_MATCH_PREFERENCES.timerEnabled);
  const [turnTimerSeconds, setTurnTimerSeconds] = React.useState<TurnTimerSeconds>(
    DEFAULT_MATCH_PREFERENCES.timerDurationSeconds,
  );
  const [diceAnimationEnabled, setDiceAnimationEnabled] = React.useState(DEFAULT_MATCH_PREFERENCES.diceAnimationEnabled);
  const [diceAnimationSpeed, setDiceAnimationSpeed] = React.useState<DiceAnimationSpeed>(
    DEFAULT_MATCH_PREFERENCES.diceAnimationSpeed,
  );
  const [bugAnimationEnabled, setBugAnimationEnabled] = React.useState(DEFAULT_MATCH_PREFERENCES.bugAnimationEnabled);
  const [autoRollEnabled, setAutoRollEnabled] = React.useState(DEFAULT_MATCH_PREFERENCES.autoRollEnabled);
  const [moveHintEnabled, setMoveHintEnabled] = React.useState(DEFAULT_MATCH_PREFERENCES.moveHintEnabled);
  const [boardSlotSize, setBoardSlotSize] = React.useState({ width: 0, height: 0 });
  const [boardTargetFrame, setBoardTargetFrame] = React.useState<BoardTargetFrame | null>(null);
  const [boardDropTargetFrame, setBoardDropTargetFrame] = React.useState<BoardTargetFrame | null>(null);
  const [hasBoardArtLayout, setHasBoardArtLayout] = React.useState(false);
  const [lightReserveSlots, setLightReserveSlots] = React.useState<ReserveSlotMeasurement[]>([]);
  const [darkReserveSlots, setDarkReserveSlots] = React.useState<ReserveSlotMeasurement[]>([]);
  const [frozenReserveCascadeTargets, setFrozenReserveCascadeTargets] = React.useState<ReserveCascadePieceTarget[]>([]);
  const [lightTrayFrame, setLightTrayFrame] = React.useState<PieceRailFrameMeasurement | null>(null);
  const [darkTrayFrame, setDarkTrayFrame] = React.useState<PieceRailFrameMeasurement | null>(null);
  const [showBoardDropIntro, setShowBoardDropIntro] = React.useState(false);
  const [hasPlayedBoardDropIntro, setHasPlayedBoardDropIntro] = React.useState(false);
  const [showReserveCascadeIntro, setShowReserveCascadeIntro] = React.useState(false);
  const [hasPlayedReserveCascadeIntro, setHasPlayedReserveCascadeIntro] = React.useState(false);
  const [mobileContentVerticalShift, setMobileContentVerticalShift] = React.useState(0);
  const [mobileBoardTrayAlignmentCorrection, setMobileBoardTrayAlignmentCorrection] = React.useState(0);
  const [hasResolvedMobileContentShift, setHasResolvedMobileContentShift] = React.useState(false);
  const hasMeasuredReserveTargets = lightReserveSlots.length > 0 || darkReserveSlots.length > 0;
  const shouldSkipReserveCascadeIntro = hasPlayedBoardDropIntro && !hasMeasuredReserveTargets;
  const introsComplete =
    SHOULD_BYPASS_CINEMATIC_INTROS ||
    (hasPlayedBoardDropIntro && (hasPlayedReserveCascadeIntro || shouldSkipReserveCascadeIntro));
  const [turnTimerCycleId, setTurnTimerCycleId] = React.useState(0);
  const [onlineTimerNowMs, setOnlineTimerNowMs] = React.useState(() => Date.now());
  const [activeMatchCue, setActiveMatchCue] = React.useState<MatchMomentIndicatorCue | null>(null);
  const [highlightedOpponentPiece, setHighlightedOpponentPiece] = React.useState<{
    pieceId: string;
    color: PlayerColor;
  } | null>(null);
  const [mobileScoreRowHeight, setMobileScoreRowHeight] = React.useState(0);
  const [tutorialCoachPhase, setTutorialCoachPhase] = React.useState<TutorialCoachPhase>('idle');
  const [tutorialCoachInterlude, setTutorialCoachInterlude] = React.useState<TutorialResultModalContent | null>(null);
  const [tutorialForcedNoMove, setTutorialForcedNoMove] = React.useState(false);
  const [royalRoadPageIndex, setRoyalRoadPageIndex] = React.useState(0);
  const [showRules, setShowRules] = React.useState(false);
  const [isTimerChoiceVisible, setIsTimerChoiceVisible] = React.useState(false);
  const [tutorialPinnedObjectiveBanner, setTutorialPinnedObjectiveBanner] = React.useState<string | null>(null);
  const [tutorialLessonIndex, setTutorialLessonIndex] = React.useState(0);
  const [tutorialScriptStepIndex, setTutorialScriptStepIndex] = React.useState(0);
  const [tutorialOpeningPageIndex, setTutorialOpeningPageIndex] = React.useState(0);
  const showWinModal = postMatchPresentationStage === 'result';
  const isPostMatchFlowActive = postMatchPresentationStage !== 'hidden';
  const showCinematicXpRewardModal =
    postMatchPresentationStage === 'xp_reward_play' && xpRewardPresentation !== null;
  const CinematicXpRewardModalComponent = showCinematicXpRewardModal
    ? (
        require('@/components/progression/CinematicXpRewardModal') as typeof import('@/components/progression/CinematicXpRewardModal')
      ).CinematicXpRewardModal
    : null;
  const isTournamentRewardSummaryPrimary = Boolean(tournamentRewardSummary) && !tournamentRewardFallbackActive;
  const tournamentOutcome = tournamentRewardSummary?.tournamentOutcome ?? null;
  const shouldTrackTournamentAdvanceFlow =
    showWinModal &&
    isTournamentMatch &&
    ((isTournamentRewardSummaryPrimary &&
      tournamentOutcome === 'advancing' &&
      tournamentRewardSummary?.shouldEnterWaitingRoom === true) ||
      (!isTournamentRewardSummaryPrimary && tournamentRewardFallbackActive));
  const isScriptedTutorialPhase =
    isPlaythroughTutorialMatch &&
    tutorialCoachPhase !== 'idle' &&
    tutorialCoachPhase !== 'freeplay';
  const boardMeasureRef = useRef<View | null>(null);
  const boardImageLayoutRef = useRef<BoardImageLayoutFrame | null>(null);
  const localRollAudioPendingRef = useRef(false);
  const rollButtonRequestRef = useRef<{
    serverRevision: number;
    currentTurn: PlayerColor;
    historyCount: number;
  } | null>(null);
  const rollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldRollResultTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingHeldRollDisplayRef = useRef<HeldRollDisplay | null>(null);
  const autoRollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const matchMessageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnTimeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tutorialProgressTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const forceMoveAfterRollRef = useRef(false);
  const activeMatchCueRef = useRef<MatchMomentIndicatorCue | null>(null);
  const queuedMatchCuesRef = useRef<MatchMomentIndicatorCue[]>([]);
  const xpRewardWaitStartedAtRef = useRef<number | null>(null);
  const lastSentPieceSelectionRef = useRef<string | null | undefined>(undefined);
  const pendingForfeitModalRevealKeyRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);
  const enteringTournamentWaitingRoomRef = useRef(false);
  const matchCueIdRef = useRef(0);
  const offlineMatchTelemetryRef = useRef(createOfflineMatchTelemetry());
  const submittedOfflineRewardMatchIdsRef = useRef(new Set<string>());
  const lastQueuedMatchCueRef = useRef<{
    kind: MatchMomentCueKind;
    matchId: string | null;
    timestamp: number;
  } | null>(null);
  const suppressMatchCuesUntilInteractionRef = useRef(false);
  const hasShownOpeningCueRef = useRef<string | null>(null);
  const floatingReactionIdRef = useRef(0);
  const initializedRouteMatchIdRef = useRef<string | null>(null);
  const previousStateRef = useRef<{ matchId: string | null; state: GameState; historyCount: number }>({
    matchId: matchId ?? null,
    state: gameState,
    historyCount: effectiveHistoryCount,
  });
  const previousRenderedMatchIdRef = useRef<string | null>(matchId ?? null);
  const processedRematchMatchIdRef = useRef<string | null>(null);
  const processedRematchExpiryExitKeyRef = useRef<string | null>(null);
  const tutorialHydratingStateRef = useRef(false);
  const previousTurnTimerStateRef = useRef<{
    matchId: string | null;
    currentTurn: PlayerColor;
    phase: typeof gameState.phase;
  } | null>(null);
  const previousJoinedPlayerCountRef = useRef(0);
  const activeRouteMatchIdRef = useRef<string | null>(matchId ?? null);
  activeRouteMatchIdRef.current = matchId ?? null;
  const previousGameState = previousStateRef.current.state;
  const isBotRollVisualPending =
    diceAnimationEnabled &&
    isOfflineBotMatch &&
    previousStateRef.current.matchId === (matchId ?? null) &&
    previousGameState.currentTurn === 'dark' &&
    previousGameState.rollValue === null &&
    gameState.currentTurn === 'dark' &&
    gameState.rollValue !== null;
  const isRollingVisualActive = rollingVisual || isBotRollVisualPending;
  const equippedEmojiReactionOptions = useMemo(() => {
    const equippedEmotes = equippedEmoteCosmetics
      .filter((cosmetic): cosmetic is CosmeticDefinition => Boolean(cosmetic))
      .slice(0, EQUIPPABLE_EMOJI_REACTION_OPTIONS.length);

    return equippedEmotes.map((cosmetic, index) => ({
      key: EQUIPPABLE_EMOJI_REACTION_OPTIONS[index].key,
      emoji: EQUIPPABLE_EMOJI_REACTION_OPTIONS[index].emoji,
      label: cosmetic.name,
    }));
  }, [equippedEmoteCosmetics]);
  const emojiReactionOptions = useMemo(
    () => [...DEFAULT_EMOJI_REACTION_OPTIONS, ...equippedEmojiReactionOptions],
    [equippedEmojiReactionOptions],
  );

  const appendFloatingReaction = React.useCallback(
    (payload: EmojiReactionBroadcastPayload) => {
      const emoji = EMOJI_BY_KEY[payload.emoji];
      const spawnOffsetX = (Math.random() - 0.5) * 56;
      const driftX = (Math.random() - 0.5) * 48;
      const baseLeft = payload.senderColor === 'light' ? viewportWidth * 0.28 : viewportWidth * 0.68;
      const useCompactBottomLane = viewportWidth < 760;
      const left = Math.max(18, Math.min(viewportWidth - 66, baseLeft + spawnOffsetX));
      const bottom = Math.max(92, Math.round(viewportHeight * (useCompactBottomLane ? 0.17 : 0.14)));

      floatingReactionIdRef.current += 1;
      setFloatingReactions((current) => [
        ...current,
        {
          id: `${payload.createdAtMs}:${floatingReactionIdRef.current}`,
          emoji,
          senderColor: payload.senderColor,
          left,
          bottom,
          driftX,
        },
      ]);
    },
    [viewportHeight, viewportWidth],
  );

  const removeFloatingReaction = React.useCallback((id: string) => {
    setFloatingReactions((current) => current.filter((reaction) => reaction.id !== id));
  }, []);

  const handleRollButtonMeasuredWidth = React.useCallback((nextWidth: number) => {
    setEmojiReactionTriggerWidth((current) => (current === nextWidth ? current : nextWidth));
  }, []);
  const handleBoardAnimatedMoveStateChange = React.useCallback((active: boolean) => {
    setHasActiveBoardMoveAnimation((current) => (current === active ? current : active));
  }, []);

  const handleToggleEmojiReactionMenu = React.useCallback(() => {
    if (emojiReactionsRemaining <= 0 || !shouldShowEmojiControls || !isOnlineInteractionReady) {
      return;
    }

    setShowEmojiReactionMenu((current) => !current);
  }, [emojiReactionsRemaining, isOnlineInteractionReady, shouldShowEmojiControls]);

  const sendEmojiReaction = React.useCallback(
    async (emoji: EmojiReactionKey) => {
      setShowEmojiReactionMenu(false);

      if (!matchId || !shouldShowEmojiControls || emojiReactionsRemaining <= 0) {
        return;
      }

      const socket = socketRef.current;
      if (!socket) {
        return;
      }

      const payload: EmojiReactionRequestPayload = {
        type: 'emoji_reaction',
        emoji,
      };

      console.info('[Nakama][send]', {
        eventType: payload.type,
        matchId,
        revision: serverRevision,
        payload,
      });

      try {
        await socket.sendMatchState(matchId, MatchOpCode.EMOJI_REACTION, encodePayload(payload));
      } catch (error) {
        suppressReconnectRef.current = isUnauthorizedNakamaError(error);
        console.error('[Nakama][send_failed]', {
          error,
          eventType: payload.type,
          matchId,
          revision: serverRevision,
        });
        socket.ondisconnect({} as Event);
      }
    },
    [emojiReactionsRemaining, matchId, serverRevision, shouldShowEmojiControls],
  );

  const settleHighlightedOpponentPiece = React.useCallback((pieceId: string, color: PlayerColor) => {
    setHighlightedOpponentPiece((current) =>
      current && current.pieceId === pieceId && current.color === color ? null : current,
    );
  }, []);

  const sendPieceSelection = React.useCallback(
    async (pieceId: string | null) => {
      if (!matchId || !isOnlineHumanMatch || !isOnlineInteractionReady) {
        return;
      }

      if (lastSentPieceSelectionRef.current === pieceId) {
        return;
      }

      const socket = socketRef.current;
      if (!socket) {
        return;
      }

      const payload: PieceSelectionRequestPayload = {
        type: 'piece_selection',
        pieceId,
      };

      try {
        await socket.sendMatchState(matchId, MatchOpCode.PIECE_SELECTION, encodePayload(payload));
        lastSentPieceSelectionRef.current = pieceId;
      } catch (error) {
        suppressReconnectRef.current = isUnauthorizedNakamaError(error);
        console.error('[Nakama][send_failed]', {
          error,
          eventType: payload.type,
          matchId,
          revision: serverRevision,
        });
        socket.ondisconnect({} as Event);
      }
    },
    [isOnlineHumanMatch, isOnlineInteractionReady, matchId, serverRevision],
  );

  const handleSelectedPieceChange = React.useCallback(
    (pieceId: string | null) => {
      if (isOnlineHumanMatch && (pieceId !== null || lastSentPieceSelectionRef.current !== undefined)) {
        void sendPieceSelection(pieceId);
      }
    },
    [isOnlineHumanMatch, sendPieceSelection],
  );

  const sendRematchResponse = React.useCallback(
    async (accepted: boolean) => {
      if (!matchId || !isEligibleForRematch || !isOnlineInteractionReady) {
        return;
      }

      const socket = socketRef.current;
      if (!socket) {
        return;
      }

      const payload: RematchResponsePayload = {
        type: 'rematch_response',
        accepted,
      };

      try {
        await socket.sendMatchState(matchId, MatchOpCode.REMATCH_RESPONSE, encodePayload(payload));
      } catch (error) {
        suppressReconnectRef.current = isUnauthorizedNakamaError(error);
        console.error('[Nakama][send_failed]', {
          error,
          eventType: payload.type,
          matchId,
        });
        socket.ondisconnect({} as Event);
      }
    },
    [isEligibleForRematch, isOnlineInteractionReady, matchId],
  );

  const handleBotSelectedPiece = React.useCallback((pieceId: string | null) => {
    setHighlightedOpponentPiece((current) => {
      if (!pieceId) {
        return current === null ? current : null;
      }

      if (current?.pieceId === pieceId && current.color === 'dark') {
        return current;
      }

      return { pieceId, color: 'dark' };
    });
  }, []);

  const tutorialLesson =
    tutorialLessonIndex < PLAYTHROUGH_TUTORIAL_LESSONS.length
      ? PLAYTHROUGH_TUTORIAL_LESSONS[tutorialLessonIndex]
      : null;
  const tutorialPendingStep =
    tutorialScriptStepIndex < PLAYTHROUGH_TUTORIAL_SCRIPT.length
      ? PLAYTHROUGH_TUTORIAL_SCRIPT[tutorialScriptStepIndex]
      : null;
  const tutorialPendingActionStep =
    tutorialPendingStep?.kind === 'ROLL' || tutorialPendingStep?.kind === 'MOVE'
      ? tutorialPendingStep
      : null;
  const tutorialCoachVisible =
    tutorialCoachPhase === 'opening' ||
    (tutorialCoachPhase === 'interlude' && tutorialCoachInterlude !== null) ||
    tutorialCoachPhase === 'lesson_result' ||
    tutorialCoachPhase === 'completion';
  const tutorialOpeningPage =
    PLAYTHROUGH_TUTORIAL_OPENING_PAGES[tutorialOpeningPageIndex] ?? PLAYTHROUGH_TUTORIAL_OPENING_PAGES[0];
  const royalRoadPage =
    tutorialCoachPhase === 'lesson_result' && tutorialLesson?.id === ROYAL_ROAD_LESSON_ID
      ? ROYAL_ROAD_PAGES[royalRoadPageIndex]
      : null;
  const tutorialCoachEyebrow =
    tutorialCoachPhase === 'opening'
      ? tutorialOpeningPage.eyebrow
      : tutorialCoachPhase === 'interlude'
        ? tutorialCoachInterlude?.eyebrow
      : royalRoadPage
        ? `${royalRoadPageIndex + 1} of ${ROYAL_ROAD_PAGES.length}`
      : undefined;
  const tutorialCoachTitle =
    tutorialCoachPhase === 'opening'
      ? tutorialOpeningPage.title
      : tutorialCoachPhase === 'interlude'
        ? tutorialCoachInterlude?.title ?? ''
      : tutorialCoachPhase === 'lesson_result' && tutorialLesson
        ? royalRoadPage?.title ?? tutorialLesson.title
        : tutorialCoachPhase === 'completion'
          ? PLAYTHROUGH_TUTORIAL_COMPLETION_MODAL.title
        : '';
  const tutorialCoachBody =
    tutorialCoachPhase === 'opening'
      ? tutorialOpeningPage.body
      : tutorialCoachPhase === 'interlude'
        ? tutorialCoachInterlude?.body ?? ''
      : tutorialCoachPhase === 'lesson_result' && tutorialLesson
        ? royalRoadPage?.body ?? tutorialLesson.implication
        : tutorialCoachPhase === 'completion'
          ? PLAYTHROUGH_TUTORIAL_COMPLETION_MODAL.body
        : '';
  const tutorialCoachActionLabel =
    tutorialCoachPhase === 'opening'
      ? tutorialOpeningPage.actionLabel
      : tutorialCoachPhase === 'interlude'
        ? tutorialCoachInterlude?.actionLabel ?? 'Continue'
      : tutorialCoachPhase === 'completion'
        ? PLAYTHROUGH_TUTORIAL_COMPLETION_MODAL.actionLabel
      : 'Continue';
  const tutorialObjectiveBanner =
    tutorialCoachPhase === 'lesson_play'
      ? getPlaythroughTutorialInstruction({
        stepId: tutorialPendingStep?.id ?? null,
        turn: gameState.currentTurn,
        phase: gameState.phase,
        rollValue: gameState.rollValue,
        hasMoves: tutorialForcedNoMove ? false : validMoves.length > 0,
      })
      : null;
  const displayedTutorialObjectiveBanner = tutorialObjectiveBanner ?? tutorialPinnedObjectiveBanner;
  useEffect(() => {
    setEmojiReactionsRemaining(MAX_EMOJI_REACTIONS_PER_MATCH);
    setShowEmojiReactionMenu(false);
    setFloatingReactions([]);
  }, [matchId]);

  useEffect(() => {
    if (!shouldShowEmojiControls) {
      setShowEmojiReactionMenu(false);
    }
  }, [shouldShowEmojiControls]);

  useEffect(() => {
    if (tutorialObjectiveBanner) {
      setTutorialPinnedObjectiveBanner((current) =>
        current === tutorialObjectiveBanner ? current : tutorialObjectiveBanner,
      );
      return;
    }

    if (!isPlaythroughTutorialMatch || tutorialCoachPhase === 'idle' || tutorialCoachPhase === 'freeplay') {
      setTutorialPinnedObjectiveBanner(null);
    }
  }, [isPlaythroughTutorialMatch, tutorialCoachPhase, tutorialObjectiveBanner]);
  const tournamentAdvanceFlow = useTournamentAdvanceFlow({
    enabled: shouldTrackTournamentAdvanceFlow,
    runId: tournamentRunIdParam ?? null,
    tournamentId: tournamentIdParam ?? null,
    tournamentName: tournamentDisplayName,
    gameMode: effectiveMatchConfig.modeId,
    didPlayerWin,
    playerUserId: tournamentPlayerUserId,
    finishedMatchId: matchId ?? null,
    initialRound: initialTournamentRound,
  });
  const shouldResolveTournamentAdvanceBeforeModal =
    showWinModal &&
    isTournamentMatch &&
    isTournamentRewardSummaryPrimary &&
    tournamentOutcome === 'advancing' &&
    tournamentRewardSummary?.shouldEnterWaitingRoom === true &&
    !hasEnteredTournamentWaitingRoom;
  const shouldPromptTournamentWaitingRoomAfterForfeit =
    shouldResolveTournamentAdvanceBeforeModal &&
    isOnlineForfeit &&
    tournamentAdvanceResolutionState === 'waiting';
  const isCheckingTournamentAdvanceResolution =
    shouldResolveTournamentAdvanceBeforeModal &&
    (tournamentAdvanceResolutionState === 'idle' || tournamentAdvanceResolutionState === 'checking');
  const hasTournamentAdvanceResolvedTerminal =
    tournamentAdvanceResolutionState === 'terminal' ||
    (shouldTrackTournamentAdvanceFlow &&
      (tournamentAdvanceFlow.phase === 'eliminated' || tournamentAdvanceFlow.phase === 'finalized'));
  const showTournamentAdvanceResolutionModal =
    shouldResolveTournamentAdvanceBeforeModal && isCheckingTournamentAdvanceResolution;
  const showTournamentWaitingRoom =
    showWinModal &&
    isTournamentMatch &&
    ((isTournamentRewardSummaryPrimary &&
      tournamentOutcome === 'advancing' &&
      tournamentRewardSummary?.shouldEnterWaitingRoom === true &&
      hasEnteredTournamentWaitingRoom &&
      !hasTournamentAdvanceResolvedTerminal) ||
      (!isTournamentRewardSummaryPrimary &&
        tournamentRewardFallbackActive &&
        didPlayerWin &&
        hasEnteredTournamentWaitingRoom &&
        !['eliminated', 'finalized'].includes(tournamentAdvanceFlow.phase)));
  const showTournamentFallbackPendingModal =
    showWinModal &&
    isTournamentMatch &&
    !isTournamentRewardSummaryPrimary &&
    tournamentRewardFallbackActive &&
    !didPlayerWin &&
    !hasTournamentAdvanceResolvedTerminal &&
    !['eliminated', 'finalized'].includes(tournamentAdvanceFlow.phase);
  const isTournamentResultModal =
    showWinModal &&
    isTournamentMatch &&
    ((isTournamentRewardSummaryPrimary &&
      (tournamentOutcome !== 'advancing' || hasTournamentAdvanceResolvedTerminal)) ||
      (!isTournamentRewardSummaryPrimary &&
        tournamentRewardFallbackActive &&
        (tournamentAdvanceFlow.phase === 'eliminated' || tournamentAdvanceFlow.phase === 'finalized')));
  const shouldAutoExitTournamentResultModal = isTournamentResultModal;
  const shouldAutoExitOnlineForfeitModal =
    showWinModal &&
    isOnlineForfeit &&
    !isTournamentMatch &&
    !isEligibleForRematch;
  const postResultAutoAction = useMemo<'enter_waiting_room' | 'return_home' | null>(() => {
    if (shouldPromptTournamentWaitingRoomAfterForfeit) {
      return 'enter_waiting_room';
    }

    if (shouldAutoExitTournamentResultModal || shouldAutoExitOnlineForfeitModal) {
      return 'return_home';
    }

    return null;
  }, [
    shouldAutoExitOnlineForfeitModal,
    shouldAutoExitTournamentResultModal,
    shouldPromptTournamentWaitingRoomAfterForfeit,
  ]);
  const shouldRenderResultModal =
    showWinModal &&
    (!isTournamentMatch ||
      showTournamentAdvanceResolutionModal ||
      shouldPromptTournamentWaitingRoomAfterForfeit ||
      showTournamentFallbackPendingModal ||
      isTournamentResultModal);
  const tournamentResultModalTitle = useMemo(() => {
    if (
      !isTournamentMatch ||
      (!showTournamentAdvanceResolutionModal &&
        !shouldPromptTournamentWaitingRoomAfterForfeit &&
        !showTournamentFallbackPendingModal &&
        !isTournamentResultModal)
    ) {
      return winModalTitle;
    }

    if (showTournamentAdvanceResolutionModal) {
      return 'Victory';
    }

    if (shouldPromptTournamentWaitingRoomAfterForfeit) {
      return winModalTitle;
    }

    if (showTournamentFallbackPendingModal) {
      return winModalTitle;
    }

    if (tournamentTerminalOutcomeOverride === 'eliminated') {
      return 'Tournament Eliminated';
    }

    if (tournamentTerminalOutcomeOverride === 'champion') {
      return 'Tournament Won';
    }

    if (tournamentTerminalOutcomeOverride === 'runner_up') {
      return 'Tournament Complete';
    }

    if (isTournamentRewardSummaryPrimary) {
      if (tournamentOutcome === 'eliminated') {
        return 'Tournament Eliminated';
      }

      if (tournamentOutcome === 'champion') {
        return 'Tournament Won';
      }

      if (tournamentAdvanceFlow.phase === 'eliminated') {
        return 'Tournament Eliminated';
      }

      if (tournamentAdvanceFlow.isChampion) {
        return 'Tournament Won';
      }

      return 'Tournament Complete';
    }

    if (tournamentAdvanceFlow.phase === 'eliminated') {
      return 'Tournament Eliminated';
    }

    if (tournamentAdvanceFlow.isChampion) {
      return 'Tournament Won';
    }

    return 'Tournament Complete';
  }, [
    isTournamentMatch,
    isTournamentResultModal,
    isTournamentRewardSummaryPrimary,
    shouldPromptTournamentWaitingRoomAfterForfeit,
    showTournamentFallbackPendingModal,
    showTournamentAdvanceResolutionModal,
    tournamentAdvanceFlow.isChampion,
    tournamentAdvanceFlow.phase,
    tournamentTerminalOutcomeOverride,
    tournamentOutcome,
    winModalTitle,
  ]);
  const tournamentResultModalMessage = useMemo(() => {
    let baseMessage = winModalMessage;

    if (
      !isTournamentMatch ||
      (!showTournamentAdvanceResolutionModal &&
        !shouldPromptTournamentWaitingRoomAfterForfeit &&
        !showTournamentFallbackPendingModal &&
        !isTournamentResultModal)
    ) {
      return baseMessage;
    }

    if (showTournamentAdvanceResolutionModal) {
      baseMessage = 'Finalizing your tournament result before deciding whether another round is needed.';
    } else if (shouldPromptTournamentWaitingRoomAfterForfeit) {
      baseMessage = `${winModalMessage} Head to the waiting room when you are ready for the next round.`;
    } else if (showTournamentFallbackPendingModal) {
      baseMessage = tournamentAdvanceFlow.subtleStatusText
        ? `${tournamentAdvanceFlow.statusText} ${tournamentAdvanceFlow.subtleStatusText}`
        : tournamentAdvanceFlow.statusText;
    } else if (tournamentTerminalOutcomeOverride === 'eliminated') {
      baseMessage = tournamentEliminationMessage;
    } else if (tournamentTerminalOutcomeOverride === 'champion') {
      baseMessage = 'You won the tournament and finished as champion.';
    } else if (tournamentTerminalOutcomeOverride === 'runner_up') {
      baseMessage = 'The final is complete. You finished the tournament as runner-up.';
    } else if (isTournamentRewardSummaryPrimary) {
      if (tournamentOutcome === 'eliminated') {
        baseMessage = tournamentEliminationMessage;
      } else if (tournamentOutcome === 'champion') {
        baseMessage = 'You won the tournament and finished as champion.';
      } else if (tournamentOutcome === 'runner_up') {
        baseMessage = 'The final is complete. You finished the tournament as runner-up.';
      } else if (tournamentAdvanceFlow.phase === 'eliminated') {
        baseMessage = tournamentEliminationMessage;
      } else if (tournamentAdvanceFlow.isChampion) {
        baseMessage = 'You won the tournament and finished as champion.';
      } else if (tournamentAdvanceFlow.finalPlacement === 2) {
        baseMessage = 'The final is complete. You finished the tournament as runner-up.';
      } else if (tournamentAdvanceFlow.phase === 'finalized') {
        baseMessage = 'The tournament bracket is complete and your final result is locked in.';
      }
    } else if (tournamentAdvanceFlow.phase === 'eliminated') {
      baseMessage = tournamentEliminationMessage;
    } else if (tournamentAdvanceFlow.isChampion) {
      baseMessage = 'You won the tournament and finished as champion.';
    } else if (tournamentAdvanceFlow.finalPlacement === 2) {
      baseMessage = 'The final is complete. You finished the tournament as runner-up.';
    } else {
      baseMessage = 'The tournament bracket is complete and your final result is locked in.';
    }

    if (isTournamentResultModal && isValidatingTournamentExit) {
      return 'Finalizing tournament result before returning home.';
    }

    if (isTournamentResultModal && tournamentExitValidationFailed) {
      return `${baseMessage} We could not confirm the final standings in time, so you can leave anyway.`;
    }

    return baseMessage;
  }, [
    isTournamentMatch,
    isTournamentResultModal,
    isValidatingTournamentExit,
    isTournamentRewardSummaryPrimary,
    shouldPromptTournamentWaitingRoomAfterForfeit,
    showTournamentFallbackPendingModal,
    showTournamentAdvanceResolutionModal,
    tournamentEliminationMessage,
    tournamentExitValidationFailed,
    tournamentAdvanceFlow.finalPlacement,
    tournamentAdvanceFlow.isChampion,
    tournamentAdvanceFlow.phase,
    tournamentAdvanceFlow.statusText,
    tournamentAdvanceFlow.subtleStatusText,
    tournamentTerminalOutcomeOverride,
    tournamentOutcome,
    winModalMessage,
  ]);
  const resultCountdownLabel = useMemo(() => {
    if (!postResultAutoAction || postResultCountdownMs === null) {
      return null;
    }

    const remainingSeconds = Math.max(0, Math.ceil(postResultCountdownMs / 1000));
    return postResultAutoAction === 'enter_waiting_room'
      ? `Entering the waiting room automatically in ${remainingSeconds}s.`
      : `Returning to the home page automatically in ${remainingSeconds}s.`;
  }, [postResultAutoAction, postResultCountdownMs]);
  const resultModalActionLabel = useMemo(() => {
    if (showTournamentAdvanceResolutionModal) {
      return undefined;
    }

    if (showTournamentFallbackPendingModal) {
      return undefined;
    }

    if (shouldPromptTournamentWaitingRoomAfterForfeit) {
      return 'Go to Waiting Room';
    }

    if (isTournamentResultModal) {
      return tournamentExitValidationFailed ? 'Leave Anyway' : 'Return to Home Page';
    }

    return 'Return to Menu';
  }, [
    isTournamentResultModal,
    shouldPromptTournamentWaitingRoomAfterForfeit,
    showTournamentFallbackPendingModal,
    showTournamentAdvanceResolutionModal,
    tournamentExitValidationFailed,
  ]);
  const canUseTopExit = !isTournamentMatch || isTournamentResultModal;
  const shouldAttemptWinnerXpReveal = didPlayerWin && shouldShowAccountRewards;
  const preferredXpRewardPresentation = useMemo(
    () =>
      resolvePreferredXpRewardPresentation({
        matchId,
        tournamentRewardSummary,
        preMatchTotalXp,
        progression,
        lastProgressionAward,
      }),
    [lastProgressionAward, matchId, preMatchTotalXp, progression, tournamentRewardSummary],
  );
  const fallbackXpRewardPresentation = useMemo(
    () =>
      resolveFallbackXpRewardPresentation({
        matchId,
        lastProgressionAward,
      }),
    [lastProgressionAward, matchId],
  );
  const beginPostMatchPresentation = React.useCallback(() => {
    if (postMatchPresentationStage !== 'hidden') {
      return;
    }

    setDidPlayXpRewardReveal(false);
    setXpRewardPresentation(null);

    if (shouldAttemptWinnerXpReveal) {
      xpRewardWaitStartedAtRef.current = Date.now();
      setPostMatchPresentationStage('xp_reward_wait');
      return;
    }

    xpRewardWaitStartedAtRef.current = null;
    setPostMatchPresentationStage('result');
  }, [postMatchPresentationStage, shouldAttemptWinnerXpReveal]);
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const revealXpRewardPresentation = React.useCallback((presentation: ResolvedXpRewardPresentation) => {
    xpRewardWaitStartedAtRef.current = null;
    setXpRewardPresentation((current) => {
      if (
        current &&
        current.previousTotalXp === presentation.previousTotalXp &&
        current.newTotalXp === presentation.newTotalXp
      ) {
        return current;
      }

      return presentation;
    });
    setPostMatchPresentationStage('xp_reward_play');
  }, []);
  const skipXpRewardPresentation = React.useCallback(() => {
    xpRewardWaitStartedAtRef.current = null;
    setXpRewardPresentation(null);
    setPostMatchPresentationStage('result');
  }, []);
  const handleXpRewardPresentationComplete = React.useCallback(() => {
    xpRewardWaitStartedAtRef.current = null;
    setDidPlayXpRewardReveal(true);
    setPostMatchPresentationStage('result');
  }, []);

  const cueSystemReady = ancientCueFontLoaded || Boolean(ancientCueFontError);
  const cueFontFamily = ancientCueFontLoaded ? MATCH_CUE_FONT_FAMILY : undefined;
  const rollResultFontFamily = ancientCueFontLoaded ? MATCH_CUE_FONT_FAMILY : urTypography.title.fontFamily;
  const isRollButtonPressedIn = rollButtonLatchPhase !== 'idle';
  const diceAnimationDurationMs = useMemo(
    () => Math.max(400, Math.round(DEFAULT_DICE_ROLL_DURATION_MS / diceAnimationSpeed)),
    [diceAnimationSpeed],
  );
  const visualTurnTimerDurationMs = turnTimerSeconds * 1000;
  const onlineTurnTimerDurationMs = !isOffline && authoritativeTurnDeadlineMs !== null
    ? (authoritativeTurnDurationMs ?? 10_000)
    : undefined;
  const onlineReconnectTimerDurationMs = !isOffline && authoritativeReconnectingPlayerColor !== null
    ? (authoritativeReconnectGraceDurationMs ?? 15_000)
    : undefined;
  const onlineTurnTimerRemainingMs = useMemo(() => {
    if (isOffline || onlineTurnTimerDurationMs === undefined) {
      return undefined;
    }

    return resolveAuthoritativeRemainingMs({
      deadlineMs: authoritativeTurnDeadlineMs,
      remainingMs: authoritativeTurnRemainingMs,
      serverTimeMs: authoritativeServerTimeMs,
      snapshotReceivedAtMs: authoritativeSnapshotReceivedAtMs,
      nowMs: onlineTimerNowMs,
    });
  }, [
    authoritativeTurnDeadlineMs,
    authoritativeTurnRemainingMs,
    authoritativeServerTimeMs,
    authoritativeSnapshotReceivedAtMs,
    isOffline,
    onlineTurnTimerDurationMs,
    onlineTimerNowMs,
  ]);
  const onlineReconnectTimerRemainingMs = useMemo(() => {
    if (isOffline || onlineReconnectTimerDurationMs === undefined) {
      return undefined;
    }

    return resolveAuthoritativeRemainingMs({
      deadlineMs: authoritativeReconnectDeadlineMs,
      remainingMs: authoritativeReconnectRemainingMs,
      serverTimeMs: authoritativeServerTimeMs,
      snapshotReceivedAtMs: authoritativeSnapshotReceivedAtMs,
      nowMs: onlineTimerNowMs,
    });
  }, [
    authoritativeReconnectDeadlineMs,
    authoritativeReconnectRemainingMs,
    authoritativeServerTimeMs,
    authoritativeSnapshotReceivedAtMs,
    isOffline,
    onlineReconnectTimerDurationMs,
    onlineTimerNowMs,
  ]);
  const onlineRematchTimerRemainingMs = useMemo(() => {
    if (
      isOffline ||
      authoritativeRematch?.status !== 'pending' ||
      authoritativeRematch.deadlineMs === null
    ) {
      return null;
    }

    return (
      resolveAuthoritativeRemainingMs({
        deadlineMs: authoritativeRematch.deadlineMs,
        remainingMs:
          authoritativeServerTimeMs !== null
            ? Math.max(0, authoritativeRematch.deadlineMs - authoritativeServerTimeMs)
            : null,
        serverTimeMs: authoritativeServerTimeMs,
        snapshotReceivedAtMs: authoritativeSnapshotReceivedAtMs,
        nowMs: onlineTimerNowMs,
      }) ?? null
    );
  }, [
    authoritativeRematch,
    authoritativeServerTimeMs,
    authoritativeSnapshotReceivedAtMs,
    isOffline,
    onlineTimerNowMs,
  ]);
  const rematchCountdownLabel =
    onlineRematchTimerRemainingMs !== null
      ? `${Math.max(0, Math.ceil(onlineRematchTimerRemainingMs / 1000))}s remaining`
      : null;
  const hasActiveRematchCountdown =
    !isOffline &&
    authoritativeRematch?.status === 'pending' &&
    authoritativeRematch.deadlineMs !== null &&
    authoritativeSnapshotReceivedAtMs !== null;
  const resolvedOnlineTimerDurationMs = hasReconnectGraceActive
    ? onlineReconnectTimerDurationMs
    : onlineTurnTimerDurationMs;
  const resolvedOnlineTimerRemainingMs = hasReconnectGraceActive
    ? onlineReconnectTimerRemainingMs
    : onlineTurnTimerRemainingMs;
  const resolvedTurnTimerDurationMs = isOffline ? visualTurnTimerDurationMs : resolvedOnlineTimerDurationMs;
  const resolvedTurnTimerRemainingMs = isOffline ? undefined : resolvedOnlineTimerRemainingMs;
  const resolvedTurnTimerKey = isOffline
    ? turnTimerCycleId
    : hasReconnectGraceActive
      ? `reconnect:${authoritativeReconnectDeadlineMs ?? authoritativeReconnectRemainingMs ?? 'idle'}`
      : `${serverRevision}:${authoritativeTurnDeadlineMs ?? 'idle'}`;
  const reconnectGraceBannerText = useMemo(() => {
    if (!hasReconnectGraceActive) {
      return null;
    }

    return buildReconnectGraceBannerText({
      isOpponentReconnecting,
      remainingMs: onlineReconnectTimerRemainingMs,
    });
  }, [hasReconnectGraceActive, isOpponentReconnecting, onlineReconnectTimerRemainingMs]);
  const timerToggleTitle = isOffline ? 'Turn Timer' : 'Turn Timer Animation';
  const timerToggleHint = isOffline
    ? 'Show the hourglass and allow timeout auto-roll and auto-move in bot matches'
    : 'Show the hourglass and countdown on your screen. Online matches still use the server turn timer.';

  const clearRollTimer = React.useCallback(() => {
    if (rollTimerRef.current) {
      clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
    }
  }, []);

  const clearHeldRollResultTimer = React.useCallback(() => {
    if (heldRollResultTimerRef.current) {
      clearTimeout(heldRollResultTimerRef.current);
      heldRollResultTimerRef.current = null;
    }
  }, []);

  const clearHeldRollResult = React.useCallback(() => {
    clearHeldRollResultTimer();
    pendingHeldRollDisplayRef.current = null;
    setHeldRollDisplay(null);
  }, [clearHeldRollResultTimer]);

  const showHeldRollResult = React.useCallback((display: HeldRollDisplay) => {
    clearHeldRollResultTimer();
    pendingHeldRollDisplayRef.current = null;
    setHeldRollDisplay(display);
    heldRollResultTimerRef.current = setTimeout(() => {
      heldRollResultTimerRef.current = null;
      setHeldRollDisplay((current) =>
        current && current.value === display.value && current.label === display.label ? null : current,
      );
    }, ROLL_RESULT_HOLD_MS);
  }, [clearHeldRollResultTimer]);

  const clearTutorialProgressTimers = React.useCallback(() => {
    tutorialProgressTimersRef.current.forEach((timer) => clearTimeout(timer));
    tutorialProgressTimersRef.current = [];
  }, []);

  const clearScheduledTutorialProgress = React.useCallback((timer: ReturnType<typeof setTimeout>) => {
    clearTimeout(timer);
    tutorialProgressTimersRef.current = tutorialProgressTimersRef.current.filter((candidate) => candidate !== timer);
  }, []);

  const scheduleTutorialProgress = React.useCallback((delayMs: number, callback: () => void) => {
    const timer = setTimeout(() => {
      tutorialProgressTimersRef.current = tutorialProgressTimersRef.current.filter((candidate) => candidate !== timer);
      callback();
    }, delayMs);

    tutorialProgressTimersRef.current.push(timer);
    return timer;
  }, []);

  const scheduleRollVisualFallback = React.useCallback(() => {
    clearRollTimer();
    rollTimerRef.current = setTimeout(() => {
      rollTimerRef.current = null;
      setRollingVisual(false);
    }, diceAnimationDurationMs + 180);
  }, [clearRollTimer, diceAnimationDurationMs]);

  const handleRollResultShown = React.useCallback(() => {
    clearRollTimer();
    const pendingHeldRollDisplay = pendingHeldRollDisplayRef.current;
    if (pendingHeldRollDisplay !== null) {
      showHeldRollResult(pendingHeldRollDisplay);
    }
    setRollingVisual(false);
  }, [clearRollTimer, showHeldRollResult]);

  useEffect(() => {
    if (isRollingVisualActive) {
      return;
    }

    const pendingHeldRollDisplay = pendingHeldRollDisplayRef.current;
    if (pendingHeldRollDisplay !== null) {
      showHeldRollResult(pendingHeldRollDisplay);
    }
  }, [isRollingVisualActive, showHeldRollResult]);

  const applyTutorialSnapshot = React.useCallback(
    (nextState: GameState) => {
      tutorialHydratingStateRef.current = true;
      setGameStateFromServer(nextState);
    },
    [setGameStateFromServer],
  );

  const advanceTutorialScriptStep = React.useCallback(() => {
    setTutorialScriptStepIndex((current) => current + 1);
  }, []);

  const getScriptedTutorialMove = React.useCallback(
    (state: GameState) => {
      if (tutorialPendingStep?.kind !== 'MOVE') {
        return null;
      }

      return getValidMoves(state, state.rollValue ?? 0).find(
        (candidate) =>
          candidate.pieceId === tutorialPendingStep.pieceId &&
          candidate.fromIndex === tutorialPendingStep.fromIndex &&
          candidate.toIndex === tutorialPendingStep.toIndex,
      ) ?? null;
    },
    [tutorialPendingStep],
  );

  const triggerTutorialRoll = React.useCallback(
    (initiatedByLocalPlayer: boolean) => {
      if (tutorialCoachPhase !== 'lesson_play' || tutorialPendingStep?.kind !== 'ROLL') {
        return;
      }

      if (
        !introsComplete ||
        showRulesIntroModal ||
        gameState.phase !== 'rolling' ||
        gameState.currentTurn !== tutorialPendingStep.player ||
        isRollingVisualActive
      ) {
        return;
      }

      clearHeldRollResult();
      const resultModal = tutorialPendingStep.resultModal ?? null;
      const forceNoMoves = tutorialPendingStep.forceNoMoves === true;
      setTutorialForcedNoMove(false);

      if (initiatedByLocalPlayer) {
        if (!canRoll || rollButtonLatchPhase !== 'idle') {
          return;
        }

        rollButtonRequestRef.current = {
          serverRevision,
          currentTurn: gameState.currentTurn,
          historyCount: effectiveHistoryCount,
        };
        setRollButtonLatchPhase('awaitingOutcome');
        localRollAudioPendingRef.current = true;
      } else {
        rollButtonRequestRef.current = null;
        localRollAudioPendingRef.current = false;
      }

      if (diceAnimationEnabled) {
        setRollingVisual(true);
        scheduleRollVisualFallback();
      } else {
        clearRollTimer();
        setRollingVisual(false);
      }

      const rolledState: GameState = {
        ...gameState,
        phase: 'moving',
        rollValue: tutorialPendingStep.value,
      };
      const validMoves = getValidMoves(rolledState, tutorialPendingStep.value);
      const hasNoMoves = forceNoMoves || validMoves.length === 0;

      void gameAudio.play('roll');
      advanceTutorialScriptStep();
      setGameStateFromServer(rolledState);

      if (forceNoMoves) {
        setTutorialForcedNoMove(true);
      }

      if (!hasNoMoves) {
        return;
      }

      scheduleTutorialProgress(TUTORIAL_NO_MOVE_DELAY_MS, () => {
        const skippedState: GameState = {
          ...rolledState,
          currentTurn: rolledState.currentTurn === 'light' ? 'dark' : 'light',
          phase: 'rolling',
          rollValue: null,
          history: [...rolledState.history, `${tutorialPendingStep.player} rolled ${tutorialPendingStep.value} but had no moves.`],
        };

        setTutorialForcedNoMove(false);
        setGameStateFromServer(skippedState);

        if (!resultModal) {
          return;
        }

        setTutorialCoachInterlude(resultModal);

        if ((resultModal.delayMs ?? 0) > 0) {
          scheduleTutorialProgress(resultModal.delayMs ?? 0, () => {
            setTutorialCoachPhase('interlude');
          });
          return;
        }

        setTutorialCoachPhase('interlude');
      });
    },
    [
      canRoll,
      advanceTutorialScriptStep,
      clearRollTimer,
      clearHeldRollResult,
      diceAnimationEnabled,
      effectiveHistoryCount,
      gameState,
      introsComplete,
      rollButtonLatchPhase,
      isRollingVisualActive,
      scheduleRollVisualFallback,
      setTutorialCoachInterlude,
      serverRevision,
      setGameStateFromServer,
      scheduleTutorialProgress,
      showRulesIntroModal,
      tutorialCoachPhase,
      tutorialPendingStep,
      isRollingVisualActive,
    ],
  );

  const handleTutorialMove = React.useCallback(
    (move: MoveAction) => {
      if (tutorialCoachPhase !== 'lesson_play' || tutorialPendingStep?.kind !== 'MOVE') {
        return;
      }

      if (gameState.phase !== 'moving' || gameState.currentTurn !== tutorialPendingStep.player) {
        return;
      }

      const scriptedMove = getScriptedTutorialMove(gameState);
      if (!scriptedMove || !isMoveMatch(move, scriptedMove)) {
        return;
      }

      setGameStateFromServer(applyEngineMove(gameState, scriptedMove));
      advanceTutorialScriptStep();

      if (tutorialLesson && tutorialScriptStepIndex === tutorialLesson.moveStepIndex) {
        if (tutorialLessonIndex === PLAYTHROUGH_TUTORIAL_LESSONS.length - 1) {
          setTutorialCoachPhase('completion');
          return;
        }

        if (tutorialLesson.showResultModal === false) {
          setTutorialLessonIndex((current) => current + 1);
          return;
        }

        setTutorialCoachPhase('lesson_result');
      }
    },
    [
      advanceTutorialScriptStep,
      gameState,
      getScriptedTutorialMove,
      setGameStateFromServer,
      tutorialCoachPhase,
      tutorialLesson,
      tutorialLessonIndex,
      tutorialPendingStep,
      tutorialScriptStepIndex,
    ],
  );

  const handleContinueTutorialCoach = React.useCallback(() => {
    if (tutorialCoachPhase === 'opening') {
      if (tutorialOpeningPageIndex < PLAYTHROUGH_TUTORIAL_OPENING_PAGES.length - 1) {
        setTutorialOpeningPageIndex((current) =>
          Math.min(current + 1, PLAYTHROUGH_TUTORIAL_OPENING_PAGES.length - 1),
        );
        return;
      }

      setTutorialCoachPhase('lesson_play');
      return;
    }

    if (tutorialCoachPhase === 'interlude') {
      setTutorialCoachInterlude(null);
      setTutorialCoachPhase('lesson_play');
      return;
    }

    if (royalRoadPage && royalRoadPageIndex < ROYAL_ROAD_PAGES.length - 1) {
      setRoyalRoadPageIndex(royalRoadPageIndex + 1);
      return;
    }

    if (tutorialCoachPhase === 'lesson_result') {
      const nextIndex = tutorialLessonIndex + 1;

      if (nextIndex < PLAYTHROUGH_TUTORIAL_LESSONS.length) {
        setTutorialLessonIndex(nextIndex);
        setTutorialCoachPhase('lesson_play');
        return;
      }

      clearTutorialProgressTimers();
      setTutorialCoachPhase('freeplay');
      return;
    }

    if (tutorialCoachPhase === 'completion') {
      clearTutorialProgressTimers();
      setTutorialCoachPhase('freeplay');
    }
  }, [
    clearTutorialProgressTimers,
    royalRoadPage,
    royalRoadPageIndex,
    tutorialCoachPhase,
    tutorialLessonIndex,
    tutorialOpeningPageIndex,
  ]);

  const triggerLocalRoll = React.useCallback((options?: { autoTriggered?: boolean }) => {
    if (showRulesIntroModal || !introsComplete || !canRoll || isRollingVisualActive || rollButtonLatchPhase !== 'idle') {
      return;
    }

    clearHeldRollResult();
    rollButtonRequestRef.current = {
      serverRevision,
      currentTurn: gameState.currentTurn,
      historyCount: effectiveHistoryCount,
    };
    setRollButtonLatchPhase('awaitingOutcome');
    localRollAudioPendingRef.current = true;

    if (diceAnimationEnabled) {
      setRollingVisual(true);
      scheduleRollVisualFallback();
    } else {
      clearRollTimer();
      setRollingVisual(false);
    }

    void gameAudio.play('roll');
    roll(options);
  }, [
    canRoll,
    clearRollTimer,
    clearHeldRollResult,
    diceAnimationEnabled,
    scheduleRollVisualFallback,
    gameState.currentTurn,
    effectiveHistoryCount,
    roll,
    rollButtonLatchPhase,
    serverRevision,
    showRulesIntroModal,
    introsComplete,
    isRollingVisualActive,
  ]);

  // Offline, this screen decides when a turn with no legal move passes: once the player has read why.
  useEffect(() => {
    if (!isOffline) {
      return;
    }

    setAutoPassNoMoveTurns(false);
    return () => setAutoPassNoMoveTurns(true);
  }, [isOffline, setAutoPassNoMoveTurns]);
  const isWaitingToPassTurn =
    isOffline &&
    !isScriptedTutorialPhase &&
    introsComplete &&
    gameState.phase === 'moving' &&
    gameState.rollValue !== null &&
    gameState.winner === null &&
    validMoves.length === 0 &&
    !isRollingVisualActive;
  useEffect(() => {
    if (!isWaitingToPassTurn) {
      return;
    }

    const timer = setTimeout(passTurn, NO_MOVE_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [isWaitingToPassTurn, passTurn]);

  const isChoosingTimer =
    isTimerChoiceVisible && isOfflineBotMatch && introsComplete && !isScriptedTutorialPhase && !tutorialCoachVisible &&
    gameState.winner === null;
  /** A bot game waits while the player reads or decides. */
  const isBotGamePaused = isChoosingTimer || (showRules && isOfflineBotMatch);
  const messageViewer = isSpectatorMode || isOfflineLocalPvPMatch ? null : resolvedPlayerColor;
  const showMatchMessage = React.useCallback((message: MatchMessage | null, delayMs = 0) => {
    if (matchMessageTimerRef.current) {
      clearTimeout(matchMessageTimerRef.current);
      matchMessageTimerRef.current = null;
    }

    if (!message) {
      setMatchMessage(null);
      return;
    }

    matchMessageTimerRef.current = setTimeout(() => {
      setMatchMessage(message);
      matchMessageTimerRef.current = setTimeout(() => {
        matchMessageTimerRef.current = null;
        setMatchMessage(null);
      }, message.durationMs);
    }, delayMs);
  }, []);
  useEffect(() => () => showMatchMessage(null), [matchId, showMatchMessage]);
  const isTimeUpMoveRef = useRef(false);
  // Derived rather than stored, so it appears on the frame the dice stop.
  const visibleMatchMessage = isWaitingToPassTurn
    ? getNoMoveMessage(gameState, gameState.rollValue ?? 0, { viewer: messageViewer })
    : matchMessage;
  const turnHint = isRollingVisualActive
    ? 'Rolling...'
    : isOfflineBotMatch || isOfflineLocalPvPMatch || isOnlineInteractionReady || isSpectatorMode
      ? getTurnHint(gameState, { viewer: messageViewer, canMove: validMoves.length > 0 })
      : null;
  const matchMessageAnnouncement =
    !visibleMatchMessage && isMyTurn && !isRollingVisualActive && gameState.phase === 'moving' && validMoves.length > 0
      ? describeRoll(gameState, validMoves)
      : null;

  const setLiveMatchCue = React.useCallback((cue: MatchMomentIndicatorCue | null) => {
    activeMatchCueRef.current = cue;
    setActiveMatchCue(cue);
  }, []);

  const resumeAnnouncementCuesFromInteraction = React.useCallback(() => {
    suppressMatchCuesUntilInteractionRef.current = false;
  }, []);

  const enqueueMatchCue = React.useCallback(
    (kind: MatchMomentCueKind) => {
      if (!announcementCuesEnabled || !introsComplete || suppressMatchCuesUntilInteractionRef.current) {
        return;
      }

      const now = Date.now();
      const previousCue = lastQueuedMatchCueRef.current;

      if (
        previousCue &&
        previousCue.kind === kind &&
        previousCue.matchId === (matchId ?? null) &&
        now - previousCue.timestamp < 1_600
      ) {
        return;
      }

      lastQueuedMatchCueRef.current = {
        kind,
        matchId: matchId ?? null,
        timestamp: now,
      };

      matchCueIdRef.current += 1;
      const cue: MatchMomentIndicatorCue = {
        id: matchCueIdRef.current,
        ...MATCH_MOMENT_CUES[kind],
      };

      if (!activeMatchCueRef.current) {
        setLiveMatchCue(cue);
        return;
      }

      queuedMatchCuesRef.current.push(cue);
    },
    [announcementCuesEnabled, introsComplete, matchId, setLiveMatchCue],
  );

  const handleMatchCueHidden = React.useCallback(
    (cueId: number) => {
      if (activeMatchCueRef.current?.id !== cueId) {
        return;
      }

      const nextCue = queuedMatchCuesRef.current.shift() ?? null;
      setLiveMatchCue(nextCue);
    },
    [setLiveMatchCue],
  );

  const replaceMatchCue = React.useCallback(
    (kind: MatchMomentCueKind) => {
      if (!announcementCuesEnabled || !introsComplete) {
        return;
      }

      matchCueIdRef.current += 1;
      lastQueuedMatchCueRef.current = {
        kind,
        matchId: matchId ?? null,
        timestamp: Date.now(),
      };
      queuedMatchCuesRef.current = [];
      setLiveMatchCue({
        id: matchCueIdRef.current,
        ...MATCH_MOMENT_CUES[kind],
      });
    },
    [announcementCuesEnabled, introsComplete, matchId, setLiveMatchCue],
  );

  useEffect(() => {
    if (announcementCuesEnabled && introsComplete) {
      return;
    }

    queuedMatchCuesRef.current = [];
    lastQueuedMatchCueRef.current = null;
    setLiveMatchCue(null);
  }, [announcementCuesEnabled, introsComplete, setLiveMatchCue]);

  const syncBoardTargetFrame = React.useCallback(() => {
    const boardImageLayout = boardImageLayoutRef.current;
    const boardNode = boardMeasureRef.current;

    if (!boardImageLayout || !boardNode) {
      return;
    }

    requestAnimationFrame(() => {
      measureViewInWindow(boardNode, (x, y) => {
        const nextFrame = {
          x: x + boardImageLayout.x,
          y: y + boardImageLayout.y,
          width: boardImageLayout.width,
          height: boardImageLayout.height,
        };

        setBoardTargetFrame((previous) =>
          previous &&
            previous.x === nextFrame.x &&
            previous.y === nextFrame.y &&
            previous.width === nextFrame.width &&
            previous.height === nextFrame.height
            ? previous
            : nextFrame,
        );
      });
    });
  }, []);

  const handleLiveBoardImageLayout = React.useCallback(
    (layout: BoardImageLayoutFrame) => {
      boardImageLayoutRef.current = layout;
      setHasBoardArtLayout(true);
      syncBoardTargetFrame();
    },
    [syncBoardTargetFrame],
  );

  const captureBoardDropTargetFrame = React.useCallback(() => {
    const boardNode = boardMeasureRef.current;

    if (!boardNode) {
      return;
    }

    requestAnimationFrame(() => {
      measureViewInWindow(boardNode, (x, y, width, height) => {
        const nextFrame = { x, y, width, height };

        setBoardDropTargetFrame((previous) =>
          previous &&
            previous.x === nextFrame.x &&
            previous.y === nextFrame.y &&
            previous.width === nextFrame.width &&
            previous.height === nextFrame.height
            ? previous
            : nextFrame,
        );
        setShowBoardDropIntro(true);
      });
    });
  }, []);

  const handleLightTrayFrameLayout = React.useCallback((nextFrame: PieceRailFrameMeasurement) => {
    setLightTrayFrame((previous) =>
      previous &&
        previous.x === nextFrame.x &&
        previous.y === nextFrame.y &&
        previous.width === nextFrame.width &&
        previous.height === nextFrame.height
        ? previous
        : nextFrame,
    );
  }, []);

  const handleDarkTrayFrameLayout = React.useCallback((nextFrame: PieceRailFrameMeasurement) => {
    setDarkTrayFrame((previous) =>
      previous &&
        previous.x === nextFrame.x &&
        previous.y === nextFrame.y &&
        previous.width === nextFrame.width &&
        previous.height === nextFrame.height
        ? previous
        : nextFrame,
    );
  }, []);

  useGameLoop({
    enabled: isOfflineBotMatch && !isScriptedTutorialPhase && !isBotGamePaused && introsComplete && !showRulesIntroModal,
    isBoardBusy: hasActiveBoardMoveAnimation,
    isRolling: isRollingVisualActive,
    onBotSelectPiece: handleBotSelectedPiece,
  });
  useEffect(() => {
    if (isOffline || !authenticatedUserId || userId === authenticatedUserId) {
      return;
    }

    setUserId(authenticatedUserId);
  }, [authenticatedUserId, isOffline, setUserId, userId]);

  useEffect(() => {
    if (playerColor || !authenticatedUserId || !authoritativePlayers) {
      return;
    }

    const inferredPlayerColor = getPlayerColorForUserId(authoritativePlayers, authenticatedUserId);
    if (inferredPlayerColor) {
      setPlayerColor(inferredPlayerColor);
    }
  }, [authenticatedUserId, authoritativePlayers, playerColor, setPlayerColor]);

  useEffect(() => {
    setShowRulesIntroModal(Boolean(rulesIntro));
  }, [matchId, rulesIntro]);
  useEffect(() => {
    if (postMatchPresentationStage !== 'hidden' || preMatchTotalXp !== null || progression?.totalXp === undefined) {
      return;
    }

    setPreMatchTotalXp(progression.totalXp);
  }, [postMatchPresentationStage, preMatchTotalXp, progression?.totalXp]);
  useEffect(() => {
    if (
      !isPlaythroughTutorialMatch ||
      tutorialCoachPhase !== 'lesson_play' ||
      tutorialCoachInterlude !== null ||
      tutorialPendingActionStep?.player !== 'dark' ||
      !introsComplete ||
      showRulesIntroModal ||
      showAudioSettings ||
      showTopMenu ||
      showMatchStatusInfo ||
      isPostMatchFlowActive ||
      gameState.winner !== null ||
      gameState.phase === 'ended'
    ) {
      return;
    }

    if (tutorialPendingActionStep.kind === 'ROLL') {
      if (gameState.phase !== 'rolling' || gameState.currentTurn !== 'dark' || isRollingVisualActive) {
        return;
      }

      const timer = scheduleTutorialProgress(TUTORIAL_BOT_ROLL_DELAY_MS, () => {
        triggerTutorialRoll(false);
      });

      return () => {
        clearScheduledTutorialProgress(timer);
      };
    }

    if (gameState.phase !== 'moving' || gameState.currentTurn !== 'dark') {
      return;
    }

    const scriptedMove = getScriptedTutorialMove(gameState);
    if (!scriptedMove) {
      return;
    }

    const timer = scheduleTutorialProgress(TUTORIAL_BOT_MOVE_DELAY_MS, () => {
      handleTutorialMove(scriptedMove);
    });

    return () => {
      clearScheduledTutorialProgress(timer);
    };
  }, [
    clearScheduledTutorialProgress,
    gameState,
    getScriptedTutorialMove,
    handleTutorialMove,
    introsComplete,
    isPlaythroughTutorialMatch,
    isRollingVisualActive,
    scheduleTutorialProgress,
    showAudioSettings,
    showMatchStatusInfo,
    showRulesIntroModal,
    showTopMenu,
    isPostMatchFlowActive,
    tutorialCoachInterlude,
    triggerTutorialRoll,
    tutorialCoachPhase,
    tutorialPendingActionStep,
  ]);
  useEffect(() => {
    const hasReachedResultState = isOffline
      ? gameState.winner !== null
      : authoritativeMatchEnd !== null || gameState.winner !== null || gameState.phase === 'ended';

    if (!hasReachedResultState || storedMatchId !== matchId) {
      return;
    }

    const forfeitReason = onlineMatchEnd?.reason;

    if (forfeitReason !== 'forfeit_disconnect' && forfeitReason !== 'forfeit_inactivity') {
      beginPostMatchPresentation();
      return;
    }

    const transitionKey = `${matchId ?? 'unknown'}:${forfeitReason}:${onlineMatchEnd?.forfeitingUserId ?? 'none'}`;

    if (pendingForfeitModalRevealKeyRef.current === transitionKey || isPostMatchFlowActive) {
      return;
    }

    pendingForfeitModalRevealKeyRef.current = transitionKey;
    const scheduledMatchId = matchId ?? null;

    void (async () => {
      const copy = buildForfeitTransitionCopy({
        didPlayerWin,
        reason: forfeitReason,
      });
      const revealModalIfStillRelevant = () => {
        if (!isMountedRef.current) {
          return;
        }

        if (activeRouteMatchIdRef.current !== scheduledMatchId) {
          return;
        }

        if (pendingForfeitModalRevealKeyRef.current !== transitionKey) {
          return;
        }

        beginPostMatchPresentation();
      };

      try {
        const didStart = await runScreenTransition({
          title: copy.title,
          message: copy.message,
          variant: 'warning',
          preActionDelayMs: FORFEIT_RESULT_TRANSITION_DELAY_MS,
          postActionDelayMs: 0,
          action: revealModalIfStillRelevant,
        });

        if (!didStart) {
          revealModalIfStillRelevant();
        }
      } catch {
        revealModalIfStillRelevant();
      }
    })();
  }, [
    authoritativeMatchEnd,
    didPlayerWin,
    gameState.winner,
    gameState.phase,
    isOffline,
    matchId,
    onlineMatchEnd,
    runScreenTransition,
    beginPostMatchPresentation,
    isPostMatchFlowActive,
    storedMatchId,
  ]);

  useEffect(() => {
    if (previousRenderedMatchIdRef.current === (matchId ?? null)) {
      return;
    }

    previousRenderedMatchIdRef.current = matchId ?? null;
    processedRematchMatchIdRef.current = null;
    setPostMatchPresentationStage('hidden');
    setXpRewardPresentation(null);
    setDidPlayXpRewardReveal(false);
    setPreMatchTotalXp(progression?.totalXp ?? null);
    setTournamentRewardSummary(null);
    setTournamentRewardFallbackActive(false);
    setTournamentTerminalOutcomeOverride(null);
    setTournamentAdvanceResolutionState('idle');
    pendingForfeitModalRevealKeyRef.current = null;
    xpRewardWaitStartedAtRef.current = null;
    enteringTournamentWaitingRoomRef.current = false;
    setHasEnteredTournamentWaitingRoom(false);
    setPostResultCountdownMs(null);
    setIsValidatingTournamentExit(false);
    setTournamentExitValidationFailed(false);
  }, [matchId, progression?.totalXp]);

  useEffect(() => {
    if (postMatchPresentationStage !== 'xp_reward_wait') {
      xpRewardWaitStartedAtRef.current = null;
      return;
    }

    if (preferredXpRewardPresentation) {
      revealXpRewardPresentation(preferredXpRewardPresentation);
      return;
    }

    if (xpRewardWaitStartedAtRef.current === null) {
      xpRewardWaitStartedAtRef.current = Date.now();
    }

    const elapsedMs = Date.now() - xpRewardWaitStartedAtRef.current;
    const remainingMs = Math.max(0, XP_REWARD_WAIT_TIMEOUT_MS - elapsedMs);

    if (remainingMs === 0) {
      if (fallbackXpRewardPresentation) {
        revealXpRewardPresentation(fallbackXpRewardPresentation);
      } else {
        skipXpRewardPresentation();
      }
      return;
    }

    const timer = setTimeout(() => {
      if (fallbackXpRewardPresentation) {
        revealXpRewardPresentation(fallbackXpRewardPresentation);
        return;
      }

      skipXpRewardPresentation();
    }, remainingMs);

    return () => {
      clearTimeout(timer);
    };
  }, [
    fallbackXpRewardPresentation,
    postMatchPresentationStage,
    preferredXpRewardPresentation,
    revealXpRewardPresentation,
    skipXpRewardPresentation,
  ]);

  useEffect(() => {
    if (!isPostMatchFlowActive || !isTournamentMatch || tournamentRewardSummary || tournamentRewardFallbackActive) {
      return;
    }

    const timer = setTimeout(() => {
      setTournamentRewardFallbackActive(true);
    }, TOURNAMENT_REWARD_SUMMARY_FALLBACK_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [
    isTournamentMatch,
    isPostMatchFlowActive,
    tournamentRewardFallbackActive,
    tournamentRewardSummary,
  ]);

  const leaveCurrentMatch = React.useCallback(async () => {
    if (isOffline || !socketRef.current || !matchId) {
      return;
    }

    suppressReconnectRef.current = true;

    try {
      await withTimeout(socketRef.current.leaveMatch(matchId), MATCH_LEAVE_TIMEOUT_MS);
    } catch {
      // Disconnect below so the server still observes the session closing.
    } finally {
      nakamaService.disconnectSocket(true);
    }
  }, [isOffline, matchId]);

  useEffect(() => {
    const nextMatchId = authoritativeRematch?.nextMatchId ?? null;
    if (
      !nextMatchId ||
      nextMatchId === matchId ||
      processedRematchMatchIdRef.current === nextMatchId
    ) {
      return;
    }

    processedRematchMatchIdRef.current = nextMatchId;
    let cancelled = false;

    void (async () => {
      await leaveCurrentMatch();

      if (cancelled || activeRouteMatchIdRef.current !== matchId) {
        return;
      }

      setPostMatchPresentationStage('hidden');
      setXpRewardPresentation(null);
      setDidPlayXpRewardReveal(false);

      router.replace(
        buildMatchRoutePath({
          id: nextMatchId,
          modeId: effectiveMatchConfig.modeId,
          privateMatch: isPrivateMatch,
          privateHost: isPrivateMatch && isPrivateMatchHost,
          privateCode: isPrivateMatch ? authoritativeRematch?.nextPrivateCode ?? null : null,
        }) as never,
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [
    authoritativeRematch,
    effectiveMatchConfig.modeId,
    isPrivateMatch,
    isPrivateMatchHost,
    leaveCurrentMatch,
    matchId,
    router,
  ]);

  const finalizeExitMatchToHome = React.useCallback(
    async (options?: { refreshTournamentStatus?: boolean }) => {
      if (options?.refreshTournamentStatus && isTournamentMatch && tournamentRunIdParam) {
        await withTimeout(
          getPublicTournamentStatus(tournamentRunIdParam).catch(() => null),
          TOURNAMENT_EXIT_VALIDATION_TIMEOUT_MS,
        );
      }

      setShowTopMenu(false);
      setShowMatchStatusInfo(false);
      await leaveCurrentMatch();
      setPostMatchPresentationStage('hidden');
      setXpRewardPresentation(null);
      setDidPlayXpRewardReveal(false);
      reset();
      router.replace('/');
    },
    [isTournamentMatch, leaveCurrentMatch, reset, router, tournamentRunIdParam],
  );

  const exitMatchToHome = React.useCallback(
    async (
      options?: {
        refreshTournamentStatus?: boolean;
        withTransition?: boolean;
        title?: string;
        message?: string;
        variant?: 'neutral' | 'success' | 'warning';
      },
    ) => {
      if (options?.withTransition === false) {
        await finalizeExitMatchToHome({
          refreshTournamentStatus: options.refreshTournamentStatus,
        });
        return;
      }

      const completeExit = () =>
        finalizeExitMatchToHome({
          refreshTournamentStatus: options?.refreshTournamentStatus,
        });

      const didStart = await runScreenTransition({
        title: options?.title ?? 'Returning Home',
        message: options?.message ?? 'Closing the board and returning to the archive.',
        variant: options?.variant ?? (didPlayerWin ? 'success' : 'neutral'),
        preActionDelayMs: MATCH_EXIT_TRANSITION_PRE_DELAY_MS,
        postActionDelayMs: MATCH_EXIT_TRANSITION_POST_DELAY_MS,
        action: completeExit,
      });

      if (!didStart) {
        await completeExit();
      }
    },
    [didPlayerWin, finalizeExitMatchToHome, runScreenTransition],
  );

  const handleOfflineBotPlayAgain = React.useCallback((difficulty = resolvedBotDifficulty) => {
    if (!isOfflineBotMatch) {
      return;
    }

    const nextLocalMatchId = `local-${Date.now()}`;
    processedRematchMatchIdRef.current = null;
    processedRematchExpiryExitKeyRef.current = null;
    setShowTopMenu(false);
    setShowMatchStatusInfo(false);
    setPostMatchPresentationStage('hidden');
    setXpRewardPresentation(null);
    setDidPlayXpRewardReveal(false);
    reset();
    router.replace(
      buildMatchRoutePath({
        id: nextLocalMatchId,
        offline: true,
        modeId: effectiveMatchConfig.modeId,
        botDifficulty: difficulty,
      }) as never,
    );
  }, [effectiveMatchConfig.modeId, isOfflineBotMatch, reset, resolvedBotDifficulty, router]);

  const handleEnterTournamentWaitingRoom = React.useCallback(async () => {
    if (enteringTournamentWaitingRoomRef.current || hasEnteredTournamentWaitingRoom) {
      return;
    }

    enteringTournamentWaitingRoomRef.current = true;

    try {
      const didStart = await runScreenTransition({
        title: 'Advancing To Waiting Room',
        message: 'Settling the bracket before the next round begins.',
        variant: 'success',
        preActionDelayMs: TOURNAMENT_WAITING_ROOM_TRANSITION_DELAY_MS,
        postActionDelayMs: 180,
        action: () => {
          setTournamentTerminalOutcomeOverride(null);
          setTournamentAdvanceResolutionState('waiting');
          setHasEnteredTournamentWaitingRoom(true);
        },
      });

      if (!didStart) {
        setTournamentTerminalOutcomeOverride(null);
        setTournamentAdvanceResolutionState('waiting');
        setHasEnteredTournamentWaitingRoom(true);
      }
    } catch {
      setTournamentTerminalOutcomeOverride(null);
      setTournamentAdvanceResolutionState('waiting');
      setHasEnteredTournamentWaitingRoom(true);
    } finally {
      enteringTournamentWaitingRoomRef.current = false;
    }
  }, [hasEnteredTournamentWaitingRoom, runScreenTransition]);

  useEffect(() => {
    if (!shouldResolveTournamentAdvanceBeforeModal) {
      enteringTournamentWaitingRoomRef.current = false;
      setTournamentTerminalOutcomeOverride(null);
      setTournamentAdvanceResolutionState('idle');
      return;
    }

    let cancelled = false;

    if (!tournamentRunIdParam) {
      setTournamentTerminalOutcomeOverride(null);
      setTournamentAdvanceResolutionState('waiting');

      if (!isOnlineForfeit) {
        void handleEnterTournamentWaitingRoom();
      }

      return () => {
        cancelled = true;
      };
    }

    setTournamentAdvanceResolutionState('checking');

    void getPublicTournamentStatus(tournamentRunIdParam)
      .then((snapshot) => {
        if (cancelled) {
          return;
        }

        if (isTerminalTournamentStatusSnapshot(snapshot, { didPlayerWin, initialRound: initialTournamentRound })) {
          setTournamentTerminalOutcomeOverride(
            deriveTerminalTournamentOutcomeFromSnapshot(snapshot, {
              didPlayerWin,
              initialRound: initialTournamentRound,
            }),
          );
          setTournamentAdvanceResolutionState('terminal');
          return;
        }

        setTournamentTerminalOutcomeOverride(null);
        setTournamentAdvanceResolutionState('waiting');

        if (!isOnlineForfeit) {
          void handleEnterTournamentWaitingRoom();
        }
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setTournamentTerminalOutcomeOverride(null);
        setTournamentAdvanceResolutionState('waiting');

        if (!isOnlineForfeit) {
          void handleEnterTournamentWaitingRoom();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    didPlayerWin,
    handleEnterTournamentWaitingRoom,
    initialTournamentRound,
    isOnlineForfeit,
    shouldResolveTournamentAdvanceBeforeModal,
    tournamentRunIdParam,
  ]);

  const validateTournamentResultBeforeExit = React.useCallback(async () => {
    if (!tournamentRunIdParam) {
      return false;
    }

    const snapshot = await withTimeout(
      getPublicTournamentStatus(tournamentRunIdParam),
      TOURNAMENT_EXIT_VALIDATION_TIMEOUT_MS,
    );

    if (!snapshot || !isServerConfirmedTournamentStatusSnapshot(snapshot)) {
      return false;
    }

    const nextOutcome = deriveServerConfirmedTournamentOutcomeFromSnapshot(snapshot);

    if (nextOutcome) {
      setTournamentTerminalOutcomeOverride(nextOutcome);
    }

    return true;
  }, [tournamentRunIdParam]);

  const handleTournamentResultExit = React.useCallback(async (options?: { source?: 'manual' | 'auto' }) => {
    if (isValidatingTournamentExit) {
      return;
    }

    if (options?.source === 'auto') {
      let didExit = false;
      setTournamentExitValidationFailed(false);
      setIsValidatingTournamentExit(true);

      try {
        await exitMatchToHome({
          title: 'Returning Home',
          message: 'Final standings are locked. Heading back to the archive.',
        });
        didExit = true;
      } finally {
        if (!didExit) {
          setIsValidatingTournamentExit(false);
        }
      }
      return;
    }

    if (tournamentExitValidationFailed || !tournamentRunIdParam) {
      await exitMatchToHome({
        refreshTournamentStatus: true,
        title: 'Returning Home',
        message: 'Closing the finished tournament board and returning to the archive.',
      });
      return;
    }

    let shouldExit = false;
    setTournamentExitValidationFailed(false);
    setIsValidatingTournamentExit(true);

    try {
      shouldExit = await validateTournamentResultBeforeExit();
      if (shouldExit) {
        await exitMatchToHome({
          refreshTournamentStatus: true,
          title: 'Returning Home',
          message: 'Closing the finished tournament board and returning to the archive.',
        });
        return;
      }

      setTournamentExitValidationFailed(true);
    } catch {
      setTournamentExitValidationFailed(true);
    } finally {
      if (!shouldExit) {
        setIsValidatingTournamentExit(false);
      }
    }
  }, [
    exitMatchToHome,
    isValidatingTournamentExit,
    tournamentExitValidationFailed,
    tournamentRunIdParam,
    validateTournamentResultBeforeExit,
  ]);

  const handleExit = React.useCallback(() => {
    if (shouldPromptTournamentWaitingRoomAfterForfeit) {
      void handleEnterTournamentWaitingRoom();
      return;
    }

    if (isTournamentMatch && !isTournamentResultModal) {
      return;
    }

    if (isTournamentMatch && isTournamentResultModal) {
      void handleTournamentResultExit();
      return;
    }

    void exitMatchToHome({
      withTransition: showWinModal,
      title: 'Returning Home',
      message: showWinModal
        ? didPlayerWin
          ? 'Sealing the match result and heading back to the archive.'
          : 'Closing the finished board and heading back to the archive.'
        : 'Leaving the current board and returning to the archive.',
      variant: showWinModal && didPlayerWin ? 'success' : 'neutral',
    });
  }, [
    didPlayerWin,
    exitMatchToHome,
    handleEnterTournamentWaitingRoom,
    handleTournamentResultExit,
    isTournamentMatch,
    isTournamentResultModal,
    shouldPromptTournamentWaitingRoomAfterForfeit,
    showWinModal,
  ]);

  useEffect(() => {
    if (!showWinModal || !isEligibleForRematch || authoritativeRematch?.status !== 'expired') {
      if (authoritativeRematch?.status !== 'expired') {
        processedRematchExpiryExitKeyRef.current = null;
      }
      return;
    }

    const expiryKey = `${matchId ?? 'unknown'}:${authoritativeRematch.deadlineMs ?? 'none'}`;
    if (processedRematchExpiryExitKeyRef.current === expiryKey) {
      return;
    }

    processedRematchExpiryExitKeyRef.current = expiryKey;
    void exitMatchToHome({
      withTransition: true,
      title: 'Rematch Window Closed',
      message: 'Both players did not agree to a rematch in time.',
      variant: 'warning',
    });
  }, [
    authoritativeRematch?.deadlineMs,
    authoritativeRematch?.status,
    exitMatchToHome,
    isEligibleForRematch,
    matchId,
    showWinModal,
  ]);

  useEffect(() => {
    if (!postResultAutoAction) {
      setPostResultCountdownMs(null);
      return;
    }

    const startedAt = Date.now();
    setPostResultCountdownMs(TOURNAMENT_AUTO_RETURN_COUNTDOWN_MS);

    const interval = setInterval(() => {
      const remainingMs = Math.max(0, TOURNAMENT_AUTO_RETURN_COUNTDOWN_MS - (Date.now() - startedAt));
      setPostResultCountdownMs(remainingMs);

      if (remainingMs <= 0) {
        clearInterval(interval);

        if (postResultAutoAction === 'enter_waiting_room') {
          void handleEnterTournamentWaitingRoom();
          return;
        }

        if (isTournamentResultModal) {
          void handleTournamentResultExit({ source: 'auto' });
          return;
        }

        handleExit();
      }
    }, 250);

    return () => {
      clearInterval(interval);
    };
  }, [
    handleEnterTournamentWaitingRoom,
    handleExit,
    handleTournamentResultExit,
    isTournamentResultModal,
    postResultAutoAction,
  ]);

  useEffect(() => {
    if (!tournamentRewardSummary) {
      return;
    }

    void Promise.allSettled([
      isRankedHumanMatch ? refreshElo({ silent: true }) : Promise.resolve(null),
      refreshProgression({ silent: true }),
      refreshWallet({ silent: true }),
      shouldShowChallengeRewards ? refreshChallenges({ silent: true }) : Promise.resolve(null),
    ]);
  }, [
    isRankedHumanMatch,
    refreshChallenges,
    refreshElo,
    refreshProgression,
    refreshWallet,
    shouldShowChallengeRewards,
    tournamentRewardSummary,
  ]);

  useEffect(() => {
    if (
      !isPostMatchFlowActive ||
      !canSyncOfflineBotRewards ||
      !matchId ||
      !hasAssignedColor ||
      !playerColor ||
      gameState.winner === null
    ) {
      return;
    }

    if (submittedOfflineRewardMatchIdsRef.current.has(matchId)) {
      return;
    }

    submittedOfflineRewardMatchIdsRef.current.add(matchId);
    let isMounted = true;

    const submitOfflineMatchRewards = async () => {
      setIsRefreshingMatchRewards(true);
      setMatchRewardsErrorMessage(null);

      try {
        const summary = buildOfflineCompletedMatchSummary({
          matchId,
          playerColor,
          opponentType: getBotOpponentType(resolvedBotDifficulty),
          finalState: gameState,
          telemetry: offlineMatchTelemetryRef.current,
          playerUserId: user?.nakamaUserId ?? user?.id ?? '',
        });
        const submission = await submitCompletedBotMatchResult({
          summary,
          modeId: effectiveMatchConfig.modeId,
          tutorialId,
          rewardMode: offlineBotRewardMode,
        });

        if (!isMounted) {
          return;
        }

        if (submission.progressionAward) {
          setLastProgressionAward(submission.progressionAward);
        }

        if (isPlaythroughTutorialMatch) {
          const progressionResult = await refreshProgression({ silent: true });

          if (!isMounted) {
            return;
          }

          setMatchChallengeSummary(null);

          if (!progressionResult && progressionError) {
            setMatchRewardsErrorMessage(progressionError);
          }

          return;
        }

        const [progressionResult, challengesResult] = await Promise.all([
          refreshProgression({ silent: true }),
          refreshChallenges({ silent: true }),
          refreshWallet({ silent: true }),
        ]);

        if (!isMounted) {
          return;
        }

        const nextDefinitions = challengesResult?.definitions ?? challengeDefinitions;
        const nextProgress = challengesResult?.progress ?? challengeProgress;

        setMatchChallengeSummary(buildMatchChallengeRewardSummary(matchId, nextDefinitions, nextProgress));

        if (!progressionResult && progressionError) {
          setMatchRewardsErrorMessage(progressionError);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        submittedOfflineRewardMatchIdsRef.current.delete(matchId);
        setMatchRewardsErrorMessage(
          error instanceof Error ? error.message : 'Unable to submit bot match rewards.',
        );
      } finally {
        if (isMounted) {
          setIsRefreshingMatchRewards(false);
        }
      }
    };

    void submitOfflineMatchRewards();

    return () => {
      isMounted = false;
    };
  }, [
    canSyncOfflineBotRewards,
    challengeDefinitions,
    challengeProgress,
    gameState,
    hasAssignedColor,
    matchId,
    playerColor,
    progressionError,
    refreshChallenges,
    refreshProgression,
    refreshWallet,
    resolvedBotDifficulty,
    setLastProgressionAward,
    isPostMatchFlowActive,
    effectiveMatchConfig.modeId,
    tutorialId,
    offlineBotRewardMode,
    user,
    isPlaythroughTutorialMatch,
  ]);

  useEffect(() => {
    if (!isPostMatchFlowActive) {
      setMatchChallengeSummary(null);
      setMatchRewardsErrorMessage(null);
      setIsRefreshingMatchRewards(false);
      return;
    }

    if (isTournamentMatch && !tournamentRewardFallbackActive) {
      return;
    }

    if (isOffline || !matchId) {
      return;
    }

    let isMounted = true;
    let followUpRefreshTimer: ReturnType<typeof setTimeout> | null = null;

    const refreshMatchRewards = async (options?: { showLoading?: boolean }) => {
      if (options?.showLoading !== false) {
        setIsRefreshingMatchRewards(true);
      }
      setMatchRewardsErrorMessage(null);

      try {
        const eloPromise = isRankedHumanMatch ? refreshElo({ silent: true }) : Promise.resolve(null);
        const progressionPromise = refreshProgression({ silent: true });
        const walletPromise = refreshWallet({ silent: true });
        const challengesPromise = shouldShowChallengeRewards
          ? refreshChallenges({ silent: true })
          : Promise.resolve(null);
        const [, progressionResult, challengesResult] = await Promise.all([
          eloPromise,
          progressionPromise,
          challengesPromise,
          walletPromise,
        ]);

        if (!isMounted) {
          return;
        }

        if (shouldShowChallengeRewards) {
          const nextDefinitions = challengesResult?.definitions ?? challengeDefinitions;
          const nextProgress = challengesResult?.progress ?? challengeProgress;
          setMatchChallengeSummary(buildMatchChallengeRewardSummary(matchId, nextDefinitions, nextProgress));
        } else {
          setMatchChallengeSummary(null);
        }

        if (!progressionResult && progressionError) {
          setMatchRewardsErrorMessage(progressionError);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        if (shouldShowChallengeRewards) {
          setMatchChallengeSummary(buildMatchChallengeRewardSummary(matchId, challengeDefinitions, challengeProgress));
        } else {
          setMatchChallengeSummary(null);
        }
        setMatchRewardsErrorMessage(error instanceof Error ? error.message : 'Unable to refresh match rewards.');
      } finally {
        if (isMounted && options?.showLoading !== false) {
          setIsRefreshingMatchRewards(false);
        }
      }
    };

    void refreshMatchRewards({ showLoading: true });
    followUpRefreshTimer = setTimeout(() => {
      if (!isMounted) {
        return;
      }

      void refreshMatchRewards({ showLoading: false });
    }, ONLINE_MATCH_REWARD_REFRESH_RETRY_MS);

    return () => {
      isMounted = false;
      if (followUpRefreshTimer) {
        clearTimeout(followUpRefreshTimer);
      }
    };
  }, [
    challengeDefinitions,
    challengeProgress,
    isOffline,
    isRankedHumanMatch,
    isPrivateMatch,
    isTournamentMatch,
    matchId,
    progressionError,
    refreshElo,
    refreshChallenges,
    refreshProgression,
    refreshWallet,
    shouldShowChallengeRewards,
    isPostMatchFlowActive,
    tournamentRewardFallbackActive,
  ]);
  useEffect(() => {
    if (!showAudioSettings && !showRulesIntroModal && !isPostMatchFlowActive && !tutorialCoachVisible) {
      return;
    }

    setShowTopMenu(false);
    setShowMatchStatusInfo(false);
  }, [showAudioSettings, showRulesIntroModal, isPostMatchFlowActive, tutorialCoachVisible]);
  useEffect(() => {
    boardImageLayoutRef.current = null;
    tutorialHydratingStateRef.current = false;
    localRollAudioPendingRef.current = false;
    rollButtonRequestRef.current = null;
    clearRollTimer();
    clearHeldRollResult();
    clearTutorialProgressTimers();
    if (autoRollTimerRef.current) {
      clearTimeout(autoRollTimerRef.current);
      autoRollTimerRef.current = null;
    }
    setBoardTargetFrame(null);
    setBoardDropTargetFrame(null);
    setHasBoardArtLayout(false);
    setRollingVisual(false);
    setHasActiveBoardMoveAnimation(false);
    setRollButtonLatchPhase('idle');
    setShowBoardDropIntro(false);
    setHasPlayedBoardDropIntro(false);
    setLightReserveSlots([]);
    setDarkReserveSlots([]);
    setFrozenReserveCascadeTargets([]);
    setShowReserveCascadeIntro(false);
    setHasPlayedReserveCascadeIntro(false);
    setMobileContentVerticalShift(0);
    setHasResolvedMobileContentShift(false);
    setHasMatchPresentationFallbackElapsed(false);
    queuedMatchCuesRef.current = [];
    lastQueuedMatchCueRef.current = null;
    suppressMatchCuesUntilInteractionRef.current = false;
    hasShownOpeningCueRef.current = null;
    matchCueIdRef.current = 0;
    previousJoinedPlayerCountRef.current = 0;
    setTutorialLessonIndex(0);
    setTutorialScriptStepIndex(0);
    setTutorialCoachInterlude(null);
    setTutorialForcedNoMove(false);
    setTutorialPinnedObjectiveBanner(null);
    setTutorialCoachPhase('idle');
    setLiveMatchCue(null);
  }, [clearHeldRollResult, clearRollTimer, clearTutorialProgressTimers, matchId, setLiveMatchCue]);
  useEffect(() => () => {
    clearHeldRollResult();
    clearRollTimer();
    clearTutorialProgressTimers();
  }, [clearHeldRollResult, clearRollTimer, clearTutorialProgressTimers]);
  useEffect(() => {
    if (rollButtonLatchPhase === 'idle') {
      rollButtonRequestRef.current = null;
      localRollAudioPendingRef.current = false;
      return;
    }

    if (gameState.winner !== null || gameState.phase === 'ended') {
      setRollButtonLatchPhase('idle');
      return;
    }

    if (rollButtonLatchPhase === 'awaitingOutcome') {
      if (gameState.phase === 'moving' && gameState.rollValue !== null) {
        setRollButtonLatchPhase('awaitingTurnReset');
        return;
      }

      const rollRequest = rollButtonRequestRef.current;
      const stateAdvancedSinceRoll =
        rollRequest !== null &&
        (
          serverRevision > rollRequest.serverRevision ||
          gameState.currentTurn !== rollRequest.currentTurn ||
          effectiveHistoryCount > rollRequest.historyCount
        );

      if (stateAdvancedSinceRoll && gameState.phase === 'rolling' && gameState.rollValue === null) {
        setRollButtonLatchPhase('idle');
      }

      return;
    }

    if (gameState.phase === 'rolling' && gameState.rollValue === null) {
      setRollButtonLatchPhase('idle');
    }
  }, [
    gameState.currentTurn,
    effectiveHistoryCount,
    gameState.phase,
    gameState.rollValue,
    gameState.winner,
    rollButtonLatchPhase,
    serverRevision,
  ]);
  useEffect(() => {
    if (diceAnimationEnabled) {
      return;
    }

    clearRollTimer();
    setRollingVisual(false);
  }, [clearRollTimer, diceAnimationEnabled]);
  useEffect(() => {
    if (!isRollingVisualActive) {
      return;
    }

    if (
      rollButtonLatchPhase !== 'idle' ||
      gameState.phase !== 'rolling' ||
      gameState.rollValue !== null
    ) {
      return;
    }

    clearRollTimer();
    setRollingVisual(false);
  }, [clearRollTimer, gameState.phase, gameState.rollValue, rollButtonLatchPhase, isRollingVisualActive]);
  useEffect(() => {
    if (
      !diceAnimationEnabled ||
      !isOfflineBotMatch ||
      gameState.currentTurn !== 'dark' ||
      gameState.rollValue === null ||
      rollingVisual
    ) {
      return;
    }

    const previousSnapshot = previousStateRef.current;
    if (
      previousSnapshot.matchId !== (matchId ?? null) ||
      previousSnapshot.state.phase !== 'rolling' ||
      previousSnapshot.state.currentTurn !== 'dark' ||
      previousSnapshot.state.rollValue !== null
    ) {
      return;
    }

    setRollingVisual(true);
    scheduleRollVisualFallback();
  }, [
    diceAnimationEnabled,
    gameState.currentTurn,
    gameState.rollValue,
    isOfflineBotMatch,
    matchId,
    rollingVisual,
    scheduleRollVisualFallback,
  ]);
  useEffect(() => {
    if (!cueSystemReady || !matchId || !hasAssignedColor || !introsComplete) {
      return;
    }

    if (hasShownOpeningCueRef.current === matchId) {
      return;
    }

    if (gameState.winner !== null || gameState.phase === 'ended' || effectiveHistoryCount > 0) {
      return;
    }

    hasShownOpeningCueRef.current = matchId;
    enqueueMatchCue('play');
  }, [cueSystemReady, effectiveHistoryCount, enqueueMatchCue, gameState.phase, gameState.winner, hasAssignedColor, introsComplete, matchId]);
  useEffect(() => {
    if (!isOffline) {
      return;
    }

    const previous = previousTurnTimerStateRef.current;
    const nextSnapshot = {
      matchId: matchId ?? null,
      currentTurn: gameState.currentTurn,
      phase: gameState.phase,
    };

    const shouldResetVisualTimer =
      !previous ||
      previous.matchId !== nextSnapshot.matchId ||
      (gameState.phase === 'rolling' &&
        (previous.currentTurn !== gameState.currentTurn || previous.phase !== 'rolling'));

    if (shouldResetVisualTimer) {
      setTurnTimerCycleId((current) => current + 1);
    }

    previousTurnTimerStateRef.current = nextSnapshot;
  }, [gameState.currentTurn, gameState.phase, isOffline, matchId]);
  useEffect(() => {
    if (
      isOffline ||
      !introsComplete ||
      isScriptedTutorialPhase ||
      (
        authoritativeTurnDeadlineMs === null &&
        authoritativeReconnectDeadlineMs === null &&
        authoritativeTurnRemainingMs === null &&
        authoritativeReconnectRemainingMs === null
      ) ||
      authoritativeSnapshotReceivedAtMs === null ||
      (!hasActiveRematchCountdown && (gameState.winner !== null || gameState.phase === 'ended'))
    ) {
      return;
    }

    setOnlineTimerNowMs(Date.now());
    const intervalId = setInterval(() => {
      setOnlineTimerNowMs(Date.now());
    }, 200);

    return () => {
      clearInterval(intervalId);
    };
  }, [
    authoritativeReconnectDeadlineMs,
    authoritativeReconnectRemainingMs,
    authoritativeServerTimeMs,
    authoritativeSnapshotReceivedAtMs,
    hasActiveRematchCountdown,
    authoritativeTurnDeadlineMs,
    authoritativeTurnRemainingMs,
    gameState.phase,
    gameState.winner,
    introsComplete,
    isOffline,
    isScriptedTutorialPhase,
  ]);
  useEffect(() => {
    if (turnTimeoutTimerRef.current) {
      clearTimeout(turnTimeoutTimerRef.current);
      turnTimeoutTimerRef.current = null;
    }

    if (
      !isOfflineBotMatch ||
      !introsComplete ||
      isScriptedTutorialPhase ||
      isBotGamePaused ||
      !botTimerEnabled ||
      !isOpponentReadyToPlay ||
      !isMyTurn ||
      gameState.winner !== null ||
      gameState.phase === 'ended'
    ) {
      forceMoveAfterRollRef.current = false;
      return;
    }

    turnTimeoutTimerRef.current = setTimeout(() => {
      const { gameState: liveState, playerColor: localPlayerColor, validMoves: liveValidMoves } = useGameStore.getState();
      const isLocalTurn =
        localPlayerColor !== null &&
        liveState.currentTurn === localPlayerColor &&
        liveState.winner === null &&
        liveState.phase !== 'ended';

      if (!isLocalTurn) {
        forceMoveAfterRollRef.current = false;
        return;
      }

      suppressMatchCuesUntilInteractionRef.current = true;

      if (liveState.phase === 'rolling') {
        forceMoveAfterRollRef.current = true;
        triggerLocalRoll();
        return;
      }

      if (liveState.phase === 'moving' && liveValidMoves.length > 0) {
        forceMoveAfterRollRef.current = false;
        isTimeUpMoveRef.current = true;
        useGameStore.getState().makeMove(liveValidMoves[0]);
      }
    }, visualTurnTimerDurationMs);

    return () => {
      if (turnTimeoutTimerRef.current) {
        clearTimeout(turnTimeoutTimerRef.current);
        turnTimeoutTimerRef.current = null;
      }
    };
  }, [
    botTimerEnabled,
    isBotGamePaused,
    gameState.phase,
    gameState.winner,
    isOpponentReadyToPlay,
    isMyTurn,
    isOfflineBotMatch,
    isScriptedTutorialPhase,
    introsComplete,
    triggerLocalRoll,
    turnTimerCycleId,
    visualTurnTimerDurationMs,
  ]);
  useEffect(() => {
    if (autoRollTimerRef.current) {
      clearTimeout(autoRollTimerRef.current);
      autoRollTimerRef.current = null;
    }

    if (
      !introsComplete ||
      !autoRollEnabled ||
      isOfflineLocalPvPMatch ||
      isScriptedTutorialPhase ||
      !canRoll ||
      isRollingVisualActive ||
      rollButtonLatchPhase !== 'idle' ||
      showRulesIntroModal ||
      showAudioSettings ||
      showTopMenu ||
      showMatchStatusInfo ||
      isPostMatchFlowActive
    ) {
      return;
    }

    autoRollTimerRef.current = setTimeout(() => {
      autoRollTimerRef.current = null;
      triggerLocalRoll({ autoTriggered: true });
    }, AUTO_ROLL_DELAY_MS);

    return () => {
      if (autoRollTimerRef.current) {
        clearTimeout(autoRollTimerRef.current);
        autoRollTimerRef.current = null;
      }
    };
  }, [
    autoRollEnabled,
    canRoll,
    introsComplete,
    isOfflineLocalPvPMatch,
    isScriptedTutorialPhase,
    rollButtonLatchPhase,
    isRollingVisualActive,
    showRulesIntroModal,
    showAudioSettings,
    showMatchStatusInfo,
    showTopMenu,
    isPostMatchFlowActive,
    triggerLocalRoll,
  ]);
  useEffect(() => {
    if (!forceMoveAfterRollRef.current) {
      return;
    }

    if (!isOfflineBotMatch || !isOpponentReadyToPlay || !isMyTurn || gameState.winner !== null || gameState.phase === 'ended') {
      forceMoveAfterRollRef.current = false;
      return;
    }

    if (gameState.phase !== 'moving' || validMoves.length === 0) {
      return;
    }

    forceMoveAfterRollRef.current = false;
    isTimeUpMoveRef.current = true;
    makeMove(validMoves[0]);
  }, [gameState.phase, gameState.winner, isMyTurn, isOfflineBotMatch, isOpponentReadyToPlay, makeMove, validMoves]);
  useEffect(() => {
    if (!matchId || shouldWaitForRouteMatchConfig) return;

    // Tournament round launches can prepare the next match in the shared store
    // before this route actually swaps over. Only sync store state when the
    // route match id itself changes so the current screen cannot reinitialize
    // the previous board during that handoff window.
    if (initializedRouteMatchIdRef.current === matchId) {
      return;
    }

    if (storedMatchId !== matchId) {
      initGame(matchId, { botDifficulty: resolvedBotDifficulty, matchConfig: resolvedMatchConfig });
    }

    initializedRouteMatchIdRef.current = matchId;
    setMatchId(matchId);
  }, [
    initGame,
    matchId,
    resolvedBotDifficulty,
    resolvedMatchConfig,
    setMatchId,
    shouldWaitForRouteMatchConfig,
    storedMatchId,
  ]);

  useEffect(() => {
    if (!isPlaythroughTutorialMatch || !matchId) {
      return;
    }

    setTutorialLessonIndex(0);
    setTutorialScriptStepIndex(0);
    setTutorialOpeningPageIndex(0);
    setTutorialCoachInterlude(null);
    setTutorialForcedNoMove(false);
    setTutorialPinnedObjectiveBanner(null);
    applyTutorialSnapshot(getPlaythroughTutorialLessonState(0));
    setTutorialCoachPhase('opening');
  }, [applyTutorialSnapshot, isPlaythroughTutorialMatch, matchId]);

  useEffect(() => {
    if (!isOnlineHumanMatch) {
      previousJoinedPlayerCountRef.current = joinedPlayerCount;
      return;
    }

    if (gameState.winner !== null || gameState.phase === 'ended') {
      previousJoinedPlayerCountRef.current = joinedPlayerCount;
      return;
    }

    const previousJoinedPlayerCount = previousJoinedPlayerCountRef.current;

    if (previousJoinedPlayerCount > 0 && previousJoinedPlayerCount < 2 && joinedPlayerCount >= 2) {
      enqueueMatchCue('opponentJoined');
    }

    if (previousJoinedPlayerCount >= 2 && joinedPlayerCount < 2) {
      replaceMatchCue('opponentDisconnected');
    }

    previousJoinedPlayerCountRef.current = joinedPlayerCount;
  }, [enqueueMatchCue, gameState.phase, gameState.winner, isOnlineHumanMatch, joinedPlayerCount, replaceMatchCue]);

  const socketRef = useRef<Socket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressReconnectRef = useRef(false);
  // Read through refs: as dependencies of the effect below, these made the page leave and rejoin the
  // match whenever the window was resized or the challenge list was reloaded.
  const appendFloatingReactionRef = useRef(appendFloatingReaction);
  const challengeDefinitionsRef = useRef(challengeDefinitions);
  const shouldShowChallengeRewardsRef = useRef(shouldShowChallengeRewards);
  useEffect(() => {
    appendFloatingReactionRef.current = appendFloatingReaction;
    challengeDefinitionsRef.current = challengeDefinitions;
    shouldShowChallengeRewardsRef.current = shouldShowChallengeRewards;
  }, [appendFloatingReaction, challengeDefinitions, shouldShowChallengeRewards]);
  useEffect(() => {
    if (!matchId) return;
    if (isOffline) {
      suppressReconnectRef.current = true;
      setOnlineMode('offline');
      setMatchPresences([]);
      setPlayerColor(isOfflineLocalPvPMatch ? null : 'light');
      setSocketState('connected');
      return;
    }

    suppressReconnectRef.current = false;
    setOnlineMode('nakama');

    let isMounted = true;

    const handleMatchData = (matchData: MatchData) => {
      if (matchData.match_id !== matchId || matchData.match_id !== activeRouteMatchIdRef.current) return;

      let rawData = '';
      if (typeof matchData.data === 'string') {
        rawData = matchData.data;
      } else if (typeof TextDecoder !== 'undefined') {
        rawData = new TextDecoder().decode(matchData.data);
      } else {
        rawData = String.fromCharCode(...Array.from(matchData.data));
      }

      const payload = decodePayload(rawData);

      if (matchData.op_code === MatchOpCode.STATE_SNAPSHOT) {
        if (!isStateSnapshotPayload(payload)) {
          return;
        }
        const assignedColorFromSnapshot = getPlayerColorForUserId(payload.players, authenticatedUserId);
        console.info('[Nakama][snapshot]', {
          matchId: payload.matchId,
          revision: payload.revision,
          assignedPlayerColor: assignedColorFromSnapshot ?? null,
          lightPlayerTitle: payload.players.light.title ?? null,
          darkPlayerTitle: payload.players.dark.title ?? null,
          phase: payload.gameState.phase,
          turn: payload.gameState.currentTurn,
          roll: payload.gameState.rollValue,
          lightFinished: payload.gameState.light.finishedCount,
          darkFinished: payload.gameState.dark.finishedCount,
        });
        applyServerSnapshot(payload);
        if (authenticatedUserId) {
          const assignedColor = assignedColorFromSnapshot;
          if (assignedColor) {
            setPlayerColor(assignedColor);
          }
        }
        return;
      }

      if (matchData.op_code === MatchOpCode.REACTION_BROADCAST) {
        if (!isEmojiReactionBroadcastPayload(payload)) {
          return;
        }

        console.info('[Nakama][reaction_broadcast]', {
          emoji: payload.emoji,
          senderUserId: payload.senderUserId,
          senderColor: payload.senderColor,
          remainingForSender: payload.remainingForSender,
          createdAtMs: payload.createdAtMs,
        });
        appendFloatingReactionRef.current(payload);
        if (payload.senderUserId === authenticatedUserId) {
          setEmojiReactionsRemaining(payload.remainingForSender);
        }
        return;
      }

      if (matchData.op_code === MatchOpCode.PIECE_SELECTION_BROADCAST) {
        if (!isPieceSelectionBroadcastPayload(payload)) {
          return;
        }

        console.info('[Nakama][piece_selection_broadcast]', {
          pieceId: payload.pieceId,
          senderColor: payload.senderColor,
          senderUserId: payload.senderUserId,
          createdAtMs: payload.createdAtMs,
        });

        if (payload.senderUserId !== authenticatedUserId && payload.pieceId) {
          setHighlightedOpponentPiece({
            pieceId: payload.pieceId,
            color: payload.senderColor,
          });
        } else if (payload.senderUserId !== authenticatedUserId) {
          setHighlightedOpponentPiece(null);
        }
        return;
      }

      if (matchData.op_code === MatchOpCode.SERVER_ERROR) {
        if (isServerErrorPayload(payload)) {
          console.warn('[Nakama][server_error]', {
            code: payload.code,
            message: payload.message,
            revision: payload.revision ?? null,
          });
          if (/reaction limit reached/i.test(payload.message)) {
            setEmojiReactionsRemaining(0);
            setShowEmojiReactionMenu(false);
          }
        }
        return;
      }

      if (matchData.op_code === MatchOpCode.TOURNAMENT_REWARD_SUMMARY) {
        if (!isTournamentMatchRewardSummaryPayload(payload)) {
          return;
        }

        console.info('[Nakama][tournament_reward_summary]', {
          matchId: payload.matchId,
          outcome: payload.tournamentOutcome,
          didWin: payload.didWin,
          eloDelta: payload.eloDelta,
          totalXpDelta: payload.totalXpDelta,
          challengeCompletionCount: payload.challengeCompletionCount,
          shouldEnterWaitingRoom: payload.shouldEnterWaitingRoom,
        });

        setTournamentRewardSummary(payload);
        setTournamentRewardFallbackActive(false);
        setLastProgressionSnapshot({
          matchId: payload.matchId,
          progression: payload.progression,
        });
        setLastEloRatingProfileSnapshot({
          matchId: payload.matchId,
          profile: payload.eloProfile,
        });
        setLastChallengeProgressSnapshot({
          matchId: payload.matchId,
          progress: payload.challengeProgress,
        });
        setMatchRewardsErrorMessage(null);
        setIsRefreshingMatchRewards(false);

        if (shouldShowChallengeRewardsRef.current) {
          setMatchChallengeSummary(
            buildMatchChallengeRewardSummary(payload.matchId, challengeDefinitionsRef.current, payload.challengeProgress),
          );
        } else {
          setMatchChallengeSummary(null);
        }

        if (payload.tournamentOutcome !== 'advancing') {
          setHasEnteredTournamentWaitingRoom(false);
        }

        return;
      }

      if (matchData.op_code === MatchOpCode.PROGRESSION_AWARD) {
        if (!isProgressionAwardNotificationPayload(payload)) {
          return;
        }

        const award = stripProgressionAwardEnvelope(payload);
        console.info('[Nakama][progression_award]', {
          matchId: award.matchId,
          awardedXp: award.awardedXp,
          newTotalXp: award.newTotalXp,
          newRank: award.newRank,
          rankChanged: award.rankChanged,
        });
        setLastProgressionAward(award);
        return;
      }

      if (matchData.op_code === MatchOpCode.ELO_RATING_UPDATE) {
        if (!isEloRatingChangeNotificationPayload(payload)) {
          return;
        }

        console.info('[Nakama][elo_rating_update]', {
          matchId: payload.matchId,
          playerDelta: payload.player.delta,
          playerNewRating: payload.player.newRating,
          opponentDelta: payload.opponent.delta,
          playerRank: payload.player.rank ?? null,
        });
        setLastEloRatingChange(payload);
      }
    };

    const handleMatchPresence = (matchPresence: MatchPresenceEvent) => {
      if (matchPresence.match_id !== matchId || matchPresence.match_id !== activeRouteMatchIdRef.current) return;
      updateMatchPresences(matchPresence);
    };

    const disposeSocket = (socket: Socket | null) => {
      if (!socket) {
        return;
      }

      socket.onmatchdata = () => { };
      socket.onmatchpresence = () => { };
      socket.ondisconnect = () => { };

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };

    const scheduleReconnect = () => {
      if (
        !isMounted ||
        suppressReconnectRef.current ||
        reconnectTimerRef.current ||
        activeRouteMatchIdRef.current !== matchId
      ) {
        return;
      }
      reconnectTimerRef.current = setTimeout(() => {
        reconnectTimerRef.current = null;
        void connectAndJoin();
      }, 1500);
    };

    const attachSocketHandlers = (socket: Socket) => {
      socketRef.current = socket;
      socket.onmatchdata = handleMatchData;
      socket.onmatchpresence = handleMatchPresence;
      socket.ondisconnect = () => {
        if (activeRouteMatchIdRef.current !== matchId) {
          return;
        }
        socketRef.current = null;
        nakamaService.disconnectSocket(false);
        setSocketState('disconnected');
        scheduleReconnect();
      };
    };

    const connectAndJoin = async () => {
      try {
        setSocketState('connecting');
        const socket = await nakamaService.connectSocketWithRetry({
          attempts: 3,
          retryDelayMs: 1_000,
          createStatus: true,
        });
        if (!isMounted) return;
        attachSocketHandlers(socket);
        const joinMetadata = isSpectatorMode ? { role: 'spectator' } : undefined;
        const match = effectiveMatchToken
          ? await socket.joinMatch(matchId, effectiveMatchToken, joinMetadata)
          : await socket.joinMatch(matchId, undefined, joinMetadata);
        if (!isMounted) return;
        const joinedPresenceUserIds = Array.isArray(match.presences)
          ? match.presences
            .map((presence) => presence?.user_id)
            .filter((presenceUserId): presenceUserId is string => typeof presenceUserId === 'string')
          : [];
        const selfUserId = typeof match.self?.user_id === 'string' ? match.self.user_id : null;

        if (!Array.isArray(match.presences)) {
          console.warn('[Nakama][join]', {
            matchId,
            message: 'Join response omitted presences; continuing with available players.',
          });
        }

        setMatchPresences([
          ...(selfUserId ? [selfUserId] : []),
          ...joinedPresenceUserIds,
        ]);
        setMatchId(match.match_id);
        setSocketState('connected');
      } catch (error) {
        // A newer run of this effect owns the connection now, so leave it alone.
        if (!isMounted) return;
        console.error(error);
        suppressReconnectRef.current = isMatchNotFoundSocketError(error) || isUnauthorizedNakamaError(error);
        disposeSocket(socketRef.current);
        nakamaService.disconnectSocket(false);
        setSocketState('error');
      }
    };

    void connectAndJoin();

    return () => {
      isMounted = false;
      suppressReconnectRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (!isOffline) {
        const currentSocket = socketRef.current;
        disposeSocket(currentSocket);
        nakamaService.disconnectSocket(false);
      }
    };
  }, [
    applyServerSnapshot,
    isOffline,
    isSpectatorMode,
    matchId,
    effectiveMatchToken,
    setMatchId,
    setLastChallengeProgressSnapshot,
    setLastEloRatingChange,
    setLastEloRatingProfileSnapshot,
    setLastProgressionAward,
    setLastProgressionSnapshot,
    setMatchChallengeSummary,
    setOnlineMode,
    setPlayerColor,
    setSocketState,
    setMatchPresences,
    setTournamentRewardFallbackActive,
    setTournamentRewardSummary,
    setMatchRewardsErrorMessage,
    setIsRefreshingMatchRewards,
    setHasEnteredTournamentWaitingRoom,
    updateMatchPresences,
    authenticatedUserId,
    setEmojiReactionsRemaining,
  ]);
  useEffect(() => {
    if (!matchId) return;
    if (isOffline || isSpectatorMode) {
      setRollCommandSender(null);
      setMoveCommandSender(null);
      return;
    }

    const sendRoll = async (options?: { autoTriggered?: boolean }) => {
      const socket = socketRef.current;
      if (!socket) return;
      const payload: RollRequestPayload = options?.autoTriggered
        ? { type: 'roll_request', autoTriggered: true }
        : { type: 'roll_request' };
      console.info('[Nakama][send]', {
        eventType: payload.type,
        matchId,
        revision: serverRevision,
        payload,
      });
      try {
        await socket.sendMatchState(matchId, MatchOpCode.ROLL_REQUEST, encodePayload(payload));
      } catch (error) {
        suppressReconnectRef.current = isUnauthorizedNakamaError(error);
        console.error('[Nakama][send_failed]', {
          error,
          eventType: payload.type,
          matchId,
          revision: serverRevision,
        });
        socket.ondisconnect({} as Event);
      }
    };

    const sendMove = async (move: { pieceId: string; fromIndex: number; toIndex: number }) => {
      const socket = socketRef.current;
      if (!socket) return;
      const payload: MoveRequestPayload = { type: 'move_request', move };
      console.info('[Nakama][send]', {
        eventType: payload.type,
        matchId,
        revision: serverRevision,
        payload,
      });
      try {
        await socket.sendMatchState(matchId, MatchOpCode.MOVE_REQUEST, encodePayload(payload));
      } catch (error) {
        suppressReconnectRef.current = isUnauthorizedNakamaError(error);
        console.error('[Nakama][send_failed]', {
          error,
          eventType: payload.type,
          matchId,
          revision: serverRevision,
        });
        socket.ondisconnect({} as Event);
      }
    };

    setRollCommandSender(sendRoll);
    setMoveCommandSender(sendMove);

    return () => {
      setRollCommandSender(null);
      setMoveCommandSender(null);
    };
  }, [
    isOffline,
    isOfflineLocalPvPMatch,
    isSpectatorMode,
    matchId,
    serverRevision,
    setMoveCommandSender,
    setRollCommandSender,
  ]);
  useEffect(() => {
    return () => {
      clearHeldRollResult();
      clearRollTimer();
      if (autoRollTimerRef.current) {
        clearTimeout(autoRollTimerRef.current);
        autoRollTimerRef.current = null;
      }
    };
  }, [clearHeldRollResult, clearRollTimer]);
  useEffect(() => {
    void gameAudio.start();

    return () => {
      void gameAudio.stopAll();
    };
  }, []);
  useEffect(() => {
    let isMounted = true;

    const loadPreferences = async () => {
      try {
        const [audioPreferences, matchPreferences] = await Promise.all([
          gameAudio.getPreferences(),
          getMatchPreferences(),
        ]);

        if (!isMounted) {
          return;
        }

        setMusicEnabled(audioPreferences.musicEnabled);
        setMusicVolume(audioPreferences.musicVolume);
        setSfxEnabled(audioPreferences.sfxEnabled);
        setSfxVolume(audioPreferences.sfxVolume);
        setAnnouncementCuesEnabled(matchPreferences.announcementCuesEnabled);
        setBotTimerEnabled(matchPreferences.timerEnabled);
        setIsTimerChoiceVisible(matchPreferences.timerChoiceMade === false);
        setTurnTimerSeconds(matchPreferences.timerDurationSeconds);
        setDiceAnimationEnabled(matchPreferences.diceAnimationEnabled);
        setDiceAnimationSpeed(matchPreferences.diceAnimationSpeed);
        setBugAnimationEnabled(matchPreferences.bugAnimationEnabled);
        setAutoRollEnabled(matchPreferences.autoRollEnabled);
        setMoveHintEnabled(matchPreferences.moveHintEnabled);
      } finally {
        if (isMounted) {
          setHaveLoadedMatchPreferences(true);
        }
      }
    };

    void loadPreferences();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const previousSnapshot = previousStateRef.current;
    if (previousSnapshot.matchId !== (matchId ?? null)) {
      offlineMatchTelemetryRef.current = createOfflineMatchTelemetry();
      lastSentPieceSelectionRef.current = undefined;
      setHighlightedOpponentPiece(null);
      previousStateRef.current = { matchId: matchId ?? null, state: gameState, historyCount: effectiveHistoryCount };
      return;
    }

    if (tutorialHydratingStateRef.current) {
      tutorialHydratingStateRef.current = false;
      previousStateRef.current = { matchId: matchId ?? null, state: gameState, historyCount: effectiveHistoryCount };
      return;
    }

    const previous = previousSnapshot.state;
    const isBotRoll = isOfflineBotMatch && gameState.currentTurn === 'dark';
    const rollValueChanged = previous.rollValue !== gameState.rollValue;
    let shouldSkipResolvedRollAudio = false;
    const newHistoryEntries = getAppendedHistoryEntries(
      previous.history,
      previousSnapshot.historyCount,
      gameState.history,
      effectiveHistoryCount,
    );

    if (isOffline) {
      if (rollValueChanged && gameState.rollValue !== null) {
        offlineMatchTelemetryRef.current = recordOfflineRoll(
          offlineMatchTelemetryRef.current,
          previous.currentTurn,
          gameState.rollValue,
        );
      }

      if (newHistoryEntries.length > 0) {
        offlineMatchTelemetryRef.current = recordOfflineHistoryEntries(
          offlineMatchTelemetryRef.current,
          previous,
          gameState,
          newHistoryEntries,
        );
      }
    }

    if (rollValueChanged && gameState.rollValue !== null) {
      shouldSkipResolvedRollAudio = localRollAudioPendingRef.current;
      localRollAudioPendingRef.current = false;
    }

    if (rollValueChanged && gameState.rollValue !== null && !shouldSkipResolvedRollAudio && !isRollingVisualActive && !isBotRoll) {
      void gameAudio.play('roll');
    }

    if (newHistoryEntries.length > 0) {
      for (const entry of newHistoryEntries) {
        const noMoveRollValue = getNoMoveRollValueFromHistoryEntry(entry);
        if (noMoveRollValue !== null && !useAuthoritativeRollDisplay && !isOffline) {
          const heldDisplay = {
            value: noMoveRollValue,
            label: noMoveRollValue > 0 ? 'No Move' : null,
          } satisfies HeldRollDisplay;

          if (isRollingVisualActive) {
            pendingHeldRollDisplayRef.current = heldDisplay;
          } else {
            showHeldRollResult(heldDisplay);
          }
        }

        if (entry.includes('captured')) {
          void gameAudio.play('capture');
        } else if (entry.includes('moved to')) {
          void gameAudio.play('move');
        }

      }

      // Offline, the reason for a lost turn was already on screen before the turn passed.
      const wasPassedHere = isOffline && newHistoryEntries.every((entry) => getNoMoveRollValueFromHistoryEntry(entry) !== null);
      if (!isScriptedTutorialPhase && !wasPassedHere) {
        const wasTimeUp = isTimeUpMoveRef.current;
        isTimeUpMoveRef.current = false;
        showMatchMessage(
          wasTimeUp
            ? getTimeUpMessage(previous.currentTurn)
            : getMatchMessage(previous, gameState, newHistoryEntries, { viewer: messageViewer }),
          wasTimeUp ? 0 : getMoveSlideDurationMs(previous.rollValue ?? 0),
        );
      }
    }

    if (
      gameState.light.finishedCount > previous.light.finishedCount ||
      gameState.dark.finishedCount > previous.dark.finishedCount
    ) {
      void gameAudio.play('score');
    }

    if (!isSuddenDeathState(previous) && isSuddenDeathState(gameState)) {
      enqueueMatchCue('suddenDeath');
    }

    if (!previous.winner && gameState.winner) {
      const resultCue = hasAssignedColor ? (didPlayerWin ? 'win' : 'lose') : 'win';
      void gameAudio.play(resultCue);
    }

    previousStateRef.current = { matchId: matchId ?? null, state: gameState, historyCount: effectiveHistoryCount };
  }, [
    isScriptedTutorialPhase,
    messageViewer,
    showMatchMessage,
    didPlayerWin,
    enqueueMatchCue,
    effectiveHistoryCount,
    diceAnimationEnabled,
    gameState,
    hasAssignedColor,
    isOffline,
    matchId,
    playerColor,
    isRollingVisualActive,
    showHeldRollResult,
    useAuthoritativeRollDisplay,
    validMoves.length,
  ]);

  const handleBoardMove = React.useCallback(
    (move: MoveAction) => {
      resumeAnnouncementCuesFromInteraction();

      if (!isOnlineInteractionReady) {
        return;
      }

      if (isSpectatorMode) {
        return;
      }

      if (!isOpponentReadyToPlay) {
        return;
      }

      if (isScriptedTutorialPhase) {
        handleTutorialMove(move);
        return;
      }

      if (isOnlineHumanMatch) {
        void sendPieceSelection(move.pieceId);
      }

      makeMove(move);
    },
    [
      handleTutorialMove,
      isOnlineHumanMatch,
      isOnlineInteractionReady,
      isOpponentReadyToPlay,
      isSpectatorMode,
      isScriptedTutorialPhase,
      makeMove,
      resumeAnnouncementCuesFromInteraction,
      sendPieceSelection,
    ],
  );

  const handleRoll = React.useCallback(() => {
    resumeAnnouncementCuesFromInteraction();

    if (isScriptedTutorialPhase) {
      if (tutorialCoachPhase === 'lesson_play' && tutorialCoachInterlude === null) {
        triggerTutorialRoll(true);
      }
      return;
    }

    triggerLocalRoll();
  }, [
    isScriptedTutorialPhase,
    resumeAnnouncementCuesFromInteraction,
    tutorialCoachInterlude,
    triggerLocalRoll,
    triggerTutorialRoll,
    tutorialCoachPhase,
  ]);

  const handleToggleMusic = async (enabled: boolean) => {
    setMusicEnabled(enabled);
    await gameAudio.setMusicEnabled(enabled);
  };

  const handleSetMusicVolume = async (volume: number) => {
    setMusicVolume(volume);
    await gameAudio.setMusicVolume(volume);
  };

  const handleToggleSfx = async (enabled: boolean) => {
    setSfxEnabled(enabled);
    await gameAudio.setSfxEnabled(enabled);
  };

  const handleSetSfxVolume = async (volume: number) => {
    setSfxVolume(volume);
    await gameAudio.setSfxVolume(volume);
  };

  const handleToggleAnnouncementCues = async (enabled: boolean) => {
    setAnnouncementCuesEnabled(enabled);
    await updateMatchPreferences({ announcementCuesEnabled: enabled });
  };

  const handleToggleDiceAnimation = async (enabled: boolean) => {
    setDiceAnimationEnabled(enabled);
    await updateMatchPreferences({ diceAnimationEnabled: enabled });
  };

  const handleSetDiceAnimationSpeed = async (speed: DiceAnimationSpeed) => {
    setDiceAnimationSpeed(speed);
    await updateMatchPreferences({ diceAnimationSpeed: speed });
  };

  const handleToggleBugAnimation = async (enabled: boolean) => {
    setBugAnimationEnabled(enabled);
    await updateMatchPreferences({ bugAnimationEnabled: enabled });
  };

  const handleToggleAutoRoll = async (enabled: boolean) => {
    setAutoRollEnabled(enabled);
    await updateMatchPreferences({ autoRollEnabled: enabled });
  };

  const handleToggleMoveHint = async (enabled: boolean) => {
    setMoveHintEnabled(enabled);
    await updateMatchPreferences({ moveHintEnabled: enabled });
  };

  const handleToggleBotTimer = async (enabled: boolean) => {
    if (isOffline) {
      forceMoveAfterRollRef.current = false;

      if (enabled) {
        setTurnTimerCycleId((current) => current + 1);
      }
    }

    setBotTimerEnabled(enabled);
    setIsTimerChoiceVisible(false);
    await updateMatchPreferences({ timerEnabled: enabled, timerChoiceMade: true });
  };

  const handleSetTurnTimerDuration = async (seconds: TurnTimerSeconds) => {
    if (!isOffline) {
      return;
    }

    setTurnTimerSeconds(seconds);
    setTurnTimerCycleId((current) => current + 1);
    await updateMatchPreferences({ timerDurationSeconds: seconds });
  };

  useEffect(() => {
    if (!isTournamentMatch || isTournamentResultModal) {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      subscription.remove();
    };
  }, [isTournamentMatch, isTournamentResultModal]);

  const renderSharedResultSummary = () => (
    <>
      <MatchResultSummaryContent
        didPlayerWin={didPlayerWin}
        isPrivateMatch={isPrivateMatch}
        isPlaythroughTutorialMatch={isPlaythroughTutorialMatch}
        isRankedHumanMatch={isRankedHumanMatch}
        lastEloRatingChange={lastEloRatingChange}
        eloRatingProfile={ratingProfile}
        eloUnchangedReason={eloUnchangedReason}
        shouldShowAccountRewards={shouldShowAccountRewards}
        progression={progression}
        isRefreshingMatchRewards={isRefreshingMatchRewards}
        lastProgressionAward={lastProgressionAward}
        animateProgressionAward={!didPlayXpRewardReveal}
        shouldShowChallengeRewards={shouldShowChallengeRewards}
        matchChallengeSummary={matchChallengeSummary}
        matchRewardsErrorMessage={matchRewardsErrorMessage}
        tournamentRewardSummary={isTournamentRewardSummaryPrimary ? tournamentRewardSummary : null}
        resultCountdownLabel={resultCountdownLabel}
      />
      {showWinModal && isEligibleForRematch && authoritativeRematch && authoritativeRematch.status !== 'idle' ? (
        <View style={styles.rematchCard}>
          <Text style={styles.rematchEyebrow}>Rematch Window</Text>
          {authoritativeRematch.status === 'pending' ? (
            <>
              <Text style={styles.rematchBodyText}>Both players can accept a rematch before the window closes.</Text>
              {rematchCountdownLabel ? <Text style={styles.rematchCountdownText}>{rematchCountdownLabel}</Text> : null}
            </>
          ) : null}
          <View style={styles.rematchStatusList}>
            <View style={styles.rematchStatusRow}>
              <Text style={styles.rematchBodyText}>Your response:</Text>
              <Text style={styles.rematchBodyText}>{myRematchDecisionLabel}</Text>
            </View>
            <View style={styles.rematchStatusRow}>
              <Text style={styles.rematchBodyText}>Opponent response:</Text>
              <Text style={styles.rematchBodyText}>{opponentRematchDecisionLabel}</Text>
            </View>
          </View>
          {authoritativeRematch.status === 'pending' ? (
            <View style={styles.rematchButtonRow}>
              <Pressable
                accessibilityRole="button"
                disabled={
                  !isOnlineInteractionReady ||
                  authoritativeRematch.status !== 'pending' ||
                  myRematchDecision === 'accepted'
                }
                onPress={() => {
                  void sendRematchResponse(true);
                }}
                style={({ pressed }) => [
                  styles.rematchButton,
                  (!isOnlineInteractionReady || myRematchDecision === 'accepted') && styles.rematchButtonDisabled,
                  pressed && isOnlineInteractionReady && myRematchDecision !== 'accepted' && styles.rematchButtonPressed,
                ]}
              >
                <Text style={styles.rematchButtonText}>Rematch</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={
                  !isOnlineInteractionReady ||
                  authoritativeRematch.status !== 'pending' ||
                  myRematchDecision === 'declined'
                }
                onPress={() => {
                  void sendRematchResponse(false);
                }}
                style={({ pressed }) => [
                  styles.rematchButton,
                  styles.rematchSecondaryButton,
                  (!isOnlineInteractionReady || myRematchDecision === 'declined') && styles.rematchButtonDisabled,
                  pressed && isOnlineInteractionReady && myRematchDecision !== 'declined' && styles.rematchButtonPressed,
                ]}
              >
                <Text style={styles.rematchSecondaryButtonText}>No Thanks</Text>
              </Pressable>
            </View>
          ) : null}
          {authoritativeRematch.status === 'expired' ? (
            <Text style={styles.rematchBodyText}>Rematch expired.</Text>
          ) : null}
          {authoritativeRematch.status === 'matched' ? (
            <Text style={styles.rematchBodyText}>Joining rematch...</Text>
          ) : null}
        </View>
      ) : null}
    </>
  );

  const lightReserve = gameState.light.pieces.filter((piece) => !piece.isFinished && piece.position === -1).length;
  const darkReserve = gameState.dark.pieces.filter((piece) => !piece.isFinished && piece.position === -1).length;
  const normalizedMatchNumber = matchId ? matchId.replace(/^local-/, '') : null;
  const matchTitle = isPlaythroughTutorialMatch
    ? 'Play Tutorial'
    : isTournamentMatch
      ? 'Tournament Match'
    : isPrivateMatch
      ? 'Private Match'
      : isPracticeModeMatch
        ? effectiveMatchConfig.displayName
        : isOffline
          ? 'Local Match'
          : 'Online Match';

  const matchStageViewportMode = useMemo(
    // Use the stable layout viewport for mode classification so Safari chrome does not
    // knock tablet web sessions out of the tablet-landscape layout path.
    () => resolveMatchStageViewportMode({ width, height }),
    [height, width],
  );
  const isWebLayout = Platform.OS === 'web';
  const isTabletLandscapeWebLayout = isWebLayout && matchStageViewportMode.isTabletLandscape;
  const viewportHorizontalPadding = resolveMatchStageViewportHorizontalPadding({
    isTabletLandscape: isTabletLandscapeWebLayout,
    viewportWidth,
  });
  const stageContentWidth = Math.min(Math.max(viewportWidth - viewportHorizontalPadding * 2, 0), urTheme.layout.stage.maxWidth);
  const tabletPortraitTuning = useMemo(
    () => resolveMatchStageTabletPortraitTuning(matchStageViewportMode.isTabletPortrait),
    [matchStageViewportMode.isTabletPortrait],
  );
  const useSideColumns = matchStageViewportMode.useSideColumns;
  const isMobileLayout = matchStageViewportMode.useMobileLayout;
  const isPhoneLandscape = matchStageViewportMode.isPhoneLandscape;
  const isMobileWebLayout = isWebLayout && isMobileLayout;
  const showMobileWebStatusInfoButton = isMobileWebLayout && Boolean(onlineMatchStatusPillText);
  const showInlineMatchStatusPopover = showMobileWebStatusInfoButton && showMatchStatusInfo;
  const useMobileSideReserveRails = matchStageViewportMode.useMobileSideReserveRails;
  const useTraylessMobileWebReserveRails = isMobileWebLayout && useMobileSideReserveRails;
  const showWebSideDiceVisual = Platform.OS === 'web' && useSideColumns;
  const reserveTrayScale = resolveMatchStageReserveTrayScale({
    defaultTrayScale: tabletPortraitTuning.trayScale,
    isTabletLandscape: isTabletLandscapeWebLayout,
  });
  const boardClusterGap = useSideColumns || useMobileSideReserveRails ? urTheme.spacing.xs : urTheme.spacing.sm;
  const mobileBoardRowInset = resolveMobileBoardRowInset({
    isMobileWebLayout,
    useMobileSideReserveRails,
    viewportWidth,
  });
  const mobileBoardViewportSafetyInsets = resolveMobileBoardViewportSafetyInsets({
    isMobileLayout,
    isMobileWebLayout,
    viewportHeight,
    viewportWidth,
  });
  const sideColumnWidth = isPhoneLandscape
    ? Math.max(150, Math.floor((stageContentWidth - viewportHeight * 0.45) / 2) - PHONE_LANDSCAPE_RAIL_WIDTH - boardClusterGap * 2)
    : useSideColumns
    ? resolveMatchStageSideColumnWidth({
      isTabletLandscape: matchStageViewportMode.isTabletLandscape,
      stageContentWidth,
      viewportWidth,
    })
    : 0;
  const mobileReserveColumnWidth = useMobileSideReserveRails
    ? useTraylessMobileWebReserveRails
      ? Math.max(36, Math.min(48, Math.round(stageContentWidth * 0.1)))
      : Math.max(
        tabletPortraitTuning.reserveColumnMinWidth,
        Math.min(
          tabletPortraitTuning.reserveColumnMaxWidth,
          Math.round(stageContentWidth * tabletPortraitTuning.reserveColumnWidthRatio),
        ),
      )
    : 0;
  const mobileWebBoardTrayAlignmentBaseLift =
    isMobileWebLayout && useMobileSideReserveRails && !useTraylessMobileWebReserveRails
    ? Math.max(8, Math.round(mobileReserveColumnWidth))
    : 0;
  const mobileWebBoardTrayAlignmentLift =
    mobileWebBoardTrayAlignmentBaseLift + mobileBoardTrayAlignmentCorrection;
  const mobileBoardStageContentWidth = useMobileSideReserveRails
    ? Math.max(0, stageContentWidth - mobileBoardRowInset * 2)
    : stageContentWidth;
  const boardWidthLimitByLayout = useSideColumns
    ? Math.max(
      224,
      Math.min(
        urTheme.layout.boardMax,
        stageContentWidth - sideColumnWidth * 2 - boardClusterGap * 2 - mobileBoardViewportSafetyInsets.horizontal * 2,
      ),
    )
    : useMobileSideReserveRails
      ? Math.max(
        160,
        Math.min(
          urTheme.layout.boardMax,
          mobileBoardStageContentWidth -
            mobileReserveColumnWidth * 2 -
            boardClusterGap * 2 -
            mobileBoardViewportSafetyInsets.horizontal * 2,
        ),
      )
      : Math.max(
        224,
        Math.min(
          urTheme.layout.boardMax,
          stageContentWidth - 2 - mobileBoardViewportSafetyInsets.horizontal * 2,
        ),
      );

  // Must match Board.tsx base width before boardScale is applied.
  const boardBaseWidth = Math.min(Math.max(viewportWidth - urTheme.spacing.lg, 0), urTheme.layout.boardMax);
  const boardFramePadding = urTheme.spacing.sm;
  const boardInnerPadding = urTheme.spacing.xs;
  const boardGridGap = 0;
  const boardArtInsetTop = VERTICAL_BOARD_ART_INSETS.top;
  const boardArtInsetBottom = VERTICAL_BOARD_ART_INSETS.bottom;
  const boardOuterPadding = boardFramePadding * 2 + boardInnerPadding * 2;
  const verticalBoardRows = BOARD_COLS;
  const verticalBoardCols = BOARD_ROWS;
  const verticalBoardGapTotal = (verticalBoardRows - 1) * boardGridGap;
  const boardSlotWidth = boardSlotSize.width > 0 ? boardSlotSize.width : boardWidthLimitByLayout;
  const boardSlotHeight = isPhoneLandscape ? viewportHeight - urTheme.spacing.sm : boardSlotSize.height > 0 ? boardSlotSize.height : Math.max(0, viewportHeight * (useSideColumns ? 0.9 : 0.45));
  const boardWidthLimitByHeight = Math.min(
    urTheme.layout.boardMax,
    boardOuterPadding +
    (Math.max(0, boardSlotHeight - boardOuterPadding - verticalBoardGapTotal) * verticalBoardCols) /
    verticalBoardRows,
  );
  const widenedBoardLayoutTarget = Math.min(urTheme.layout.boardMax, boardWidthLimitByLayout * 1.5);
  const targetBoardWidth = Math.max(110, Math.min(widenedBoardLayoutTarget, boardWidthLimitByHeight, boardSlotWidth));
  const mobileBoardScaleBoost = isMobileLayout ? 1.28 : 1;
  const mobileBoardScaleCap = isMobileLayout ? 1.28 : 1.2;
  const baseBoardScale = Math.max(
    isPhoneLandscape ? 0 : 0.24,
    Math.min(mobileBoardScaleCap, (targetBoardWidth / Math.max(boardBaseWidth, 1)) * mobileBoardScaleBoost),
  );
  const layoutBoardScale = useMobileSideReserveRails
    ? baseBoardScale * tabletPortraitTuning.mobileSideBoardScaleMultiplier
    : baseBoardScale;
  const compactSupportUi = viewportWidth <= 1024;
  const stageGap = viewportHeight < 760 ? urTheme.spacing.xs : urTheme.spacing.sm;
  const viewportTopPadding = 0;
  const viewportBottomPadding = Math.max(insets.bottom, urTheme.spacing.xs);
  const topChromeHeight = isMobileWebLayout ? Math.round(46 * MOBILE_WEB_TOP_CHROME_SIZE_SCALE) : 36;
  const webTopChromeTopInset = Math.max(insets.top, urTheme.spacing.xs);
  const mobileTopChromeOffset = 0;
  const mobileWebTopChromeDrop = isMobileWebLayout ? Math.max(10, Math.round(topChromeHeight * 0.18)) : 0;
  const topChromeTop = isWebLayout && boardTargetFrame
    ? Math.round(
      webTopChromeTopInset +
      mobileWebTopChromeDrop +
      Math.max(0, boardTargetFrame.y - webTopChromeTopInset - topChromeHeight) / 2,
    )
    : insets.top + mobileTopChromeOffset + mobileWebTopChromeDrop;
  const topChromeBottom = topChromeTop + topChromeHeight;
  const scoreOverlayTop = topChromeBottom + urTheme.spacing.xs;
  const useInlineTopChromeLayout = isMobileLayout || isWebLayout;
  const backdropOverscan = Math.ceil(Math.max(viewportWidth, viewportHeight) * 0.025);
  const canvasTopEdgeLift = Math.max(24, Math.min(96, Math.round(viewportHeight * 0.07)));
  const supportColumnBottomInset = Math.max(viewportBottomPadding + Math.round(viewportHeight * 0.02), urTheme.spacing.sm);
  const supportColumnTopInset = Math.max(
    scoreOverlayTop + urTheme.spacing.sm,
    Math.round(viewportHeight * 0.74) - (compactSupportUi ? 188 : 244),
  );
  const measuredScoreRowHeight = Math.max(
    mobileScoreRowHeight,
    isMobileLayout ? Math.round(urTheme.spacing.md + 34) : 56,
  );
  const compactTopChromeIconSize = isMobileWebLayout ? 17 : 20;
  const webDiceVisualTopInset = showWebSideDiceVisual ? scoreOverlayTop + measuredScoreRowHeight : 0;
  const webDiceVisualSlotHeight = showWebSideDiceVisual
    ? Math.max(0, supportColumnTopInset - webDiceVisualTopInset)
    : 0;
  const webRollButtonSize = showWebSideDiceVisual
    ? isPhoneLandscape
      ? 84
      : Math.min(Math.max(Math.round(sideColumnWidth * 0.42), 88), compactSupportUi ? 104 : 112)
    : 0;
  const webHourglassSize = showWebSideDiceVisual
    ? Math.max(44, Math.round(webRollButtonSize / HOURGLASS_HEIGHT_RATIO))
    : 0;
  const webCountdownFontSize = showWebSideDiceVisual
    ? Math.max(34, Math.round(webRollButtonSize * 0.38))
    : 0;
  const webRollResultFontSize = Math.round(webCountdownFontSize * 1.69);
  const mobileWebDiceVisualFrame = useMemo(() => {
    if (useMobileSideReserveRails || !isMobileWebLayout || !boardTargetFrame) {
      return null;
    }

    const width = Math.min(216, Math.max(168, Math.round(boardTargetFrame.width * 0.72)));
    const height = Math.max(84, Math.round(width * 0.42));
    const left = Math.max(urTheme.spacing.xs, Math.round(boardTargetFrame.x - width * 0.18));
    const top = Math.round(boardTargetFrame.y + boardTargetFrame.height * 0.62 - height / 2);

    return {
      height,
      left,
      top,
      width,
    };
  }, [boardTargetFrame, isMobileWebLayout, useMobileSideReserveRails]);
  const showMobileWebDetachedDiceVisual = mobileWebDiceVisualFrame !== null;
  const mobileStatusRowHeight = Math.max(
    mobileScoreRowHeight,
    Math.round(urTheme.spacing.md + 34),
  );
  const mobileBoardVisualOffset = isMobileLayout
    ? useMobileSideReserveRails
      ? 0
      : Math.max(urTheme.spacing.md, Math.round(viewportHeight * 0.024))
    : 0;
  const mobileBoardTopGap = Math.max(2, Math.round(viewportHeight * 0.003));
  const mobileWebBoardLift = useMobileSideReserveRails
    ? Math.max(urTheme.spacing.sm, Math.round(viewportHeight * tabletPortraitTuning.boardLiftViewportRatio))
    : 0;
  const mobileHeaderLift = resolveMobileWebHeaderLift({
    boardLift: mobileWebBoardLift,
    isMobileLayout,
    isMobileWebLayout,
  });
  const mobileWebTopChromeShift = isMobileWebLayout ? Math.max(8, Math.round(topChromeHeight * 0.28)) : 0;
  const mobileWebTopChromeExtraLift = isMobileWebLayout ? Math.max(4, Math.round(topChromeHeight * 0.14)) : 0;
  const mobileScoreRowRenderLift = mobileHeaderLift + mobileWebTopChromeShift;
  const mobileTopChromeRenderLift = mobileScoreRowRenderLift + mobileWebTopChromeExtraLift;
  const mobileChromeToScoreGap = isMobileLayout
    ? Math.max(4, Math.round(viewportHeight * 0.005))
    : 0;
  const baseMobileScoreOverlayTop = isMobileLayout
    ? topChromeBottom + mobileChromeToScoreGap
    : scoreOverlayTop;
  const baseMobileBoardOffsetTop = isMobileLayout
    ? baseMobileScoreOverlayTop + mobileStatusRowHeight + mobileBoardTopGap - mobileWebBoardLift
    : 0;
  const mobileScoreRowInset = mobileBoardRowInset;
  const mobileDarkScoreNudge = isMobileLayout && !isMobileWebLayout
    ? Math.max(4, Math.round(viewportWidth * 0.012))
    : 0;
  const mobileSupportOffsetTop = isMobileLayout
    ? Math.max(urTheme.spacing.md, Math.round(viewportHeight * 0.04))
    : 0;
  const mobileLowerClusterShift = isMobileLayout
    ? useMobileSideReserveRails
      ? Math.max(urTheme.spacing.xs, Math.round(viewportHeight * 0.012))
      : Math.max(urTheme.spacing.md, Math.round(viewportHeight * 0.024))
    : 0;
  const mobileTrayDockShift = isMobileLayout
    ? Math.max(insets.bottom, urTheme.spacing.xs)
    : 0;
  const mobileSupportVisualOffset = isMobileLayout ? mobileSupportOffsetTop + mobileTrayDockShift : 0;
  const mobileTrayVisualOffset = isMobileLayout ? mobileSupportOffsetTop + mobileLowerClusterShift : 0;
  const mobileRollResultOffset = isMobileLayout
    ? useMobileSideReserveRails
      ? 0
      : Math.max(0, mobileSupportVisualOffset - urTheme.spacing.sm + mobileLowerClusterShift)
    : 0;
  const mobileBottomDockGap = isMobileLayout
    ? 0
    : 0;
  const mobileWebRollButtonArtSize = useMobileSideReserveRails
    ? Math.round(
      Math.min(
        Math.max(
          Math.round(stageContentWidth * tabletPortraitTuning.rollButtonWidthRatio),
          tabletPortraitTuning.rollButtonMinSize,
        ),
        tabletPortraitTuning.rollButtonMaxSize,
      ) * MOBILE_WEB_ROLL_BUTTON_SIZE_BOOST,
    )
    : 0;
  const mobileDiceDockWidth = useMobileSideReserveRails
    ? mobileWebRollButtonArtSize
    : Math.min(Math.max(Math.round(stageContentWidth * 0.46), 176), 248);
  const mobileReserveRailTopOffset = useTraylessMobileWebReserveRails
    ? 0
    : resolveMobileReserveRailTopOffset({
      isMobileWebLayout,
      isOnlineMatch: !isOffline,
      reserveColumnWidth: mobileReserveColumnWidth,
      useMobileSideReserveRails,
    });
  const mobileReserveRailAlignedTopOffset = useTraylessMobileWebReserveRails
    ? 0
    : mobileReserveRailTopOffset + mobileWebBoardTrayAlignmentLift;
  const mobileWebUnderBoardControlReserve =
    isMobileWebLayout && useMobileSideReserveRails
      ? mobileWebRollButtonArtSize + urTheme.spacing.sm
      : 0;
  const mobileBoardViewportHeightBudget = isMobileLayout
    ? Math.max(
      220,
      viewportHeight -
        baseMobileBoardOffsetTop -
        viewportBottomPadding -
        mobileWebUnderBoardControlReserve -
        urTheme.spacing.xs -
        mobileBoardViewportSafetyInsets.vertical,
    )
    : boardSlotHeight;
  const viewportBoardWidthLimitByHeight = Math.min(
    urTheme.layout.boardMax,
    boardOuterPadding +
      (Math.max(0, mobileBoardViewportHeightBudget - boardOuterPadding - verticalBoardGapTotal) * verticalBoardCols) /
        verticalBoardRows,
  );
  const viewportFitBoardScale = Math.max(
    0.24,
    Math.min(
      mobileBoardScaleCap,
      (viewportBoardWidthLimitByHeight / Math.max(boardBaseWidth, 1)) * mobileBoardScaleBoost,
    ),
  );
  const boardScale = resolveMatchStageBoardScale({
    isMobileLayout,
    isMobileWebLayout,
    layoutBoardScale,
    viewportFitBoardScale,
  });
  const reservePiecePixelSize = useMemo(
    () => getBoardPiecePixelSize({ viewportWidth, boardScale, orientation: 'vertical' }),
    [boardScale, viewportWidth],
  );
  const compactReservePieceScale =
    isMobileWebLayout && useMobileSideReserveRails
      ? 1
      : viewportWidth < 760
        ? 0.864
        : tabletPortraitTuning.reservePieceScale;
  const scaledReservePiecePixelSize = compactSupportUi
    ? Math.max(12, Math.round(reservePiecePixelSize * compactReservePieceScale))
    : reservePiecePixelSize;
  const mobileWebUnderBoardDiceFrame = useMemo(() => {
    if (!useMobileSideReserveRails || !boardTargetFrame) {
      return null;
    }

    const overlayWidth = mobileWebRollButtonArtSize;
    const boardColumnCenterRatio = 0.4875;
    const boardGridBottom = boardTargetFrame.y + boardTargetFrame.height * (1 - boardArtInsetBottom);
    const bottomBoundary = viewportHeight - viewportBottomPadding;
    const centeredTop = boardGridBottom + Math.max(0, bottomBoundary - boardGridBottom - overlayWidth) / 2;
    const left = Math.max(
      urTheme.spacing.xs,
      Math.min(
        Math.max(urTheme.spacing.xs, viewportWidth - overlayWidth - urTheme.spacing.xs),
        Math.round(boardTargetFrame.x + boardTargetFrame.width * boardColumnCenterRatio - overlayWidth / 2),
      ),
    );
    const top = Math.round(centeredTop);

    return {
      left,
      top,
      width: overlayWidth,
    };
  }, [
    boardArtInsetBottom,
    boardTargetFrame,
    mobileWebRollButtonArtSize,
    useMobileSideReserveRails,
    viewportBottomPadding,
    viewportHeight,
    viewportWidth,
  ]);
  const mobileBoardGapLayout = useMemo(() => {
    if (!isMobileLayout || !useMobileSideReserveRails || !boardTargetFrame) {
      return null;
    }

    return computeBoardGapControlLayout({
      boardFrame: boardTargetFrame,
    });
  }, [boardTargetFrame, isMobileLayout, useMobileSideReserveRails]);
  const mobileWebTrayColumnControlLayout = useMemo(() => {
    if (
      !isMobileWebLayout ||
      !useMobileSideReserveRails ||
      !mobileBoardGapLayout ||
      !boardTargetFrame ||
      !lightTrayFrame ||
      !darkTrayFrame
    ) {
      return null;
    }

    return computeMobileWebTrayColumnControlLayout({
      boardFrame: boardTargetFrame,
      diceRailFrame: lightTrayFrame,
      referenceLayout: mobileBoardGapLayout,
      rollRailFrame: darkTrayFrame,
    });
  }, [
    boardTargetFrame,
    darkTrayFrame,
    isMobileWebLayout,
    lightTrayFrame,
    mobileBoardGapLayout,
    useMobileSideReserveRails,
  ]);
  const useMobileWebVerticalDiceReels = mobileWebTrayColumnControlLayout !== null;
  const mobileSideControlLayout = mobileWebTrayColumnControlLayout ?? mobileBoardGapLayout;
  const mobileBoardGapControlMetrics = useMemo(() => {
    if (!mobileSideControlLayout) {
      return null;
    }

    return computeMobileBoardGapControlMetrics({
      boardGapControlScale: tabletPortraitTuning.boardGapControlScale,
      controlLayout: mobileSideControlLayout,
      reelBoxScale: MOBILE_WEB_REEL_BOX_SCALE,
      reelDiceImageScale: MOBILE_WEB_REEL_DICE_IMAGE_SCALE,
      reelRightShiftRatio: MOBILE_WEB_REEL_RIGHT_SHIFT_RATIO,
      rollButtonScale: MOBILE_WEB_ROLL_BUTTON_SCALE,
      rollButtonSizeBoost: MOBILE_WEB_ROLL_BUTTON_SIZE_BOOST,
      useMobileWebVerticalDiceReels,
    });
  }, [
    mobileSideControlLayout,
    tabletPortraitTuning.boardGapControlScale,
    useMobileWebVerticalDiceReels,
  ]);
  const showMobileBoardGapDice =
    useMobileSideReserveRails && mobileSideControlLayout !== null && mobileBoardGapControlMetrics !== null;
  const showMobileWebUnderBoardDiceOverlay =
    isWebLayout && mobileWebUnderBoardDiceFrame !== null && !showMobileBoardGapDice;
  const shouldDetachDiceVisual =
    isMatchStageExternal ||
    showWebSideDiceVisual ||
    showMobileWebDetachedDiceVisual ||
    showMobileBoardGapDice;
  const detachedDiceVisualPlacement = shouldDetachDiceVisual ? 'external' : 'embedded';

  const mobileScoreOverlayTop = baseMobileScoreOverlayTop + mobileContentVerticalShift;
  const mobileBoardOffsetTop = baseMobileBoardOffsetTop + mobileContentVerticalShift;
  const mobileBelowScoreRowTop =
    mobileScoreOverlayTop - mobileScoreRowRenderLift + measuredScoreRowHeight + urTheme.spacing.xs;
  const displayedTutorialObjectiveText =
    displayedTutorialObjectiveBanner && isMobileWebLayout
      ? balanceBannerTextAcrossTwoLines(displayedTutorialObjectiveBanner)
      : displayedTutorialObjectiveBanner;
  const showInlineTutorialObjectiveBanner = Boolean(displayedTutorialObjectiveText) && isMobileWebLayout;

  const reserveCascadeTargets = useMemo<ReserveCascadePieceTarget[]>(() => {
    const orderedLight = [...lightReserveSlots].sort((a, b) => a.index - b.index);
    const orderedDark = [...darkReserveSlots].sort((a, b) => a.index - b.index);

    return [...orderedLight, ...orderedDark].map((slot, index) => ({
      key: `${slot.color}-${slot.index}`,
      color: slot.color,
      x: slot.x,
      y: slot.y,
      size: slot.size,
      order: index,
    }));
  }, [darkReserveSlots, lightReserveSlots]);

  useEffect(() => {
    if (!isMobileLayout || !useMobileSideReserveRails) {
      setMobileContentVerticalShift((current) => (current === 0 ? current : 0));
      setHasResolvedMobileContentShift(true);
      return;
    }

    if (hasResolvedMobileContentShift || !mobileWebUnderBoardDiceFrame) {
      return;
    }

    setMobileContentVerticalShift(0);
    setHasResolvedMobileContentShift(true);
  }, [
    hasResolvedMobileContentShift,
    isMobileLayout,
    mobileWebUnderBoardDiceFrame,
    useMobileSideReserveRails,
  ]);
  useEffect(() => {
    if (!isMobileWebLayout || !useMobileSideReserveRails || useTraylessMobileWebReserveRails) {
      setMobileBoardTrayAlignmentCorrection((current) => (current === 0 ? current : 0));
      return;
    }

    setMobileBoardTrayAlignmentCorrection((current) => {
      const next = resolveMobileWebBoardTrayAlignmentCorrection({
        boardFrame: boardTargetFrame,
        currentCorrection: current,
        darkTrayFrame,
        lightTrayFrame,
      });

      return current === next ? current : next;
    });
  }, [
    boardTargetFrame,
    darkTrayFrame,
    isMobileWebLayout,
    lightTrayFrame,
    useMobileSideReserveRails,
    useTraylessMobileWebReserveRails,
  ]);
  const mobileContentShiftSettled =
    !isMobileLayout ||
    !useMobileSideReserveRails ||
    (() => {
      if (!hasResolvedMobileContentShift || mobileWebUnderBoardDiceFrame === null) {
        return false;
      }

      return true;
    })();
  const isBoardTargetFrameReady =
    boardTargetFrame !== null &&
    boardTargetFrame.width > 0 &&
    boardTargetFrame.height > 0 &&
    boardSlotSize.width > 0 &&
    boardSlotSize.height > 0 &&
    (!isMobileLayout || mobileScoreRowHeight > 0) &&
    mobileContentShiftSettled;
  const isViewportStable = Platform.OS !== 'web' || webVisualViewportSize !== null;
  const areReserveMeasurementsReady =
    lightReserveSlots.length === lightReserve &&
    darkReserveSlots.length === darkReserve;
  const matchPresentationPrereqsReady =
    isViewportStable &&
    arePresentationAssetsReady &&
    haveLoadedMatchPreferences &&
    hasBoardArtLayout &&
    areReserveMeasurementsReady;
  const fullMatchPresentationReady = matchPresentationPrereqsReady && isBoardTargetFrameReady;
  const shouldForceMatchPresentationReveal =
    hasMatchPresentationFallbackElapsed &&
    isViewportStable &&
    arePresentationAssetsReady &&
    haveLoadedMatchPreferences &&
    hasBoardArtLayout;
  const matchPresentationReady =
    SHOULD_BYPASS_CINEMATIC_INTROS ||
    fullMatchPresentationReady ||
    hasPlayedBoardDropIntro ||
    shouldForceMatchPresentationReveal;

  useEffect(() => {
    if (showMobileWebStatusInfoButton) {
      return;
    }

    setShowMatchStatusInfo(false);
  }, [showMobileWebStatusInfoButton]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !isMobileWebLayout) {
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyOverscrollBehavior = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      body.style.overscrollBehavior = previousBodyOverscrollBehavior;
    };
  }, [isMobileWebLayout]);

  useEffect(() => {
    syncBoardTargetFrame();
  }, [boardScale, mobileBoardVisualOffset, mobileScoreRowHeight, syncBoardTargetFrame]);
  useEffect(() => {
    if (SHOULD_BYPASS_CINEMATIC_INTROS || matchPresentationReady) {
      return;
    }

    const timer = setTimeout(() => {
      setHasMatchPresentationFallbackElapsed(true);
    }, MATCH_PRESENTATION_READY_FALLBACK_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [matchId, matchPresentationReady]);
  useEffect(() => {
    if (!shouldForceMatchPresentationReveal) {
      return;
    }

    setShowBoardDropIntro(false);
    setShowReserveCascadeIntro(false);
    setFrozenReserveCascadeTargets([]);
    setHasPlayedBoardDropIntro(true);
    setHasPlayedReserveCascadeIntro(true);
  }, [shouldForceMatchPresentationReveal]);

  const shouldHideReservePieces =
    !SHOULD_BYPASS_CINEMATIC_INTROS &&
    !hasPlayedReserveCascadeIntro &&
    hasMeasuredReserveTargets;
  const isTurnTimerVisible = introsComplete && !isScriptedTutorialPhase && !isBotGamePaused && botTimerEnabled;
  const isVisualTurnTimerRunning =
    isTurnTimerVisible &&
    gameState.phase !== 'ended' &&
    gameState.winner === null &&
    (isOffline
      ? true
      : hasReconnectGraceActive
        ? true
        : isOpponentReadyToPlay &&
          authoritativeTurnDeadlineMs !== null &&
          authoritativeServerTimeMs !== null &&
          authoritativeSnapshotReceivedAtMs !== null &&
          authoritativeActiveTimedPlayerColor === gameState.currentTurn &&
          authoritativeActiveTimedPhase === gameState.phase);
  const showPersistentDiceVisual = introsComplete && diceAnimationEnabled;
  const pauseAmbientEffects = isRollingVisualActive || hasActiveBoardMoveAnimation;
  const showDestinationHighlights = introsComplete && !isRollingVisualActive && gameState.rollValue !== null;
  const displayedValidMoves = useMemo(() => {
    if (isSpectatorMode) {
      return [];
    }

    if (tutorialForcedNoMove) {
      return [];
    }

    const liveDisplayedMoves = showDestinationHighlights && isOpponentReadyToPlay ? validMoves : [];

    if (
      !isScriptedTutorialPhase ||
      tutorialCoachPhase !== 'lesson_play' ||
      tutorialPendingStep?.kind !== 'MOVE'
    ) {
      return liveDisplayedMoves;
    }

    const scriptedMove = liveDisplayedMoves.find(
      (candidate) =>
        candidate.pieceId === tutorialPendingStep.pieceId &&
        candidate.fromIndex === tutorialPendingStep.fromIndex &&
        candidate.toIndex === tutorialPendingStep.toIndex,
    );

    return scriptedMove ? [scriptedMove] : [];
  }, [
    isOpponentReadyToPlay,
    isScriptedTutorialPhase,
    isSpectatorMode,
    showDestinationHighlights,
    tutorialCoachPhase,
    tutorialForcedNoMove,
    tutorialPendingStep,
    validMoves,
  ]);
  const displayedRollValue = useAuthoritativeRollDisplay
    ? gameState.rollValue ?? authoritativeRollDisplayValue ?? null
    : gameState.rollValue ?? heldRollDisplay?.value ?? null;
  const displayedRollLabel =
    tutorialForcedNoMove && displayedRollValue !== null && displayedRollValue > 0
      ? 'No Move'
      : gameState.rollValue === null
        ? useAuthoritativeRollDisplay
          ? authoritativeRollDisplayLabel ?? null
          : heldRollDisplay?.label ?? null
        : null;
  const displayedRollText = displayedRollLabel ?? (displayedRollValue !== null ? String(displayedRollValue) : null);
  const shouldJackpotGlowRollText =
    !isRollingVisualActive &&
    displayedRollLabel === null &&
    displayedRollText === JACKPOT_ROLL_VALUE;

  useEffect(() => {
    if (shouldJackpotGlowRollText) {
      void gameAudio.play('rollJackpot');
    }
  }, [shouldJackpotGlowRollText]);

  const showMobileRollResult =
    introsComplete &&
    isMobileLayout &&
    !isRollingVisualActive &&
    displayedRollValue !== null;
  const showWebRollResult = introsComplete && showWebSideDiceVisual && !isRollingVisualActive && displayedRollValue !== null;
  const showMobileWebBoardGapRollResult =
    isMobileWebLayout &&
    useMobileWebVerticalDiceReels &&
    showMobileRollResult &&
    displayedRollValue !== null;
  const showMobileWebDetachedDarkScore =
    useMobileSideReserveRails && darkTrayFrame !== null && !useTraylessMobileWebReserveRails;
  const mobileWebDetachedDarkScoreFrame = useMemo(() => {
    if (!showMobileWebDetachedDarkScore || !darkTrayFrame) {
      return null;
    }

    const overlayWidth = Math.max(
      estimateMobileWebScoreBoxWidth(viewportWidth),
      Math.round(darkTrayFrame.width),
    );

    return {
      left: Math.max(urTheme.spacing.xs, viewportWidth - mobileScoreRowInset - overlayWidth),
      top: mobileScoreOverlayTop - mobileScoreRowRenderLift,
      width: overlayWidth,
    };
  }, [
    darkTrayFrame,
    mobileScoreOverlayTop,
    mobileScoreRowInset,
    mobileScoreRowRenderLift,
    showMobileWebDetachedDarkScore,
    viewportWidth,
  ]);
  const mobileWebTrayRollResultFrame = useMemo(() => {
    if (
      !useMobileSideReserveRails ||
      !lightTrayFrame ||
      !boardTargetFrame ||
      !showMobileRollResult ||
      displayedRollValue === null
    ) {
      return null;
    }

    const resultWidth =
      displayedRollLabel !== null
        ? Math.max(104, Math.min(148, Math.round(lightTrayFrame.width * 1.36)))
        : Math.max(44, Math.min(72, Math.round(lightTrayFrame.width * 0.94)));
    const resultHeight = Math.max(36, Math.round(resultWidth * 0.84));
    const gridTop = boardTargetFrame.y + boardTargetFrame.height * boardArtInsetTop;
    const gridHeight = boardTargetFrame.height * (1 - boardArtInsetTop - boardArtInsetBottom);
    const middleColumnSixthTileIndex = 5;
    const tileCenterY =
      gridTop + (getVerticalBoardDisplayRowCenterRatio(middleColumnSixthTileIndex) * gridHeight) / verticalBoardRows;
    const left = Math.max(
      urTheme.spacing.xs,
      Math.min(
        Math.max(urTheme.spacing.xs, viewportWidth - resultWidth - urTheme.spacing.xs),
        Math.round(lightTrayFrame.x + lightTrayFrame.width / 2 - resultWidth / 2),
      ),
    );

    return {
      height: resultHeight,
      left,
      top: Math.round(tileCenterY - resultHeight / 2),
      width: resultWidth,
    };
  }, [
    boardArtInsetBottom,
    boardArtInsetTop,
    boardTargetFrame,
    displayedRollValue,
    displayedRollLabel,
    lightTrayFrame,
    showMobileRollResult,
    useMobileSideReserveRails,
    verticalBoardRows,
    viewportWidth,
  ]);
  useEffect(() => {
    if (useMobileSideReserveRails) {
      return;
    }

    setLightTrayFrame(null);
    setDarkTrayFrame(null);
  }, [useMobileSideReserveRails]);
  useEffect(() => {
    if (!fullMatchPresentationReady) return;
    if (hasPlayedBoardDropIntro || showBoardDropIntro || boardDropTargetFrame) return;
    if (!isBoardTargetFrameReady || !boardTargetFrame) return;

    const timer = setTimeout(
      () => {
        captureBoardDropTargetFrame();
      },
      isMobileLayout ? 120 : 0,
    );

    return () => {
      clearTimeout(timer);
    };
  }, [
    boardDropTargetFrame,
    boardTargetFrame,
    captureBoardDropTargetFrame,
    fullMatchPresentationReady,
    hasPlayedBoardDropIntro,
    isMobileLayout,
    isBoardTargetFrameReady,
    showBoardDropIntro,
  ]);
  useEffect(() => {
    if (!matchPresentationPrereqsReady || shouldForceMatchPresentationReveal) {
      return;
    }

    if (hasPlayedBoardDropIntro || showBoardDropIntro || isBoardTargetFrameReady) {
      return;
    }

    const timer = setTimeout(() => {
      setHasPlayedBoardDropIntro(true);
    }, BOARD_INTRO_FALLBACK_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [
    hasPlayedBoardDropIntro,
    isBoardTargetFrameReady,
    matchPresentationPrereqsReady,
    shouldForceMatchPresentationReveal,
    showBoardDropIntro,
  ]);
  useEffect(() => {
    if (!matchPresentationPrereqsReady || shouldForceMatchPresentationReveal) return;
    if (!hasPlayedBoardDropIntro) return;
    if (hasPlayedReserveCascadeIntro || showReserveCascadeIntro) return;
    if (reserveCascadeTargets.length === 0) return;
    if (lightReserveSlots.length !== lightReserve) return;
    if (darkReserveSlots.length !== darkReserve) return;

    setFrozenReserveCascadeTargets(reserveCascadeTargets.map((target) => ({ ...target })));
    setShowReserveCascadeIntro(true);
  }, [
    darkReserve,
    darkReserveSlots.length,
    hasPlayedBoardDropIntro,
    hasPlayedReserveCascadeIntro,
    lightReserve,
    lightReserveSlots.length,
    matchPresentationPrereqsReady,
    reserveCascadeTargets.length,
    shouldForceMatchPresentationReveal,
    showReserveCascadeIntro,
    reserveCascadeTargets,
  ]);

  const liveBoard = (
    <View
      ref={boardMeasureRef}
      collapsable={false}
      onLayout={syncBoardTargetFrame}
      style={[
        styles.liveBoardMeasure,
        isMobileLayout && {
          transform: [
            { translateY: mobileBoardVisualOffset },
            ...(royalRoadPage ? [{ scale: ROYAL_ROAD_BOARD_SCALE }] : []),
          ],
          transformOrigin: 'top',
        },
      ]}
    >
      <View
        style={[
          styles.liveBoardWrap,
          !SHOULD_BYPASS_CINEMATIC_INTROS && !hasPlayedBoardDropIntro && styles.liveBoardHidden,
        ]}
      >
        <Board
          autoMoveHintEnabled={moveHintEnabled}
          showRailHints
          highlightMode="theatrical"
          validMovesOverride={displayedValidMoves}
          playerColorOverride={isOfflineLocalPvPMatch ? gameState.currentTurn : undefined}
          cosmeticPlayerColor={cosmeticPlayerColor}
          onMakeMoveOverride={handleBoardMove}
          highlightedPieceId={highlightedOpponentPiece?.pieceId ?? null}
          highlightedPieceColor={highlightedOpponentPiece?.color ?? null}
          onHighlightedPieceSettled={settleHighlightedOpponentPiece}
          onSelectedPieceChange={handleSelectedPieceChange}
          onInteraction={resumeAnnouncementCuesFromInteraction}
          allowInteraction={!isSpectatorMode && isOnlineInteractionReady}
          freezeMotion={shouldFreezeForfeitMotion}
          onAnimatedMoveStateChange={handleBoardAnimatedMoveStateChange}
          pathGuide={royalRoadPage?.guide ?? null}
          boardScale={boardScale}
          orientation="vertical"
          onBoardImageLayout={handleLiveBoardImageLayout}
        />
      </View>
    </View>
  );

  const boardIntroContent = (
    <Board
      autoMoveHintEnabled={moveHintEnabled}
      showRailHints
      highlightMode="theatrical"
      validMovesOverride={displayedValidMoves}
      playerColorOverride={isOfflineLocalPvPMatch ? gameState.currentTurn : undefined}
      cosmeticPlayerColor={cosmeticPlayerColor}
      highlightedPieceId={highlightedOpponentPiece?.pieceId ?? null}
      highlightedPieceColor={highlightedOpponentPiece?.color ?? null}
      onHighlightedPieceSettled={settleHighlightedOpponentPiece}
      boardScale={boardScale}
      orientation="vertical"
      allowInteraction={false}
      freezeMotion={shouldFreezeForfeitMotion}
    />
  );

  const emojiControlsDisabled =
    emojiReactionsRemaining <= 0 || !shouldShowEmojiControls || !isOnlineInteractionReady;
  const shouldStackEmojiAboveRoll = isMobileWebLayout && !isOffline && useMobileSideReserveRails;
  const renderEmojiReactionControl = (
    style?: StyleProp<ViewStyle>,
    compact = compactSupportUi,
    buttonWidth = emojiReactionTriggerWidth ?? undefined,
  ) => {
    if (!shouldShowEmojiControls) {
      return null;
    }

    return (
      <EmojiReactionMenu
        compact={compact}
        disabled={emojiControlsDisabled}
        menuVisible={showEmojiReactionMenu}
        onSelect={(emoji) => {
          void sendEmojiReaction(emoji);
        }}
        onToggle={handleToggleEmojiReactionMenu}
        options={emojiReactionOptions}
        remainingCount={emojiReactionsRemaining}
        testID="emoji-reaction-control"
        buttonWidth={buttonWidth}
        style={style}
      />
    );
  };
  const renderRollActionStack = ({
    buttonWidth = emojiReactionTriggerWidth ?? undefined,
    compact = compactSupportUi,
    rollControl,
  }: {
    buttonWidth?: number;
    compact?: boolean;
    rollControl: React.ReactNode;
  }) => {
    const emojiControl = renderEmojiReactionControl(
      shouldStackEmojiAboveRoll ? styles.diceReactionControlAbove : styles.diceReactionControlBelow,
      compact,
      buttonWidth,
    );

    return (
      <View
        testID={shouldStackEmojiAboveRoll ? 'mobile-web-roll-action-stack' : undefined}
        style={styles.rollActionStack}
      >
        {shouldStackEmojiAboveRoll ? (
          <>
            {emojiControl}
            {rollControl}
          </>
        ) : (
          <>
            {rollControl}
            {emojiControl}
          </>
        )}
      </View>
    );
  };
  const renderWideDiceButton = () => (
    <Dice
      animationDurationMs={diceAnimationDurationMs}
      value={displayedRollValue}
      resultLabel={displayedRollLabel}
      rolling={isRollingVisualActive}
      onRoll={handleRoll}
      onResultShown={handleRollResultShown}
      canRoll={introsComplete && canRoll}
      pressedIn={introsComplete ? isRollButtonPressedIn : false}
      mode="stage"
      compact={compactSupportUi}
      showNumericResult={false}
      showStatusCopy={introsComplete}
      showVisual={false}
      visualPlacement={detachedDiceVisualPlacement}
      artSize={webRollButtonSize}
      onMeasuredWidth={handleRollButtonMeasuredWidth}
    />
  );
  const renderLandscapeRail = (color: PlayerColor) => (
    <View style={{ width: PHONE_LANDSCAPE_RAIL_WIDTH, paddingTop: 48 }}>
      <PieceRail
        label={color === 'light' ? 'Light Reserve' : 'Dark Reserve'}
        color={color}
        cosmeticPlayerColor={cosmeticPlayerColor}
        tokenVariant={color}
        orientation="vertical"
        showTrayArt={false}
        piecePixelSize={Math.min(36, reservePiecePixelSize)}
        reserveCount={color === 'light' ? lightReserve : darkReserve}
        totalCount={pieceCountPerSide}
        active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === color}
        hideReservePieces={shouldHideReservePieces}
        onReserveSlotsLayout={color === 'light' ? setLightReserveSlots : setDarkReserveSlots}
      />
    </View>
  );
  const renderTutorialObjectiveBanner = ({
    inline = false,
    style,
  }: {
    inline?: boolean;
    style?: StyleProp<ViewStyle>;
  } = {}) => {
    if (!displayedTutorialObjectiveText) {
      return null;
    }

    return (
      <View
        pointerEvents="none"
        testID="tutorial-objective-banner"
        style={[
          styles.tutorialObjectiveBanner,
          isMobileWebLayout && styles.tutorialObjectiveBannerMobileWeb,
          inline && styles.tutorialObjectiveBannerInlineMobileWeb,
          style,
        ]}
      >
        <Text
          numberOfLines={isMobileWebLayout ? 2 : undefined}
          testID="tutorial-objective-banner-text"
          style={[
            styles.tutorialObjectiveText,
            isMobileWebLayout && styles.tutorialObjectiveTextMobileWeb,
            inline && styles.tutorialObjectiveTextInlineMobileWeb,
          ]}
        >
          {displayedTutorialObjectiveText}
        </Text>
      </View>
    );
  };

  if (!SHOULD_BYPASS_CINEMATIC_INTROS && !arePresentationAssetsReady) {
    return (
      <View
        style={[
          styles.screen,
          styles.assetLoadingScreen,
          Platform.OS === 'web'
            ? {
              height: viewportHeight,
              maxHeight: viewportHeight,
              overflow: 'hidden',
            }
            : null,
        ]}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator color={urTheme.colors.cedar} size="small" />
      </View>
    );
  }

  if (shouldWaitForRouteMatchConfig) {
    return (
      <View
        style={[
          styles.screen,
          styles.assetLoadingScreen,
          Platform.OS === 'web'
            ? {
              height: viewportHeight,
              maxHeight: viewportHeight,
              overflow: 'hidden',
            }
            : null,
        ]}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator color={urTheme.colors.cedar} size="small" />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.screen,
        isWebLayout
          ? {
            height: viewportHeight,
            maxHeight: viewportHeight,
            overflow: 'hidden',
          }
          : null,
      ]}
    >
      <Stack.Screen options={{ headerShown: false }} />

      <View pointerEvents="none" style={styles.backdropLayer}>
        <Image
          source={UR_BG_IMAGE}
          resizeMode="cover"
          style={[
            styles.backdropImage,
            {
              left: -backdropOverscan - insets.left,
              width: viewportWidth + backdropOverscan * 2 + insets.left + insets.right,
              top: -backdropOverscan - canvasTopEdgeLift - insets.top,
              height: viewportHeight + backdropOverscan * 2 + canvasTopEdgeLift + insets.top + insets.bottom,
            },
          ]}
        />
      </View>

      <View
        pointerEvents={matchPresentationReady ? 'auto' : 'none'}
        style={[styles.presentationLayer, !matchPresentationReady && styles.presentationLayerHidden]}
      >
        {matchPresentationReady ? (
          <AmbientBackgroundEffects
            width={viewportWidth}
            height={viewportHeight}
            centerSafeZone={boardTargetFrame}
            bugEnabled={bugAnimationEnabled}
            dustEnabled={MATCH_AMBIENT_EFFECTS.dustEnabled}
            leafEnabled={MATCH_AMBIENT_EFFECTS.leafEnabled}
            maxVisibleBugs={MATCH_AMBIENT_EFFECTS.maxVisibleBugs}
            maxVisibleLeaves={MATCH_AMBIENT_EFFECTS.maxVisibleLeaves}
            paused={pauseAmbientEffects}
            style={styles.ambientLayer}
          />
        ) : null}

      {floatingReactions.length > 0 ? (
        <FloatingEmojiReactions onComplete={removeFloatingReaction} reactions={floatingReactions} />
      ) : null}

      {introsComplete && isMatchStageExternal && diceAnimationEnabled ? (
        <MatchDiceRollStage
          boardFrame={boardTargetFrame}
          canRoll={introsComplete && canRoll}
          compact={compactSupportUi}
          durationMs={diceAnimationDurationMs}
          onResultShown={handleRollResultShown}
          rollValue={displayedRollValue}
          rolling={isRollingVisualActive}
          viewportHeight={viewportHeight}
          viewportWidth={viewportWidth}
          visible={showPersistentDiceVisual}
        />
      ) : null}
      {introsComplete && showMobileWebDetachedDiceVisual && mobileWebDiceVisualFrame ? (
        <View
          pointerEvents="none"
          style={[
            styles.mobileWebDiceVisualOverlay,
            {
              left: mobileWebDiceVisualFrame.left,
              top: mobileWebDiceVisualFrame.top,
              width: mobileWebDiceVisualFrame.width,
              height: mobileWebDiceVisualFrame.height,
            },
          ]}
        >
          <DiceStageVisual
            animationDurationMs={diceAnimationDurationMs}
            value={displayedRollValue}
            rolling={isRollingVisualActive}
            canRoll={introsComplete && canRoll}
            compact
            onResultShown={handleRollResultShown}
            visible={showPersistentDiceVisual}
          />
        </View>
      ) : null}
      {useMobileSideReserveRails && showMobileWebUnderBoardDiceOverlay && mobileWebUnderBoardDiceFrame ? (
        <View
          style={[
            styles.mobileWebUnderBoardDiceOverlay,
            {
              left: mobileWebUnderBoardDiceFrame.left,
              top: mobileWebUnderBoardDiceFrame.top,
              width: mobileWebUnderBoardDiceFrame.width,
            },
          ]}
        >
          <View style={styles.mobileDiceRow}>
            <View style={styles.mobileDiceWrap}>
              {renderRollActionStack({
                buttonWidth: mobileWebRollButtonArtSize,
                compact: true,
                rollControl: (
                  <Dice
                    animationDurationMs={diceAnimationDurationMs}
                    value={displayedRollValue}
                    resultLabel={displayedRollLabel}
                    rolling={isRollingVisualActive}
                    onRoll={handleRoll}
                    onResultShown={handleRollResultShown}
                    canRoll={introsComplete && canRoll}
                    pressedIn={introsComplete ? isRollButtonPressedIn : false}
                    mode="stage"
                    compact={compactSupportUi}
                    showNumericResult={false}
                    showStatusCopy={introsComplete}
                    showVisual={false}
                    visualPlacement={detachedDiceVisualPlacement}
                    artSize={mobileWebRollButtonArtSize}
                    onMeasuredWidth={handleRollButtonMeasuredWidth}
                  />
                ),
              })}
            </View>
          </View>
        </View>
      ) : null}
      {showMobileWebDetachedDarkScore && mobileWebDetachedDarkScoreFrame ? (
        <View
          pointerEvents="none"
          style={[
            styles.mobileWebTrayAlignedOverlay,
            {
              left: mobileWebDetachedDarkScoreFrame.left,
              top: mobileWebDetachedDarkScoreFrame.top,
              width: mobileWebDetachedDarkScoreFrame.width,
            },
          ]}
        >
          <EdgeScore
            side="dark"
            title={scoreTitles.dark}
            rankTitle={scoreRankTitles.dark}
            score={gameState.dark.finishedCount}
            maxScore={pieceCountPerSide}
            active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
            align="right"
          />
        </View>
      ) : null}
      {mobileWebTrayRollResultFrame && !showMobileWebBoardGapRollResult ? (
        <View
          pointerEvents="none"
          style={[
            styles.mobileWebTrayAlignedOverlay,
            {
              left: mobileWebTrayRollResultFrame.left,
              top: mobileWebTrayRollResultFrame.top,
              width: mobileWebTrayRollResultFrame.width,
              height: mobileWebTrayRollResultFrame.height,
            },
          ]}
        >
          <JackpotRollResultText
            active={shouldJackpotGlowRollText}
            numberOfLines={1}
            style={[
              styles.mobileWebFloatingRollResultValue,
              {
                fontFamily: rollResultFontFamily,
                fontSize:
                  displayedRollLabel !== null
                    ? Math.max(18, Math.round(mobileWebTrayRollResultFrame.height * 0.5))
                    : Math.max(28, Math.round(mobileWebTrayRollResultFrame.height * 0.84)),
                lineHeight:
                  displayedRollLabel !== null
                    ? Math.max(22, Math.round(mobileWebTrayRollResultFrame.height * 0.58))
                    : Math.max(30, Math.round(mobileWebTrayRollResultFrame.height * 0.88)),
              },
            ]}
          >
            {displayedRollText ?? ''}
          </JackpotRollResultText>
        </View>
      ) : null}

      {showMobileBoardGapDice && mobileSideControlLayout && mobileBoardGapControlMetrics ? (
        <View
          pointerEvents="none"
          style={[
            styles.mobileBoardGapOverlay,
            {
              left: mobileSideControlLayout.diceFrame.x,
              top: mobileSideControlLayout.diceFrame.y,
              width: mobileSideControlLayout.diceFrame.width,
              height: mobileSideControlLayout.diceFrame.height,
            },
          ]}
        >
          <View
            style={[
              styles.mobileBoardGapDiceWrap,
              useMobileWebVerticalDiceReels && styles.mobileBoardGapDiceWrapVisible,
              useMobileWebVerticalDiceReels && {
                transform: [
                  { translateX: mobileBoardGapControlMetrics.diceOffsetX },
                  { translateY: mobileBoardGapControlMetrics.diceTranslateY },
                ],
              },
            ]}
          >
            <View
              style={[
                useMobileWebVerticalDiceReels
                  ? styles.mobileBoardGapDiceViewport
                  : styles.mobileBoardGapDiceRotator,
                {
                  width: mobileBoardGapControlMetrics.diceViewportWidth,
                  height: mobileBoardGapControlMetrics.diceViewportHeight,
                },
              ]}
            >
              <DiceStageVisual
                animationDurationMs={diceAnimationDurationMs}
                value={displayedRollValue}
                rolling={isRollingVisualActive}
                canRoll={introsComplete && canRoll}
                compact
                diceImageScale={mobileBoardGapControlMetrics.diceImageScale}
                fitToContainer
                onResultShown={handleRollResultShown}
                reelOrientation={mobileBoardGapControlMetrics.diceOrientation}
                visible={showPersistentDiceVisual}
              />
            </View>
          </View>
        </View>
      ) : null}
      {showMobileBoardGapDice && mobileSideControlLayout && mobileBoardGapControlMetrics ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.mobileBoardGapOverlay,
            {
              left: mobileSideControlLayout.rollFrame.x,
              top: mobileSideControlLayout.rollFrame.y,
              width: mobileSideControlLayout.rollFrame.width,
              height: mobileSideControlLayout.rollFrame.height,
            },
          ]}
        >
          {renderRollActionStack({
            buttonWidth: mobileBoardGapControlMetrics.rollArtSize,
            compact: true,
            rollControl: showMobileWebBoardGapRollResult ? (
              <JackpotRollResultText
                active={shouldJackpotGlowRollText}
                numberOfLines={1}
                style={[
                  styles.mobileBoardGapRollResultValue,
                  {
                    fontFamily: rollResultFontFamily,
                    fontSize:
                      displayedRollLabel !== null
                        ? Math.max(16, Math.min(24, Math.round(mobileSideControlLayout.rollFrame.width * 0.34)))
                        : Math.max(
                            24,
                            Math.min(42, Math.round(mobileSideControlLayout.rollFrame.width * 0.72)),
                          ),
                    lineHeight:
                      displayedRollLabel !== null
                        ? Math.max(20, Math.min(28, Math.round(mobileSideControlLayout.rollFrame.width * 0.42)))
                        : Math.max(
                            26,
                            Math.min(46, Math.round(mobileSideControlLayout.rollFrame.width * 0.8)),
                          ),
                  },
                ]}
              >
                {displayedRollText ?? ''}
              </JackpotRollResultText>
            ) : (
              <View
                style={{
                  transform: [{ translateY: mobileBoardGapControlMetrics.rollTranslateY }],
                }}
              >
                <Dice
                  animationDurationMs={diceAnimationDurationMs}
                  value={displayedRollValue}
                  resultLabel={displayedRollLabel}
                  rolling={isRollingVisualActive}
                  onRoll={handleRoll}
                  onResultShown={handleRollResultShown}
                  canRoll={introsComplete && canRoll}
                  pressedIn={introsComplete ? isRollButtonPressedIn : false}
                  mode="stage"
                  compact
                  showNumericResult={false}
                  showStatusCopy={false}
                  showVisual={false}
                  visualPlacement="external"
                  artSize={mobileBoardGapControlMetrics.rollArtSize}
                  onMeasuredWidth={handleRollButtonMeasuredWidth}
                />
              </View>
            ),
          })}
        </View>
      ) : null}

      <View
        // The header lies over the top row of the board on short screens, so only its buttons take taps.
        pointerEvents="box-none"
        style={[
          styles.topChrome,
          useInlineTopChromeLayout && styles.topChromeMobile,
          isMobileWebLayout && styles.topChromeCompact,
          { top: topChromeTop - mobileTopChromeRenderLift },
        ]}
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.topChromeLeft,
            useInlineTopChromeLayout && styles.topChromeLeftMobile,
            isMobileWebLayout && styles.topChromeLeftCompact,
          ]}
        >
          {canUseTopExit ? (
            <SketchButton
              label="Back"
              accessibilityLabel="Back"
              onPress={handleExit}
              iconName="arrow-back"
              sizeScale={isMobileWebLayout ? MOBILE_WEB_TOP_CHROME_SIZE_SCALE : 1}
              style={styles.topChromeBackButton}
            />
          ) : (
            <View
              style={[
                styles.topChromeBackButtonSpacer,
                isMobileWebLayout && styles.topChromeBackButtonSpacerCompact,
                styles.topChromeExitSpacer,
              ]}
            />
          )}
          <View pointerEvents="none" style={[styles.topChromeTitleStack, useInlineTopChromeLayout && styles.topChromeTitleStackMobile]}>
            <Text
              numberOfLines={1}
              style={[
                styles.topChromeTitle,
                matchTitle ? styles.topChromeTitlePlate : null,
                (isMobileLayout || isWebLayout) && styles.topChromeTitleMobile,
                useInlineTopChromeLayout && styles.topChromeTitleInlineMobile,
                isMobileWebLayout && styles.topChromeTitleCompact,
              ]}
            >
              {matchTitle}
            </Text>
          </View>
        </View>

        <View style={[styles.topChromeRight, isMobileLayout && styles.topChromeRightMobile]}>
          <SketchButton
            label=""
            accessibilityLabel="Open match menu"
            onPress={() => {
              resumeAnnouncementCuesFromInteraction();
              setShowMatchStatusInfo(false);
              setShowTopMenu((current) => !current);
            }}
            iconName="more-vert"
            iconSize={compactTopChromeIconSize}
            iconOnly
            sizeScale={isMobileWebLayout ? MOBILE_WEB_TOP_CHROME_SIZE_SCALE : 1}
            style={[
              styles.topChromeMenuButton,
              isMobileWebLayout && styles.topChromeMenuButtonCompact,
            ]}
          />

          {showTopMenu && (
            <View style={styles.topMenu}>
              {normalizedMatchNumber ? (
                <View style={[styles.topMenuItem, styles.topMenuInfoItem]}>
                  <MaterialIcons name="info-outline" size={18} color={TOP_CHROME_ACCENT} />
                  <View style={styles.topMenuInfoCopy}>
                    <Text style={styles.topMenuInfoLabel}>Game Number</Text>
                    <Text numberOfLines={1} style={styles.topMenuInfoValue}>
                      #{normalizedMatchNumber}
                    </Text>
                  </View>
                </View>
              ) : null}
              {isPrivateMatchHost && privateMatchCode ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Copy private game code"
                  onPress={() => {
                    resumeAnnouncementCuesFromInteraction();
                    void handleCopyPrivateCode();
                    setShowTopMenu(false);
                  }}
                  style={({ pressed }) => [styles.topMenuItem, pressed && styles.topMenuItemPressed]}
                >
                  <MaterialIcons name="content-copy" size={18} color={TOP_CHROME_ACCENT} />
                  <Text style={styles.topMenuLabel}>Copy Code</Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Show the rules"
                onPress={() => {
                  resumeAnnouncementCuesFromInteraction();
                  setShowTopMenu(false);
                  setShowMatchStatusInfo(false);
                  setShowRules(true);
                }}
                style={({ pressed }) => [styles.topMenuItem, pressed && styles.topMenuItemPressed]}
              >
                <MaterialIcons name="menu-book" size={18} color={TOP_CHROME_ACCENT} />
                <Text style={styles.topMenuLabel}>Rules</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send feedback"
                onPress={() => {
                  resumeAnnouncementCuesFromInteraction()
                  setShowTopMenu(false)
                  setShowMatchStatusInfo(false)
                  setShowFeedbackComposer(true)
                }}
                style={({ pressed }) => [styles.topMenuItem, pressed && styles.topMenuItemPressed]}
              >
                <MaterialIcons name="flag" size={18} color={TOP_CHROME_ACCENT} />
                <Text style={styles.topMenuLabel}>Send Feedback</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open audio settings"
                onPress={() => {
                  resumeAnnouncementCuesFromInteraction();
                  setShowTopMenu(false);
                  setShowAudioSettings(true);
                }}
                style={({ pressed }) => [styles.topMenuItem, pressed && styles.topMenuItemPressed]}
              >
                <MaterialIcons name="settings" size={18} color={TOP_CHROME_ACCENT} />
                <Text style={styles.topMenuLabel}>Settings</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {(showTopMenu || showInlineMatchStatusPopover) ? (
        <Pressable
          style={styles.topMenuScrim}
          onPress={() => {
            setShowTopMenu(false);
            setShowMatchStatusInfo(false);
          }}
        />
      ) : null}
      {showInlineMatchStatusPopover ? (
        <View
          testID="mobile-match-status-popover"
          style={[
            styles.mobileMatchStatusPopover,
            isPrivateMatch ? styles.onlineStatusPillPrivate : null,
            isTournamentMatch ? styles.onlineStatusPillTournament : null,
            !isPrivateMatch && hasOpponentJoined ? styles.onlineStatusPillReady : null,
            {
              top: mobileScoreOverlayTop - mobileScoreRowRenderLift + measuredScoreRowHeight + urTheme.spacing.xs,
              left: mobileScoreRowInset,
              right: mobileScoreRowInset,
            },
          ]}
        >
          <Text style={styles.mobileMatchStatusPopoverText}>{onlineMatchStatusPillText}</Text>
        </View>
      ) : null}

      <View
        style={[
          styles.stageViewport,
          {
            paddingHorizontal: viewportHorizontalPadding,
            paddingTop: viewportTopPadding,
            paddingBottom: viewportBottomPadding,
          },
        ]}
      >
        <View style={[styles.stageWrap, { gap: stageGap }]}>
          {onlineMatchStatusPillText && !showMobileWebStatusInfoButton ? (
            <View
              pointerEvents="none"
              testID="online-match-status-pill"
              style={[
                styles.onlineStatusPill,
                isMobileWebLayout && styles.mobileFloatingTopBanner,
                isPrivateMatch ? styles.onlineStatusPillPrivate : null,
                isTournamentMatch ? styles.onlineStatusPillTournament : null,
                !isPrivateMatch && hasOpponentJoined ? styles.onlineStatusPillReady : null,
                isMobileWebLayout
                  ? {
                    top: mobileBelowScoreRowTop,
                    left: mobileScoreRowInset,
                    right: mobileScoreRowInset,
                  }
                  : null,
              ]}
            >
              <Text numberOfLines={1} style={styles.onlineStatusPillText}>
                {onlineMatchStatusPillText}
              </Text>
            </View>
          ) : null}
          {reconnectGraceBannerText ? (
            <View pointerEvents="none" testID="reconnect-grace-banner" style={styles.reconnectGraceBanner}>
              <Text style={styles.reconnectGraceBannerText}>{reconnectGraceBannerText}</Text>
            </View>
          ) : null}
          {displayedTutorialObjectiveText && !showInlineTutorialObjectiveBanner
            ? renderTutorialObjectiveBanner({
              style: isMobileWebLayout
                ? [
                  styles.mobileFloatingTopBanner,
                  {
                    top: mobileBelowScoreRowTop,
                    left: mobileScoreRowInset,
                    right: mobileScoreRowInset,
                  },
                ]
                : isPhoneLandscape
                  ? [styles.landscapeObjectiveBanner, { maxWidth: sideColumnWidth - 6 }]
                  : undefined,
            })
            : null}
          <View
            pointerEvents={showMobileWebStatusInfoButton ? 'box-none' : 'none'}
            style={[
              styles.scoreRow,
              styles.scoreRowOverlay,
              isMobileLayout && isTurnTimerVisible && styles.mobileScoreRow,
              { top: mobileScoreOverlayTop - mobileScoreRowRenderLift },
              isMobileLayout && styles.scoreRowOverlayMobile,
              isMobileLayout && { left: mobileScoreRowInset, right: mobileScoreRowInset },
            ]}
            onLayout={(event) => {
              const nextHeight = Math.round(event.nativeEvent.layout.height);
              setMobileScoreRowHeight((current) => (current === nextHeight ? current : nextHeight));
            }}
          >
            <View pointerEvents="none" style={styles.scoreIndicatorSlot}>
              <EdgeScore
                side="light"
                title={scoreTitles.light}
                rankTitle={scoreRankTitles.light}
                score={gameState.light.finishedCount}
                maxScore={pieceCountPerSide}
                active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'light'}
              />
            </View>
            {showInlineTutorialObjectiveBanner ? (
              <View pointerEvents="none" testID="score-row-center-slot" style={styles.scoreCenterSlot}>
                {renderTutorialObjectiveBanner({ inline: true })}
              </View>
            ) : null}
            {!showInlineTutorialObjectiveBanner && isMobileLayout && isTurnTimerVisible ? (
              <View
                pointerEvents={showMobileWebStatusInfoButton ? 'box-none' : 'none'}
                style={styles.scoreTimerSlot}
              >
                <View style={styles.scoreTimerCluster}>
                  <GameStageHUD
                    isMyTurn={isMyTurn}
                    canRoll={canRoll}
                    phase={gameState.phase}
                    compact
                    layout="inline"
                    timerDurationMs={resolvedTurnTimerDurationMs}
                    timerRemainingMs={resolvedTurnTimerRemainingMs}
                    timerIsRunning={isVisualTurnTimerRunning}
                    timerKey={resolvedTurnTimerKey}
                    timerWarningThreshold={VISUAL_TURN_TIMER_WARNING_THRESHOLD}
                    timerSize={30}
                  />
                  {showMobileWebStatusInfoButton ? (
                    <Pressable
                      testID="mobile-match-status-button"
                      accessibilityRole="button"
                      accessibilityLabel="Show match status"
                      onPress={() => {
                        resumeAnnouncementCuesFromInteraction();
                        setShowTopMenu(false);
                        setShowMatchStatusInfo((current) => !current);
                      }}
                      style={({ pressed }) => [
                        styles.scoreInfoButton,
                        pressed && styles.scoreInfoButtonPressed,
                      ]}
                    >
                      <MaterialIcons name="info-outline" size={15} color={urTheme.colors.ivory} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}
            {showMobileWebStatusInfoButton && !(isMobileLayout && isTurnTimerVisible) ? (
              <Pressable
                testID="mobile-match-status-button"
                accessibilityRole="button"
                accessibilityLabel="Show match status"
                onPress={() => {
                  resumeAnnouncementCuesFromInteraction();
                  setShowTopMenu(false);
                  setShowMatchStatusInfo((current) => !current);
                }}
                style={({ pressed }) => [
                  styles.scoreInfoButton,
                  pressed && styles.scoreInfoButtonPressed,
                ]}
              >
                <MaterialIcons name="info-outline" size={15} color={urTheme.colors.ivory} />
              </Pressable>
            ) : null}
            <View pointerEvents="none" style={styles.scoreIndicatorSlot}>
              {showMobileWebDetachedDarkScore ? (
                <EdgeScore
                  side="dark"
                  title={scoreTitles.dark}
                  rankTitle={scoreRankTitles.dark}
                  score={gameState.dark.finishedCount}
                  maxScore={pieceCountPerSide}
                  active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
                  align="right"
                  style={[
                    isMobileLayout && isTurnTimerVisible ? { marginRight: mobileDarkScoreNudge } : undefined,
                    styles.mobileDetachedScoreGhost,
                  ]}
                />
              ) : (
                <EdgeScore
                  side="dark"
                  title={scoreTitles.dark}
                  rankTitle={scoreRankTitles.dark}
                  score={gameState.dark.finishedCount}
                  maxScore={pieceCountPerSide}
                  active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
                  align="right"
                  style={isMobileLayout && isTurnTimerVisible ? { marginRight: mobileDarkScoreNudge } : undefined}
                />
              )}
            </View>
          </View>

          {isPhoneLandscape ? (
            <View testID="phone-landscape-stage" style={[styles.boardClusterWide, { gap: boardClusterGap }]}>
              <View
                pointerEvents="none"
                style={[styles.landscapeColumn, { width: sideColumnWidth, paddingTop: webDiceVisualTopInset }]}
              >
                <JackpotRollResultText
                  active={showWebRollResult && shouldJackpotGlowRollText}
                  numberOfLines={1}
                  style={[
                    styles.webRollResultValue,
                    { fontFamily: rollResultFontFamily, fontSize: displayedRollLabel !== null ? 22 : 40, lineHeight: 52 },
                  ]}
                >
                  {showWebRollResult ? (displayedRollText ?? '') : ''}
                </JackpotRollResultText>
                {isTurnTimerVisible ? (
                  <View>
                    <GameStageHUD
                      isMyTurn={isMyTurn}
                      canRoll={canRoll}
                      phase={gameState.phase}
                      compact
                      layout="inline"
                      timerDurationMs={resolvedTurnTimerDurationMs}
                      timerRemainingMs={resolvedTurnTimerRemainingMs}
                      timerIsRunning={isVisualTurnTimerRunning}
                      timerKey={resolvedTurnTimerKey}
                      timerWarningThreshold={VISUAL_TURN_TIMER_WARNING_THRESHOLD}
                      timerSize={30}
                    />
                  </View>
                ) : null}
              </View>
              {renderLandscapeRail('light')}
              <View style={styles.boardCenterColumn}>
                <View style={[styles.boardViewport, styles.landscapeBoard]}>{liveBoard}</View>
              </View>
              {renderLandscapeRail('dark')}
              <View style={[styles.landscapeColumn, { width: sideColumnWidth, paddingTop: webDiceVisualTopInset }]}>
                <View
                  pointerEvents="none"
                  style={[
                    styles.landscapeDice,
                    { transform: [{ scale: Math.min(1, sideColumnWidth / PHONE_LANDSCAPE_DICE_WIDTH) }] },
                  ]}
                >
                  <DiceStageVisual
                    animationDurationMs={diceAnimationDurationMs}
                    value={displayedRollValue}
                    rolling={isRollingVisualActive}
                    canRoll={introsComplete && canRoll}
                    compact
                    fitToContainer
                    onResultShown={handleRollResultShown}
                    visible={showPersistentDiceVisual}
                  />
                </View>
                <View style={styles.landscapeActions}>
                  {renderWideDiceButton()}
                  {renderEmojiReactionControl(undefined, true, webRollButtonSize)}
                </View>
              </View>
            </View>
          ) : useSideColumns ? (
            <View style={[styles.boardClusterWide, { gap: boardClusterGap }]}>
              <View
                style={[
                  styles.sideColumn,
                  showWebSideDiceVisual && styles.webDiceSideColumn,
                  {
                    width: sideColumnWidth,
                    paddingTop: showWebSideDiceVisual ? webDiceVisualTopInset : supportColumnTopInset,
                    paddingBottom: supportColumnBottomInset,
                  },
                ]}
              >
                {showWebSideDiceVisual ? (
                  <View pointerEvents="none" style={[styles.webDiceVisualSlot, styles.webRollResultSlot, { height: webDiceVisualSlotHeight }]}>
                    <JackpotRollResultText
                      active={showWebRollResult && shouldJackpotGlowRollText}
                      numberOfLines={1}
                      style={[
                        styles.webRollResultValue,
                        {
                          fontFamily: rollResultFontFamily,
                          fontSize:
                            displayedRollLabel !== null
                              ? Math.max(22, Math.round(webRollResultFontSize * 0.54))
                              : webRollResultFontSize,
                          lineHeight: webRollButtonSize,
                        },
                        !showWebRollResult && styles.webRollResultValueMuted,
                      ]}
                    >
                      {showWebRollResult ? (displayedRollText ?? '') : ''}
                    </JackpotRollResultText>
                  </View>
                ) : null}
                <PieceRail
                  label="Light Reserve"
                  color="light"
                  cosmeticPlayerColor={cosmeticPlayerColor}
                  tokenVariant="light"
                  trayScale={reserveTrayScale}
                  piecePixelSize={scaledReservePiecePixelSize}
                  reserveCount={lightReserve}
                  totalCount={pieceCountPerSide}
                  active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'light'}
                  hideReservePieces={shouldHideReservePieces}
                  onReserveSlotsLayout={setLightReserveSlots}
                />
                {!showWebSideDiceVisual && isTurnTimerVisible ? (
                  <GameStageHUD
                    isMyTurn={isMyTurn}
                    canRoll={canRoll}
                    phase={gameState.phase}
                    compact={compactSupportUi}
                    timerDurationMs={resolvedTurnTimerDurationMs}
                    timerRemainingMs={resolvedTurnTimerRemainingMs}
                    timerIsRunning={isVisualTurnTimerRunning}
                    timerKey={resolvedTurnTimerKey}
                    timerWarningThreshold={VISUAL_TURN_TIMER_WARNING_THRESHOLD}
                  />
                ) : null}
                {showWebSideDiceVisual && isTurnTimerVisible ? (
                  <View style={[styles.webUnderTrayControl, { minHeight: webRollButtonSize }]}>
                    <GameStageHUD
                      isMyTurn={isMyTurn}
                      canRoll={canRoll}
                      phase={gameState.phase}
                      compact
                      layout="inline"
                      timerDurationMs={resolvedTurnTimerDurationMs}
                      timerRemainingMs={resolvedTurnTimerRemainingMs}
                      timerIsRunning={isVisualTurnTimerRunning}
                      timerKey={resolvedTurnTimerKey}
                      timerWarningThreshold={VISUAL_TURN_TIMER_WARNING_THRESHOLD}
                      timerSize={webHourglassSize}
                      countdownFontSize={webCountdownFontSize}
                      countdownLineHeight={webRollButtonSize}
                    />
                  </View>
                ) : null}
              </View>

              <View style={styles.boardCenterColumn}>
                <View
                  style={styles.boardViewport}
                  onLayout={(event) => {
                    const { width: slotWidth, height: slotHeight } = event.nativeEvent.layout;
                    setBoardSlotSize((prev) =>
                      prev.width === slotWidth && prev.height === slotHeight
                        ? prev
                        : { width: slotWidth, height: slotHeight },
                    );
                  }}
                >
                  <View style={styles.boardCard}>
                    {liveBoard}
                  </View>
                </View>
              </View>

              <View
                style={[
                  styles.sideColumn,
                  showWebSideDiceVisual && styles.webDiceSideColumn,
                  {
                    width: sideColumnWidth,
                    paddingTop: showWebSideDiceVisual ? webDiceVisualTopInset : supportColumnTopInset,
                    paddingBottom: supportColumnBottomInset,
                  },
                ]}
              >
              {showWebSideDiceVisual ? (
                <View pointerEvents="none" style={[styles.webDiceVisualSlot, { height: webDiceVisualSlotHeight }]}>
                  <DiceStageVisual
                    animationDurationMs={diceAnimationDurationMs}
                    value={displayedRollValue}
                    rolling={isRollingVisualActive}
                    canRoll={introsComplete && canRoll}
                    compact={compactSupportUi || webDiceVisualSlotHeight < 140}
                    onResultShown={handleRollResultShown}
                    visible={showPersistentDiceVisual}
                  />
                </View>
              ) : null}
                <PieceRail
                  label="Dark Reserve"
                  color="dark"
                  cosmeticPlayerColor={cosmeticPlayerColor}
                  tokenVariant="dark"
                  trayScale={reserveTrayScale}
                  piecePixelSize={scaledReservePiecePixelSize}
                  reserveCount={darkReserve}
                  totalCount={pieceCountPerSide}
                  active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
                  hideReservePieces={shouldHideReservePieces}
                  onReserveSlotsLayout={setDarkReserveSlots}
                />
                {showWebSideDiceVisual ? (
                  <View style={[styles.webUnderTrayControl, { minHeight: webRollButtonSize }]}>
                    <View style={[styles.webUnderTrayButtonWrap, styles.rollActionStack]}>
                      {renderWideDiceButton()}
                      {renderEmojiReactionControl(styles.diceReactionControlBelow, compactSupportUi, webRollButtonSize)}
                    </View>
                  </View>
                ) : (
                  <View style={styles.rollActionStack}>
                    <Dice
                      animationDurationMs={diceAnimationDurationMs}
                      value={displayedRollValue}
                      resultLabel={displayedRollLabel}
                      rolling={isRollingVisualActive}
                      onRoll={handleRoll}
                      onResultShown={handleRollResultShown}
                      canRoll={introsComplete && canRoll}
                      pressedIn={introsComplete ? isRollButtonPressedIn : false}
                      mode="stage"
                      compact={compactSupportUi}
                      showStatusCopy={introsComplete}
                      showVisual={showPersistentDiceVisual}
                      visualPlacement={detachedDiceVisualPlacement}
                      onMeasuredWidth={handleRollButtonMeasuredWidth}
                    />
                    {renderEmojiReactionControl(styles.diceReactionControlBelow)}
                  </View>
                )}
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.boardClusterMobile,
                {
                  gap: useMobileSideReserveRails ? urTheme.spacing.xs : urTheme.spacing.sm,
                  paddingTop: mobileBoardOffsetTop,
                },
              ]}
            >
              <View
                style={[
                  styles.mobileBoardStageRow,
                  useMobileSideReserveRails && { paddingHorizontal: mobileScoreRowInset },
                  useMobileSideReserveRails && { gap: boardClusterGap },
                ]}
              >
                {useMobileSideReserveRails ? (
                  <View
                    style={[
                      styles.mobileReserveSideColumn,
                      { width: mobileReserveColumnWidth, paddingTop: mobileReserveRailAlignedTopOffset },
                    ]}
                  >
                    <PieceRail
                      label="Light Reserve"
                      color="light"
                      cosmeticPlayerColor={cosmeticPlayerColor}
                      tokenVariant="light"
                      orientation="vertical"
                      showTrayArt={!useTraylessMobileWebReserveRails}
                      piecePixelSize={scaledReservePiecePixelSize}
                      trayScale={reserveTrayScale}
                      reserveCount={lightReserve}
                      totalCount={pieceCountPerSide}
                      active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'light'}
                      hideReservePieces={shouldHideReservePieces}
                      onReserveSlotsLayout={setLightReserveSlots}
                      onRailFrameLayout={handleLightTrayFrameLayout}
                    />
                  </View>
                ) : null}

                <View
                  style={styles.boardCenterColumn}
                >
                  <View
                    style={[styles.boardViewport, { maxHeight: mobileBoardViewportHeightBudget }]}
                    onLayout={(event) => {
                      const { width: slotWidth, height: slotHeight } = event.nativeEvent.layout;
                      setBoardSlotSize((prev) =>
                        prev.width === slotWidth && prev.height === slotHeight
                          ? prev
                          : { width: slotWidth, height: slotHeight },
                      );
                    }}
                  >
                    <View style={styles.boardCard}>
                      {liveBoard}
                    </View>
                  </View>
                </View>

                {useMobileSideReserveRails ? (
                  <View
                    style={[
                      styles.mobileReserveSideColumn,
                      { width: mobileReserveColumnWidth, paddingTop: mobileReserveRailAlignedTopOffset },
                    ]}
                  >
                    <PieceRail
                      label="Dark Reserve"
                      color="dark"
                      cosmeticPlayerColor={cosmeticPlayerColor}
                      tokenVariant="dark"
                      orientation="vertical"
                      showTrayArt={!useTraylessMobileWebReserveRails}
                      piecePixelSize={scaledReservePiecePixelSize}
                      trayScale={reserveTrayScale}
                      reserveCount={darkReserve}
                      totalCount={pieceCountPerSide}
                      active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
                      hideReservePieces={shouldHideReservePieces}
                      onReserveSlotsLayout={setDarkReserveSlots}
                      onRailFrameLayout={handleDarkTrayFrameLayout}
                    />
                  </View>
                ) : null}
              </View>

              {useMobileSideReserveRails && !showMobileWebUnderBoardDiceOverlay && !showMobileBoardGapDice ? (
                <View style={[styles.mobileBottomDiceDock, styles.mobileBottomDiceDockUnderBoard]}>
                  <View style={styles.mobileDiceRow}>
                    <View style={[styles.mobileDiceWrap, { width: mobileDiceDockWidth }]}>
                      {renderRollActionStack({
                        buttonWidth: mobileWebRollButtonArtSize,
                        compact: true,
                        rollControl: (
                          <Dice
                            animationDurationMs={diceAnimationDurationMs}
                            value={displayedRollValue}
                            resultLabel={displayedRollLabel}
                            rolling={isRollingVisualActive}
                            onRoll={handleRoll}
                            onResultShown={handleRollResultShown}
                            canRoll={introsComplete && canRoll}
                            pressedIn={introsComplete ? isRollButtonPressedIn : false}
                            mode="stage"
                            compact={compactSupportUi}
                            showNumericResult={false}
                            showStatusCopy={introsComplete}
                            showVisual={showPersistentDiceVisual && !showMobileWebDetachedDiceVisual}
                            visualPlacement={detachedDiceVisualPlacement}
                            artSize={mobileWebRollButtonArtSize}
                            onMeasuredWidth={handleRollButtonMeasuredWidth}
                          />
                        ),
                      })}
                    </View>
                  </View>
                </View>
              ) : !useMobileSideReserveRails ? (
                <View style={styles.mobileRollResultRow}>
                  {showMobileRollResult ? (
                    <JackpotRollResultText
                      active={shouldJackpotGlowRollText}
                      numberOfLines={1}
                      style={[
                        styles.mobileRollResultValue,
                        {
                          fontFamily: rollResultFontFamily,
                          transform: [{ translateY: mobileRollResultOffset }],
                          ...(displayedRollLabel !== null ? { fontSize: 28, lineHeight: 32 } : {}),
                        },
                      ]}
                    >
                      {displayedRollText ?? ''}
                    </JackpotRollResultText>
                  ) : null}
                </View>
              ) : null}

              {!useMobileSideReserveRails ? (
                <View
                  style={[
                    styles.mobileSupportStack,
                    {
                      transform: [{ translateY: mobileTrayVisualOffset }],
                    },
                  ]}
                >
                  <View style={styles.mobileReserveRow}>
                    <View style={styles.mobileReserveCell}>
                      <PieceRail
                        label="Light Reserve"
                        color="light"
                        cosmeticPlayerColor={cosmeticPlayerColor}
                        tokenVariant="light"
                        piecePixelSize={scaledReservePiecePixelSize}
                        reserveCount={lightReserve}
                        totalCount={pieceCountPerSide}
                        active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'light'}
                        hideReservePieces={shouldHideReservePieces}
                        onReserveSlotsLayout={setLightReserveSlots}
                      />
                    </View>

                    <View style={styles.mobileReserveCell}>
                      <PieceRail
                        label="Dark Reserve"
                        color="dark"
                        cosmeticPlayerColor={cosmeticPlayerColor}
                        tokenVariant="dark"
                        piecePixelSize={scaledReservePiecePixelSize}
                        reserveCount={darkReserve}
                        totalCount={pieceCountPerSide}
                        active={introsComplete && !shouldFreezeForfeitMotion && activeTurnColor === 'dark'}
                        hideReservePieces={shouldHideReservePieces}
                        onReserveSlotsLayout={setDarkReserveSlots}
                      />
                    </View>
                  </View>
                </View>
              ) : null}

              {!useMobileSideReserveRails ? (
                <View
                  style={[
                    styles.mobileBottomDiceDock,
                    {
                      paddingBottom: mobileBottomDockGap,
                      transform: [{ translateY: mobileLowerClusterShift }],
                    },
                  ]}
                >
                  <View style={styles.mobileDiceRow}>
                    <View style={[styles.mobileDiceWrap, { width: mobileDiceDockWidth }]}>
                      {renderRollActionStack({
                        compact: true,
                        rollControl: (
                          <Dice
                            animationDurationMs={diceAnimationDurationMs}
                            value={displayedRollValue}
                            resultLabel={displayedRollLabel}
                            rolling={isRollingVisualActive}
                            onRoll={handleRoll}
                            onResultShown={handleRollResultShown}
                            canRoll={introsComplete && canRoll}
                            pressedIn={introsComplete ? isRollButtonPressedIn : false}
                            mode="stage"
                            compact={compactSupportUi}
                            showNumericResult={false}
                            showStatusCopy={introsComplete}
                            showVisual={showPersistentDiceVisual && !showMobileWebDetachedDiceVisual}
                            visualPlacement={detachedDiceVisualPlacement}
                            onMeasuredWidth={handleRollButtonMeasuredWidth}
                          />
                        ),
                      })}
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </View>

      {showBoardDropIntro && boardDropTargetFrame && (
        <BoardDropIntro
          targetFrame={boardDropTargetFrame}
          boardContent={boardIntroContent}
          boardSource={BOARD_IMAGE_SOURCE}
          onImpactLead={() => {
            void gameAudio.play('boardImpact');
          }}
          onComplete={() => {
            setShowBoardDropIntro(false);
            setHasPlayedBoardDropIntro(true);
          }}
        />
      )}

      <ReserveCascadeIntro
        visible={showReserveCascadeIntro}
        pieceTargets={frozenReserveCascadeTargets}
        onPieceLand={(landedCount) => {
          if (landedCount % 2 === 0) return;
          void gameAudio.play('tray');
        }}
        onComplete={() => {
          setShowReserveCascadeIntro(false);
          setHasPlayedReserveCascadeIntro(true);
        }}
      />

      {introsComplete && !isScriptedTutorialPhase && !tutorialCoachVisible && gameState.winner === null ? (
        <MatchMessageBar
          text={visibleMatchMessage?.text ?? turnHint}
          side={(visibleMatchMessage?.actor ?? gameState.currentTurn) === (messageViewer ?? 'light') ? 'left' : 'right'}
          isEvent={visibleMatchMessage !== null}
          announcement={matchMessageAnnouncement}
          bottomInset={insets.bottom}
          isNarrow={isMobileLayout}
          columnWidth={isPhoneLandscape ? sideColumnWidth : undefined}
        />
      ) : null}

      {introsComplete ? (
        <MatchMomentIndicator
          cue={activeMatchCue}
          fontFamily={cueFontFamily}
          onHidden={handleMatchCueHidden}
        />
      ) : null}

      <Modal
        visible={showRulesIntroModal && Boolean(rulesIntro)}
        title={rulesIntro?.title ?? ''}
        message={rulesIntro?.message}
        actionLabel="Close"
        onAction={() => setShowRulesIntroModal(false)}
        maxWidth={isPhoneLandscape ? 720 : 520}
      />

      {CinematicXpRewardModalComponent ? (
        <CinematicXpRewardModalComponent
          visible={showCinematicXpRewardModal}
          previousTotalXp={xpRewardPresentation?.previousTotalXp ?? 0}
          newTotalXp={xpRewardPresentation?.newTotalXp ?? 0}
          onComplete={handleXpRewardPresentationComplete}
        />
      ) : null}

      <Modal
        visible={showRules}
        title="Rules"
        message={getMatchRules(gameState.matchConfig)}
        actionLabel="Back to the game"
        onAction={() => setShowRules(false)}
        maxWidth={isPhoneLandscape ? 720 : 520}
      />

      <Modal
        visible={isChoosingTimer}
        title="Play with a timer?"
        message={`With the timer on, you have ${turnTimerSeconds} seconds per turn. If time runs out, we move for you. You can change this in Settings.`}
        actionLabel="No timer"
        onAction={() => {
          void handleToggleBotTimer(false);
        }}
        secondaryActionLabel="Use the timer"
        onSecondaryAction={() => {
          void handleToggleBotTimer(true);
        }}
      />

      <Modal
        visible={shouldRenderResultModal}
        title={isTournamentMatch ? tournamentResultModalTitle : winModalTitle}
        message={isTournamentMatch ? tournamentResultModalMessage : winModalMessage}
        actionLabel={isOfflineBotMatch ? 'Play Again' : resultModalActionLabel}
        actionLoading={isTournamentResultModal && isValidatingTournamentExit}
        onAction={
          showTournamentAdvanceResolutionModal || showTournamentFallbackPendingModal
            ? undefined
            : isOfflineBotMatch
              ? () => handleOfflineBotPlayAgain()
              : handleExit
        }
        middleActionLabel={nextBotDifficulty ? getTryBotLabel(nextBotDifficulty) : undefined}
        onMiddleAction={nextBotDifficulty ? () => handleOfflineBotPlayAgain(nextBotDifficulty) : undefined}
        secondaryActionLabel={isOfflineBotMatch ? resultModalActionLabel : undefined}
        onSecondaryAction={
          isOfflineBotMatch && !showTournamentAdvanceResolutionModal && !showTournamentFallbackPendingModal
            ? handleExit
            : undefined
        }
        maxWidth={isPhoneLandscape ? 720 : 520}
      >
        {renderSharedResultSummary()}
      </Modal>

      <TournamentWaitingRoom
        visible={showTournamentWaitingRoom}
        phase={tournamentAdvanceFlow.phase}
        tournamentName={tournamentDisplayName}
        derivedRound={tournamentAdvanceFlow.derivedRound}
        statusText={tournamentAdvanceFlow.statusText}
        subtleStatusText={tournamentAdvanceFlow.subtleStatusText}
        retryMessage={tournamentAdvanceFlow.retryMessage}
        standings={tournamentAdvanceFlow.standings}
        currentStanding={tournamentAdvanceFlow.currentStanding}
        highlightOwnerId={tournamentPlayerUserId}
        finalPlacement={tournamentAdvanceFlow.finalPlacement}
        isChampion={tournamentAdvanceFlow.isChampion}
        rewardSummary={isTournamentRewardSummaryPrimary ? tournamentRewardSummary : null}
        onReturnToMainPage={handleExit}
        onLaunchNextMatch={tournamentAdvanceFlow.launchNextMatch}
      />

      <AudioSettingsModal
        visible={showAudioSettings}
        announcementCuesEnabled={announcementCuesEnabled}
        musicEnabled={musicEnabled}
        musicVolume={musicVolume}
        sfxEnabled={sfxEnabled}
        sfxVolume={sfxVolume}
        diceAnimationEnabled={diceAnimationEnabled}
        diceAnimationSpeed={diceAnimationSpeed}
        bugAnimationEnabled={bugAnimationEnabled}
        autoRollEnabled={autoRollEnabled}
        moveHintEnabled={moveHintEnabled}
        timerEnabled={botTimerEnabled}
        timerDurationSeconds={turnTimerSeconds}
        showTimerToggle
        showTimerDurationPicker={isOffline}
        timerToggleTitle={timerToggleTitle}
        timerToggleHint={timerToggleHint}
        onClose={() => setShowAudioSettings(false)}
        onToggleAnnouncementCues={(enabled) => {
          void handleToggleAnnouncementCues(enabled);
        }}
        onToggleMusic={(enabled) => {
          void handleToggleMusic(enabled);
        }}
        onSetMusicVolume={(volume) => {
          void handleSetMusicVolume(volume);
        }}
        onToggleSfx={(enabled) => {
          void handleToggleSfx(enabled);
        }}
        onSetSfxVolume={(volume) => {
          void handleSetSfxVolume(volume);
        }}
        onToggleDiceAnimation={(enabled) => {
          void handleToggleDiceAnimation(enabled);
        }}
        onSetDiceAnimationSpeed={(speed) => {
          void handleSetDiceAnimationSpeed(speed);
        }}
        onToggleBugAnimation={(enabled) => {
          void handleToggleBugAnimation(enabled);
        }}
        onToggleAutoRoll={(enabled) => {
          void handleToggleAutoRoll(enabled);
        }}
        onToggleMoveHint={(enabled) => {
          void handleToggleMoveHint(enabled);
        }}
        onSetTimerDuration={(seconds) => {
          void handleSetTurnTimerDuration(seconds);
        }}
        onToggleTimer={(enabled) => {
          void handleToggleBotTimer(enabled);
        }}
      />
      <FeedbackComposerModal
        visible={showFeedbackComposer}
        sourcePage="match"
        initialType={opponentUserId ? 'player_report' : null}
        matchContext={matchId ? { matchId } : null}
        reportedUser={
          opponentUserId
            ? {
                userId: opponentUserId,
                username: opponentFeedbackLabel ?? opponentUserId,
              }
            : null
        }
        onClose={() => setShowFeedbackComposer(false)}
      />
      <PlayTutorialCoachModal
        visible={tutorialCoachVisible}
        eyebrow={tutorialCoachEyebrow}
        title={tutorialCoachTitle}
        body={tutorialCoachBody}
        actionLabel={tutorialCoachActionLabel}
        showsBoard={royalRoadPage !== null}
        onBack={royalRoadPage && royalRoadPageIndex > 0 ? () => setRoyalRoadPageIndex(royalRoadPageIndex - 1) : undefined}
        placement={tutorialCoachPhase === 'lesson_result' ? tutorialLesson?.coachPlacement ?? 'center' : 'center'}
        onContinue={handleContinueTutorialCoach}
      />
      </View>
    </View>
  );
}

export default GameRoom;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#D9C39A',
  },
  assetLoadingScreen: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rematchCard: {
    width: '100%',
    marginTop: urTheme.spacing.sm,
    borderRadius: urTheme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(216, 232, 251, 0.18)',
    backgroundColor: 'rgba(10, 18, 27, 0.78)',
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.md,
  },
  rematchEyebrow: {
    ...urTypography.label,
    color: '#F4D9A8',
    fontSize: 12,
    marginBottom: 6,
  },
  rematchBodyText: {
    color: 'rgba(247, 229, 203, 0.92)',
    fontSize: 13,
    lineHeight: 18,
  },
  rematchCountdownText: {
    color: 'rgba(216, 232, 251, 0.82)',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 6,
  },
  rematchStatusList: {
    marginTop: urTheme.spacing.sm,
    gap: urTheme.spacing.xs,
  },
  rematchStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: urTheme.spacing.sm,
  },
  rematchButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: urTheme.spacing.sm,
  },
  rematchButton: {
    alignSelf: 'flex-start',
    marginTop: urTheme.spacing.sm,
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.sm,
    borderRadius: urTheme.radii.md,
    backgroundColor: '#B8862E',
  },
  rematchButtonDisabled: {
    opacity: 0.48,
  },
  rematchButtonPressed: {
    opacity: 0.86,
  },
  rematchButtonText: {
    ...urTypography.label,
    color: '#1A1207',
    fontSize: 12,
  },
  rematchSecondaryButton: {
    backgroundColor: 'rgba(7, 13, 20, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(216, 232, 251, 0.36)',
  },
  rematchSecondaryButtonText: {
    ...urTypography.label,
    color: 'rgba(232, 243, 255, 0.96)',
    fontSize: 12,
  },
  matchRewardsXpDisplay: {
    width: '100%',
    marginBottom: urTheme.spacing.sm,
  },
  onlineStatusPill: {
    alignSelf: 'center',
    maxWidth: '100%',
    marginTop: 4,
    marginBottom: urTheme.spacing.xs,
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.xs,
    borderRadius: urTheme.radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(170, 196, 228, 0.28)',
    backgroundColor: 'rgba(14, 24, 36, 0.82)',
    zIndex: 6,
  },
  onlineStatusPillPrivate: {
    borderColor: 'rgba(217, 164, 65, 0.36)',
    backgroundColor: 'rgba(29, 19, 12, 0.82)',
  },
  onlineStatusPillTournament: {
    borderColor: 'rgba(137, 193, 255, 0.32)',
    backgroundColor: 'rgba(9, 24, 41, 0.84)',
  },
  onlineStatusPillReady: {
    borderColor: 'rgba(126, 177, 255, 0.34)',
    backgroundColor: 'rgba(17, 35, 39, 0.84)',
  },
  onlineStatusPillText: {
    ...urTypography.label,
    color: urTheme.colors.parchment,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  reconnectGraceBanner: {
    alignSelf: 'center',
    maxWidth: 720,
    marginBottom: urTheme.spacing.sm,
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.sm,
    borderRadius: urTheme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(232, 98, 46, 0.34)',
    backgroundColor: 'rgba(47, 20, 15, 0.88)',
  },
  reconnectGraceBannerText: {
    color: 'rgba(247, 229, 203, 0.96)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  mobileMatchStatusPopover: {
    position: 'absolute',
    zIndex: 7,
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.sm,
    borderRadius: urTheme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(170, 196, 228, 0.28)',
    backgroundColor: 'rgba(14, 24, 36, 0.94)',
  },
  mobileMatchStatusPopoverText: {
    ...urTypography.label,
    color: urTheme.colors.parchment,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.35,
    textAlign: 'center',
  },
  backdropLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    backgroundColor: '#D9C39A',
  },
  presentationLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  presentationLayerHidden: {
    opacity: 0,
  },
  backdropImage: {
    position: 'absolute',
    opacity: 1,
  },
  ambientLayer: {
    zIndex: 0,
  },
  mobileWebDiceVisualOverlay: {
    position: 'absolute',
    zIndex: 4,
  },
  mobileBoardGapOverlay: {
    position: 'absolute',
    zIndex: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileBoardGapDiceWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mobileBoardGapDiceWrapVisible: {
    overflow: 'visible',
  },
  mobileBoardGapDiceRotator: {
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-90deg' }],
  },
  mobileBoardGapDiceViewport: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileWebUnderBoardDiceOverlay: {
    position: 'absolute',
    zIndex: 5,
  },
  mobileFloatingTopBanner: {
    position: 'absolute',
    marginTop: 0,
    marginBottom: 0,
  },
  stageViewport: {
    flex: 1,
    paddingHorizontal: urTheme.spacing.md,
    alignItems: 'center',
    zIndex: 2,
    overflow: 'hidden',
  },
  stageWrap: {
    width: '100%',
    maxWidth: urTheme.layout.stage.maxWidth,
    flex: 1,
    minHeight: 0,
  },
  tutorialObjectiveBanner: {
    alignSelf: 'center',
    maxWidth: 620,
    marginTop: 4,
    marginBottom: urTheme.spacing.xs,
    paddingHorizontal: urTheme.spacing.md,
    paddingVertical: urTheme.spacing.xs,
    borderRadius: urTheme.radii.pill,
    backgroundColor: 'rgba(44, 25, 14, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(246, 214, 151, 0.42)',
    zIndex: 6,
  },
  tutorialObjectiveBannerMobileWeb: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: urTheme.spacing.sm,
    paddingVertical: 5,
    borderRadius: 18,
  },
  tutorialObjectiveBannerInlineMobileWeb: {
    maxWidth: '100%',
    minWidth: 0,
    marginTop: 0,
    marginBottom: 0,
    paddingHorizontal: urTheme.spacing.sm,
    paddingVertical: 4,
    flexShrink: 1,
  },
  tutorialObjectiveText: {
    color: '#F7E9CD',
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'center',
  },
  tutorialObjectiveTextMobileWeb: {
    fontSize: 14,
    lineHeight: 17,
  },
  tutorialObjectiveTextInlineMobileWeb: {
    fontSize: 12,
    lineHeight: 14,
  },
  topChrome: {
    position: 'absolute',
    left: urTheme.spacing.xs,
    right: urTheme.spacing.xs,
    zIndex: 7,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: urTheme.spacing.sm,
  },
  topChromeMobile: {
    alignItems: 'center',
  },
  topChromeCompact: {
    gap: urTheme.spacing.xs,
  },
  topChromeLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: urTheme.spacing.xs,
  },
  topChromeLeftMobile: {
    alignItems: 'center',
  },
  topChromeLeftCompact: {
    gap: 3,
  },
  topChromeBackButton: {
    flexShrink: 0,
  },
  topChromeBackButtonSpacer: {
    width: 104,
    minWidth: 104,
    height: 40,
    flexShrink: 0,
  },
  topChromeBackButtonSpacerCompact: {
    width: 84,
    minWidth: 84,
    height: 37,
  },
  topChromeTitleStack: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  topChromeTitleStackMobile: {
    alignSelf: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  topChromeRight: {
    position: 'relative',
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  topChromeRightMobile: {
    alignSelf: 'center',
  },
  topChromeMenuButton: {
    flexShrink: 0,
  },
  topChromeMenuButtonCompact: {
    width: 37,
    minWidth: 37,
  },
  topChromeIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.1,
    borderColor: TOP_CHROME_BORDER,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  topChromeIconButtonWeb: {
    borderColor: urTheme.colors.gold,
  },
  topChromeIconButtonMobile: {
    borderWidth: 2.4,
    borderColor: TOP_CHROME_BORDER,
    backgroundColor: 'transparent',
    ...boxShadow({
      color: TOP_CHROME_BORDER,
      opacity: 0.32,
      offset: { width: 0, height: 1 },
      blurRadius: 3,
      elevation: 6,
    }),
  },
  topChromeIconButtonCompact: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.8,
  },
  topChromeExitSpacer: {
    opacity: 0,
  },
  topChromeTitlePlate: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: urTheme.radii.sm,
    backgroundColor: 'rgba(40, 25, 14, 0.9)',
    overflow: 'hidden',
  },
  topChromeTitle: {
    ...urTypography.label,
    color: TOP_CHROME_ACCENT,
    fontSize: 17,
    lineHeight: 19,
    letterSpacing: 0.3,
    ...textShadow({
      color: 'rgba(0, 0, 0, 0.45)',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
    flexShrink: 1,
  },
  topChromeTitleMobile: {
    color: urTheme.colors.ivory,
  },
  topChromeTitleInlineMobile: {
    lineHeight: 16,
  },
  topChromeTitleCompact: {
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 0.3,
  },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: urTheme.spacing.sm,
    flexShrink: 0,
  },
  mobileScoreRow: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: urTheme.spacing.xs,
  },
  mobileDetachedScoreGhost: {
    opacity: 0,
  },
  scoreIndicatorSlot: {
    flexShrink: 0,
  },
  scoreRowOverlay: {
    position: 'absolute',
    // Full width plus the side insets would push the right-hand score off the screen.
    width: 'auto',
    left: urTheme.spacing.xs,
    right: urTheme.spacing.xs,
    zIndex: 5,
  },
  scoreRowOverlayMobile: {
    left: urTheme.spacing.xs,
    right: urTheme.spacing.xs,
  },
  scoreInfoButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: 'rgba(248, 225, 184, 0.56)',
    backgroundColor: 'rgba(15, 22, 32, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...boxShadow({
      color: '#000',
      opacity: 0.18,
      offset: { width: 0, height: 1 },
      blurRadius: 4,
      elevation: 2,
    }),
  },
  scoreInfoButtonPressed: {
    opacity: 0.82,
  },
  tournamentReturnButton: {
    width: '100%',
    marginBottom: urTheme.spacing.sm,
  },
  scoreCenterSlot: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreTimerSlot: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreTimerCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: urTheme.spacing.xs,
  },
  boardClusterWide: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    flex: 1,
    minHeight: 0,
  },
  boardClusterMobile: {
    width: '100%',
    flex: 1,
    minHeight: 0,
  },
  mobileBoardStageRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 0,
  },
  sideColumn: {
    justifyContent: 'flex-start',
    gap: urTheme.spacing.md,
    flexShrink: 0,
  },
  landscapeColumn: {
    flexShrink: 0,
    alignItems: 'center',
    gap: urTheme.spacing.sm,
  },
  landscapeBoard: {
    justifyContent: 'center',
  },
  landscapeDice: {
    width: PHONE_LANDSCAPE_DICE_WIDTH,
    height: 62,
  },
  landscapeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: urTheme.spacing.md,
  },
  landscapeObjectiveBanner: {
    position: 'absolute',
    left: 6,
    bottom: 6,
  },
  webDiceSideColumn: {
    gap: 0,
  },
  boardCenterColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  boardViewport: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  mobileReserveSideColumn: {
    alignSelf: 'stretch',
    justifyContent: 'flex-start',
    flexShrink: 0,
    minHeight: 0,
  },
  mobileSupportStack: {
    width: '100%',
    gap: urTheme.spacing.xs,
    flexShrink: 0,
  },
  mobileRollResultRow: {
    width: '100%',
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: urTheme.spacing.xs,
  },
  rollResultPlate: {
    alignSelf: 'center',
    paddingHorizontal: 12,
    borderRadius: urTheme.radii.md,
    backgroundColor: 'rgba(40, 25, 14, 0.9)',
  },
  jackpotRollTextWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jackpotRollGlowText: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    textAlign: 'center',
    includeFontPadding: false,
  },
  mobileRollResultValue: {
    color: urTheme.colors.ivory,
    fontSize: 47,
    lineHeight: 51,
    letterSpacing: 0.5,
    textAlign: 'center',
    ...textShadow({
      color: '#050403',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  mobileBottomDiceDock: {
    width: '100%',
    marginTop: 'auto',
  },
  mobileBottomDiceDockUnderBoard: {
    marginTop: urTheme.spacing.xs,
  },
  rollActionStack: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: urTheme.spacing.xs,
  },
  diceReactionControlAbove: {
    zIndex: 1,
  },
  diceReactionControlBelow: {
    zIndex: 1,
    marginTop: urTheme.spacing.xs,
  },
  mobileDiceRow: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileDiceWrap: {
    maxWidth: '100%',
  },
  mobileWebTrayAlignedOverlay: {
    position: 'absolute',
    zIndex: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileWebFloatingRollResultValue: {
    ...urTypography.title,
    color: urTheme.colors.ivory,
    letterSpacing: 0.75,
    textAlign: 'center',
    ...textShadow({
      color: '#120d09',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  mobileBoardGapRollResultValue: {
    ...urTypography.title,
    color: urTheme.colors.ivory,
    minWidth: 0,
    textAlign: 'center',
    ...textShadow({
      color: '#120d09',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  webDiceVisualSlot: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'stretch',
    flexShrink: 0,
  },
  webRollResultSlot: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webRollResultValue: {
    color: urTheme.colors.ivory,
    minWidth: 0,
    textAlign: 'center',
    ...textShadow({
      color: '#050403',
      offset: { width: 0, height: 1 },
      blurRadius: 2,
    }),
  },
  webRollResultValueMuted: {
    opacity: 0.58,
  },
  webUnderTrayControl: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: urTheme.spacing.xs,
  },
  webUnderTrayButtonWrap: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileReserveRow: {
    width: '100%',
    flexDirection: 'row',
    gap: urTheme.spacing.md,
    alignItems: 'flex-end',
  },
  mobileReserveCell: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'flex-end',
  },
  headerHelpButton: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: urTheme.radii.pill,
    borderWidth: 2.1,
    borderColor: TOP_CHROME_BORDER,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerHelpButtonMobile: {
    borderWidth: 2.4,
    borderColor: TOP_CHROME_BORDER,
    backgroundColor: 'transparent',
    ...boxShadow({
      color: TOP_CHROME_BORDER,
      opacity: 0.32,
      offset: { width: 0, height: 1 },
      blurRadius: 3,
      elevation: 6,
    }),
  },
  headerHelpButtonPressed: {
    opacity: 0.8,
  },
  topMenuScrim: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 6,
  },
  topMenu: {
    position: 'absolute',
    top: 40,
    right: 0,
    width: 220,
    padding: urTheme.spacing.xs,
    borderRadius: urTheme.radii.md,
    borderWidth: 1.4,
    borderColor: 'rgba(214, 167, 84, 0.74)',
    backgroundColor: 'rgba(44, 24, 13, 0.97)',
    overflow: 'hidden',
    ...boxShadow({
      color: '#000',
      opacity: 0.34,
      offset: { width: 0, height: 10 },
      blurRadius: 16,
      elevation: 10,
    }),
  },
  topMenuItem: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: urTheme.spacing.sm,
    borderRadius: urTheme.radii.sm,
    paddingHorizontal: urTheme.spacing.sm,
    paddingVertical: urTheme.spacing.xs,
  },
  topMenuItemPressed: {
    backgroundColor: 'rgba(217, 164, 65, 0.14)',
  },
  topMenuInfoItem: {
    alignItems: 'flex-start',
    backgroundColor: 'rgba(217, 164, 65, 0.08)',
    marginBottom: urTheme.spacing.xs,
  },
  topMenuInfoCopy: {
    flex: 1,
    minWidth: 0,
  },
  topMenuInfoLabel: {
    ...urTypography.label,
    color: 'rgba(243, 223, 194, 0.72)',
    fontSize: 12,
    letterSpacing: 0.6,
  },
  topMenuInfoValue: {
    ...urTypography.label,
    color: '#F3DFC2',
    fontSize: 12,
    letterSpacing: 0.4,
    marginTop: 2,
  },
  topMenuLabel: {
    ...urTypography.label,
    color: '#F3DFC2',
    fontSize: 12,
    letterSpacing: 0.7,
  },
  boardCard: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginTop: 2,
    marginBottom: 2,
  },
  liveBoardMeasure: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBoardWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBoardHidden: {
    opacity: 0,
  },
});
