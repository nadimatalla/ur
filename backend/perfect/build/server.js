"use strict";

// backend/perfect/server.ts
var import_node_http = require("node:http");

// backend/perfect/solutionTable.ts
var import_promises = require("node:fs/promises");

// logic/pathVariants.ts
var DEFAULT_PATH_LIGHT = [
  { row: 2, col: 3 },
  { row: 2, col: 2 },
  { row: 2, col: 1 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 1, col: 7 },
  { row: 2, col: 7 },
  { row: 2, col: 6 }
];
var DEFAULT_PATH_DARK = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 1 },
  { row: 0, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 1, col: 7 },
  { row: 0, col: 7 },
  { row: 0, col: 6 }
];
var MASTERS_PATH_LIGHT = [
  { row: 2, col: 3 },
  { row: 2, col: 2 },
  { row: 2, col: 1 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 1, col: 7 },
  { row: 2, col: 7 },
  { row: 2, col: 6 }
];
var MASTERS_PATH_DARK = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 1 },
  { row: 0, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 2, col: 6 },
  { row: 2, col: 7 },
  { row: 1, col: 7 },
  { row: 0, col: 7 },
  { row: 0, col: 6 }
];
var MURRAY_PATH_LIGHT = [
  { row: 2, col: 3 },
  { row: 2, col: 2 },
  { row: 2, col: 1 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 1, col: 7 },
  { row: 2, col: 7 },
  { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 1, col: 5 },
  { row: 1, col: 4 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 1 },
  { row: 1, col: 0 },
  { row: 2, col: 0 },
  { row: 2, col: 1 },
  { row: 2, col: 2 },
  { row: 2, col: 3 }
];
var MURRAY_PATH_DARK = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 1 },
  { row: 0, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 2, col: 6 },
  { row: 2, col: 7 },
  { row: 1, col: 7 },
  { row: 0, col: 7 },
  { row: 0, col: 6 },
  { row: 1, col: 6 },
  { row: 1, col: 5 },
  { row: 1, col: 4 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 1 },
  { row: 1, col: 0 },
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { row: 0, col: 2 },
  { row: 0, col: 3 }
];
var SKYRIUK_PATH_LIGHT = [
  { row: 2, col: 3 },
  { row: 2, col: 2 },
  { row: 2, col: 1 },
  { row: 2, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 1, col: 7 },
  { row: 2, col: 7 },
  { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 1, col: 5 },
  { row: 1, col: 4 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 1 },
  { row: 1, col: 0 }
];
var SKYRIUK_PATH_DARK = [
  { row: 0, col: 3 },
  { row: 0, col: 2 },
  { row: 0, col: 1 },
  { row: 0, col: 0 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 1, col: 3 },
  { row: 1, col: 4 },
  { row: 1, col: 5 },
  { row: 1, col: 6 },
  { row: 2, col: 6 },
  { row: 2, col: 7 },
  { row: 1, col: 7 },
  { row: 0, col: 7 },
  { row: 0, col: 6 },
  { row: 1, col: 6 },
  { row: 1, col: 5 },
  { row: 1, col: 4 },
  { row: 1, col: 3 },
  { row: 1, col: 2 },
  { row: 1, col: 1 },
  { row: 1, col: 0 }
];
var DEFAULT_PATH_VARIANT = "default";
var PATH_VARIANT_DEFINITIONS = {
  default: {
    id: "default",
    light: DEFAULT_PATH_LIGHT,
    dark: DEFAULT_PATH_DARK,
    pathLength: DEFAULT_PATH_LIGHT.length
  },
  masters: {
    id: "masters",
    light: MASTERS_PATH_LIGHT,
    dark: MASTERS_PATH_DARK,
    pathLength: MASTERS_PATH_LIGHT.length
  },
  murray: {
    id: "murray",
    light: MURRAY_PATH_LIGHT,
    dark: MURRAY_PATH_DARK,
    pathLength: MURRAY_PATH_LIGHT.length
  },
  skiryuk: {
    id: "skiryuk",
    light: SKYRIUK_PATH_LIGHT,
    dark: SKYRIUK_PATH_DARK,
    pathLength: SKYRIUK_PATH_LIGHT.length
  },
  "full-path": {
    id: "full-path",
    light: MASTERS_PATH_LIGHT,
    dark: MASTERS_PATH_DARK,
    pathLength: MASTERS_PATH_LIGHT.length
  }
};
var getPathVariantDefinition = (variant = DEFAULT_PATH_VARIANT) => PATH_VARIANT_DEFINITIONS[variant];

