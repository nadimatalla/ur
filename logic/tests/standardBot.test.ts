import { getBotMove } from '../bot/bot';
import { chooseOrigin, toMove, usesStandardRules } from '../bot/standardBot';
import { BOT_DIFFICULTIES, BotDifficulty } from '../bot/types';
import { Side, hasWon, legalOrigins, play, toSide } from '../bot/position';
import { applyMove, createInitialState, getValidMoves } from '../engine';
import { MATCH_CONFIGS } from '../matchConfigs';

// The same games on every run.
const seededRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const rollWith = (random: () => number) => {
  let sum = 0;
  for (let die = 0; die < 4; die += 1) sum += random() < 0.5 ? 1 : 0;
  return sum;
};

const other = (color: 'light' | 'dark') => (color === 'light' ? 'dark' : 'light');

const standardModes = Object.values(MATCH_CONFIGS).filter(usesStandardRules);

it('plays the modes that use the standard rules, and no others', () => {
  expect(standardModes.map((config) => config.displayName).sort()).toEqual([
    '5 Pieces',
    'Finkel Rules',
    'PvP',
    'Quick Play',
    'Race',
  ]);
});

it.each(standardModes)('the compact rules match the game engine in $displayName', (config) => {
  const random = seededRandom(1);
  for (let game = 0; game < 50; game += 1) {
    let state = createInitialState(config);
    while (!state.winner) {
      const color = state.currentTurn;
      const roll = rollWith(random);
      const me = toSide(state, color);
      const opponent = toSide(state, other(color));
      const moves = getValidMoves(state, roll);
      expect(legalOrigins(me, opponent, roll)).toEqual(moves.map((move) => move.fromIndex).sort((a, b) => a - b));

      if (moves.length === 0) {
        state = { ...state, currentTurn: other(color) };
        continue;
      }
      const move = moves[Math.floor(random() * moves.length)];
      const next = play(me, opponent, move.fromIndex, roll);
      state = applyMove(state, move);
      expect(toSide(state, color)).toEqual(next.me);
      expect(toSide(state, other(color))).toEqual(next.opponent);
      expect(state.winner === color).toBe(hasWon(next.me));
      if (!state.winner) expect(state.currentTurn === color).toBe(next.rollsAgain);
    }
  }
});

const playGame = (levels: [BotDifficulty, BotDifficulty], random: () => number): 0 | 1 => {
  const sides: Side[] = [
    { board: 0, reserve: 7 },
    { board: 0, reserve: 7 },
  ];
  let turn: 0 | 1 = 0;
  for (;;) {
    const waiting: 0 | 1 = turn === 0 ? 1 : 0;
    const roll = rollWith(random);
    const from = chooseOrigin(sides[turn], sides[waiting], roll, levels[turn], random);
    if (from !== null) {
      const next = play(sides[turn], sides[waiting], from, roll);
      sides[turn] = next.me;
      sides[waiting] = next.opponent;
      if (hasWon(next.me)) return turn;
      if (next.rollsAgain) continue;
    }
    turn = waiting;
  }
};

const winRate = (strong: BotDifficulty, weak: BotDifficulty, games: number): number => {
  const random = seededRandom(2);
  let wins = 0;
  for (let game = 0; game < games; game += 1) {
    // Take turns going first.
    if (game % 2 === 0) wins += playGame([strong, weak], random) === 0 ? 1 : 0;
    else wins += playGame([weak, strong], random) === 1 ? 1 : 0;
  }
  return wins / games;
};

describe('strength', () => {
  it('hard beats easy at least 80% of the time', () => {
    expect(winRate('hard', 'easy', 200)).toBeGreaterThanOrEqual(0.8);
  });

  it('each level clearly beats the one below', () => {
    expect(winRate('hard', 'medium', 200)).toBeGreaterThan(0.65);
    expect(winRate('medium', 'easy', 1000)).toBeGreaterThan(0.65);
  });
});

describe('choosing a move', () => {
  it('returns a legal move at every level, and nothing when there is none', () => {
    const state = { ...createInitialState(), phase: 'moving' as const, rollValue: 2 };
    for (const level of BOT_DIFFICULTIES) {
      expect(getValidMoves(state, 2)).toContainEqual(getBotMove(state, 2, level));
      expect(getBotMove(state, 0, level)).toBeNull();
    }
  });

  it('hard takes the winning move', () => {
    // One piece left, on square 12, and a roll of 2 takes it off.
    expect(chooseOrigin({ board: 1 << 12, reserve: 0 }, { board: 0, reserve: 1 }, 2, 'hard')).toBe(12);
  });

  it('turns a square into the matching move', () => {
    const state = createInitialState();
    expect(toMove(state, 3, -1)).toMatchObject({ fromIndex: -1, toIndex: 2 });
    expect(toMove(state, 3, 5)).toBeNull();
  });
});