// logic/constants.ts
var DEFAULT_PATH_DEFINITION = getPathVariantDefinition(DEFAULT_PATH_VARIANT);
var PATH_LIGHT = DEFAULT_PATH_DEFINITION.light;
var PATH_DARK = DEFAULT_PATH_DEFINITION.dark;
var PATH_LENGTH = DEFAULT_PATH_DEFINITION.pathLength;

// shared/progression.ts
var PROGRESSION_RANKS = [
  { index: 1, title: "Laborer", threshold: 0 },
  { index: 2, title: "Servant of the Temple", threshold: 100 },
  { index: 3, title: "Apprentice Scribe", threshold: 250 },
  { index: 4, title: "Scribe", threshold: 475 },
  { index: 5, title: "Merchant", threshold: 800 },
  { index: 6, title: "Artisan", threshold: 1275 },
  { index: 7, title: "Priest", threshold: 1975 },
  { index: 8, title: "Diviner", threshold: 2975 },
  { index: 9, title: "Royal Guard", threshold: 4375 },
  { index: 10, title: "Noble of the Court", threshold: 6375 },
  { index: 11, title: "Governor", threshold: 9175 },
  { index: 12, title: "Royalty", threshold: 13175 },
  { index: 13, title: "High Priest", threshold: 19175 },
  { index: 14, title: "Emperor of Sumer & Akkad", threshold: 28175 },
  { index: 15, title: "Immortal", threshold: 4e4 }
];
var MAX_RANK = PROGRESSION_RANKS[PROGRESSION_RANKS.length - 1];

// logic/matchConfigs.ts
var STANDARD_MATCH_CONFIG = {
  modeId: "standard",
  displayName: "Quick Play",
  baseRulesetPreset: "quick_play",
  pieceCountPerSide: 7,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: true,
  allowsChallenges: true,
  allowsCoins: true,
  allowsRankedStats: true,
  offlineWinRewardSource: "bot_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: false,
  selectionSubtitle: "Classic seven-piece rules.",
  rulesIntro: null
};
var PURE_LUCK_MATCH_CONFIG = {
  modeId: "gameMode_1_piece",
  displayName: "Pure Luck",
  baseRulesetPreset: "custom",
  pieceCountPerSide: 3,
  rulesVariant: "no-capture",
  rosetteSafetyMode: "open",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_1_piece_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Three pieces per side with captures disabled everywhere.",
  rulesIntro: {
    title: "Pure Luck",
    message: "This variant keeps the race short and removes every takedown:\n\n\u2022 Each side plays with 3 pieces.\n\u2022 Captures are disabled everywhere, including the shared lane.\n\u2022 Rosettes still grant extra rolls, so momentum matters more than disruption."
  }
};
var RACE_MATCH_CONFIG = {
  modeId: "gameMode_3_pieces",
  displayName: "Race",
  baseRulesetPreset: "race",
  pieceCountPerSide: 3,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_3_pieces_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Three pieces per side with the standard capture rules.",
  rulesIntro: {
    title: "Race",
    message: "This variant trims the match down without changing the usual rules:\n\n\u2022 Each side plays with 3 pieces.\n\u2022 Standard captures are still allowed, but the shared middle rosette remains protected.\n\u2022 First to bear off all 3 pieces wins."
  }
};
var LEGACY_FIVE_PIECE_MATCH_CONFIG = {
  modeId: "gameMode_5_pieces",
  displayName: "5 Pieces",
  baseRulesetPreset: "custom",
  pieceCountPerSide: 5,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_5_pieces_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Legacy five-piece practice rules.",
  rulesIntro: {
    title: "5 Pieces",
    message: "This legacy variant keeps the standard rules with a reduced pool:\n\n\u2022 Each side plays with 5 pieces.\n\u2022 Standard captures are still allowed, but the shared middle rosette remains protected.\n\u2022 First to bear off all 5 pieces wins."
  }
};
var FINKEL_RULES_MATCH_CONFIG = {
  modeId: "gameMode_finkel_rules",
  displayName: "Finkel Rules",
  baseRulesetPreset: "finkel_rules",
  pieceCountPerSide: 7,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_finkel_rules_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Seven pieces per side using the classic protected-rosette rules.",
  rulesIntro: {
    title: "Finkel Rules",
    message: "This variant keeps the classic full-length duel:\n\n\u2022 Each side plays with 7 pieces.\n\u2022 Standard captures are allowed, except the shared middle rosette stays protected.\n\u2022 Rosettes still grant extra rolls, rewarding precise tempo play."
  }
};
var LOCAL_PVP_MATCH_CONFIG = {
  modeId: "gameMode_pvp",
  displayName: "PvP",
  baseRulesetPreset: "custom",
  pieceCountPerSide: 7,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: false,
  allowsOnline: false,
  allowsChallenges: false,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_finkel_rules_win",
  opponentType: "human",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Two human players on one device using seven-piece Finkel rules offline.",
  rulesIntro: {
    title: "PvP",
    message: "This local mode uses the classic full-length duel with two human players on one device:\n\n\u2022 Each side plays with 7 pieces.\n\u2022 Standard captures are allowed, except the shared middle rosette stays protected.\n\u2022 Every roll and move is taken by a human locally, with no bot turns and no online connection."
  }
};
var CAPTURE_MATCH_CONFIG = {
  modeId: "gameMode_capture",
  displayName: "Capture",
  baseRulesetPreset: "capture",
  pieceCountPerSide: 5,
  rulesVariant: "capture",
  rosetteSafetyMode: "open",
  exitStyle: "standard",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_capture_win",
  opponentType: "bot",
  pathVariant: "default",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: true,
  isPracticeMode: true,
  selectionSubtitle: "Five pieces per side where captures can chain extra rolls.",
  rulesIntro: {
    title: "Capture",
    message: "This variant is shorter and sharper than standard play:\n\n\u2022 Each side plays with 5 pieces.\n\u2022 The shared middle rosette is no longer safe, so pieces there can be captured.\n\u2022 Any capture gives you an extra roll, which can chain attacks together."
  }
};
var EXTENDED_PATH_MATCH_CONFIG = {
  modeId: "gameMode_full_path",
  displayName: "Extended Path",
  baseRulesetPreset: "custom",
  pieceCountPerSide: 7,
  rulesVariant: "standard",
  rosetteSafetyMode: "standard",
  exitStyle: "single_exit",
  eliminationMode: "return_to_start",
  fogOfWar: false,
  allowsXp: true,
  allowsOnline: false,
  allowsChallenges: true,
  allowsCoins: false,
  allowsRankedStats: false,
  offlineWinRewardSource: "practice_extended_path_win",
  opponentType: "bot",
  pathVariant: "full-path",
  throwProfile: "standard",
  bonusTurnOnRosette: true,
  bonusTurnOnCapture: false,
  isPracticeMode: true,
  selectionSubtitle: "Seven pieces each using the longer extended-path route.",
  rulesIntro: {
    title: "Extended Path",
    message: "This variant keeps the usual rules but changes the route:\n\n\u2022 Each side still plays with 7 pieces.\n\u2022 The path is longer before bearing off, stretching races and recovery windows.\n\u2022 Standard captures are allowed, while the shared middle rosette remains protected."
  }
};
var MATCH_CONFIGS = {
  standard: STANDARD_MATCH_CONFIG,
  gameMode_1_piece: PURE_LUCK_MATCH_CONFIG,
  gameMode_3_pieces: RACE_MATCH_CONFIG,
  gameMode_5_pieces: LEGACY_FIVE_PIECE_MATCH_CONFIG,
  gameMode_finkel_rules: FINKEL_RULES_MATCH_CONFIG,
  gameMode_pvp: LOCAL_PVP_MATCH_CONFIG,
  gameMode_capture: CAPTURE_MATCH_CONFIG,
  gameMode_full_path: EXTENDED_PATH_MATCH_CONFIG
};
var DEFAULT_MATCH_CONFIG = STANDARD_MATCH_CONFIG;
var MATCH_MODE_SELECTION_IDS = [
  "standard",
  "gameMode_3_pieces",
  "gameMode_finkel_rules",
  "gameMode_pvp"
];
var MATCH_MODE_SELECTION_OPTIONS = MATCH_MODE_SELECTION_IDS.map((modeId) => {
  const config = MATCH_CONFIGS[modeId];
  return {
    modeId,
    label: config.displayName,
    description: config.selectionSubtitle ?? config.displayName
  };
});
var PRIVATE_MATCH_SELECTION_IDS = [
  "gameMode_3_pieces",
  "gameMode_finkel_rules"
];
var PRIVATE_MATCH_OPTIONS = PRIVATE_MATCH_SELECTION_IDS.map((modeId) => {
  const config = MATCH_CONFIGS[modeId];
  return {
    modeId,
    label: config.displayName,
    description: config.selectionSubtitle ?? config.displayName
  };
});

// logic/engine.ts
var INITIAL_PIECE_COUNT = DEFAULT_MATCH_CONFIG.pieceCountPerSide;

// logic/bot/position.ts
var ROLL_CHANCES = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];
var FIRST_SHARED = 4;
var LAST_SHARED = 11;
var SAFE_SHARED_ROSETTE = 7;
var ROSETTE_BITS = 1 << 3 | 1 << SAFE_SHARED_ROSETTE | 1 << 13;
var isShared = (square) => square >= FIRST_SHARED && square <= LAST_SHARED;
var hasWon = (side) => side.reserve === 0 && side.board === 0;
var legalOrigins = (me, opponent, roll) => {
  const origins = [];
  if (roll === 0) return origins;
  for (let from = me.reserve > 0 ? -1 : 0; from < PATH_LENGTH; from += 1) {
    if (from >= 0 && !(me.board & 1 << from)) continue;
    const to = from + roll;
    if (to > PATH_LENGTH) break;
    if (to < PATH_LENGTH) {
      if (me.board & 1 << to) continue;
      if (to === SAFE_SHARED_ROSETTE && opponent.board & 1 << to) continue;
    }
    origins.push(from);
  }
  return origins;
};
var play = (me, opponent, from, roll) => {
  const to = from + roll;
  const next = from === -1 ? { board: me.board, reserve: me.reserve - 1 } : { board: me.board & ~(1 << from), reserve: me.reserve };
  if (to === PATH_LENGTH) return { me: next, opponent, rollsAgain: false };
  const bit = 1 << to;
  next.board |= bit;
  const captures = isShared(to) && (opponent.board & bit) !== 0;
  return {
    me: next,
    opponent: captures ? { board: opponent.board & ~bit, reserve: opponent.reserve + 1 } : opponent,
    rollsAgain: (ROSETTE_BITS & bit) !== 0
  };
};

// backend/perfect/solutionTable.ts
var POSITION_COUNT = 137913936;
var BYTES = 2;
var SHARED_LAYOUTS = 3 ** 8;
var PRIVATE_LAYOUTS = 64;
var countBits = (value) => {
  let count = 0;
  for (let rest = value; rest !== 0; rest &= rest - 1) count += 1;
  return count;
};
var sharedSquares = (board) => board >> 4 & 255;
var privateSquares = (board) => board & 15 | board >> 12 << 4;
var reserveSizes = (onBoard) => Math.max(0, INITIAL_PIECE_COUNT + 1 - onBoard);
var PRIVATE_START = Array.from({ length: 9 }, (_, onShared) => {
  const starts = [0];
  for (let layout = 0; layout < PRIVATE_LAYOUTS; layout += 1) {
    starts.push(starts[layout] + reserveSizes(onShared + countBits(layout)));
  }
  return starts;
});
var sideCount = (onShared) => PRIVATE_START[onShared][PRIVATE_LAYOUTS];
var SHARED_START = (() => {
  const starts = [0];
  for (let layout = 0; layout < SHARED_LAYOUTS; layout += 1) {
    let mine = 0;
    let theirs = 0;
    for (let rest = layout; rest > 0; rest = Math.floor(rest / 3)) {
      if (rest % 3 === 1) mine += 1;
      if (rest % 3 === 2) theirs += 1;
    }
    starts.push(starts[layout] + sideCount(mine) * sideCount(theirs));
  }
  return starts;
})();
var positionIndex = (me, opponent) => {
  const mine = sharedSquares(me.board);
  const theirs = sharedSquares(opponent.board);
  let layout = 0;
  for (let square = 7; square >= 0; square -= 1) {
    layout = layout * 3 + (mine >> square & 1) + 2 * (theirs >> square & 1);
  }
  const mineOnShared = countBits(mine);
  const theirsOnShared = countBits(theirs);
  const myPlace = PRIVATE_START[mineOnShared][privateSquares(me.board)] + me.reserve;
  const theirPlace = PRIVATE_START[theirsOnShared][privateSquares(opponent.board)] + opponent.reserve;
  return SHARED_START[layout] + myPlace * sideCount(theirsOnShared) + theirPlace;
};
var isPossiblePosition = (me, opponent) => [me, opponent].every(
  ({ board, reserve }) => Number.isInteger(board) && Number.isInteger(reserve) && board >= 0 && board < 1 << 14 && reserve >= 0 && reserve + countBits(board) <= INITIAL_PIECE_COUNT
) && (sharedSquares(me.board) & sharedSquares(opponent.board)) === 0;
var SolutionTable = class _SolutionTable {
  constructor(file) {
    this.file = file;
  }
  file;
  static async open(path) {
    const file = await (0, import_promises.open)(path, "r");
    const { size } = await file.stat();
    if (size !== POSITION_COUNT * BYTES) {
      await file.close();
      throw new Error(`${path} is not a complete solution file (${size} bytes).`);
    }
    return new _SolutionTable(file);
  }
  close() {
    return this.file.close();
  }
  /** The chance that `me`, about to roll, wins if both players play perfectly. */
  async winChance(me, opponent) {
    const buffer = Buffer.alloc(BYTES);
    await this.file.read(buffer, 0, BYTES, positionIndex(me, opponent) * BYTES);
    return buffer.readUInt16LE() / 65535;
  }
  async winChanceAfter({ me, opponent, rollsAgain }) {
    if (hasWon(me)) return 1;
    return rollsAgain ? this.winChance(me, opponent) : 1 - await this.winChance(opponent, me);
  }
  /** Every legal move with the win chance it leaves, best first. */
  async rateMoves(me, opponent, roll) {
    const moves = await Promise.all(
      legalOrigins(me, opponent, roll).map(async (from) => ({
        from,
        winChance: await this.winChanceAfter(play(me, opponent, from, roll))
      }))
    );
    return moves.sort((a, b) => b.winChance - a.winChance);
  }
};

// backend/perfect/server.ts
var MAX_BODY_BYTES = 1024;
var readBody = async (request) => {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new Error("Too large");
  }
  return body;
};
var parsePosition = (body) => {
  try {
    const { me, opponent, roll } = JSON.parse(body);
    const isRoll = Number.isInteger(roll) && roll >= 0 && roll <= 4;
    return isRoll && isPossiblePosition(me, opponent) ? { me, opponent, roll } : null;
  } catch {
    return null;
  }
};
var start = async () => {
  const table = await SolutionTable.open(process.env.SOLUTION_FILE ?? "/data/ur-solution.bin");
  const port = Number(process.env.PORT ?? 8080);
  (0, import_node_http.createServer)(async (request, response) => {
    const send = (status, value) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(value));
    };
    try {
      if (request.method === "GET" && request.url === "/health") return send(200, { ok: true });
      if (request.method !== "POST" || request.url !== "/moves") return send(404, { error: "Not found" });
      const position = parsePosition(await readBody(request));
      if (!position) return send(400, { error: "Not a possible position" });
      send(200, { moves: await table.rateMoves(position.me, position.opponent, position.roll) });
    } catch (error) {
      console.error(error);
      send(500, { error: "Lookup failed" });
    }
  }).listen(port, () => console.log(`Perfect play service ready on port ${port}`));
};
start().catch((error) => {
  console.error(error);
  process.exit(1);
});
