import './index';

type Loose = (...args: any[]) => any;
const runtime = globalThis as unknown as Record<'matchInit' | 'matchJoin' | 'matchLoop' | 'matchLeave', Loose>;
const logger = { info: jest.fn(), warn: jest.fn(), debug: jest.fn(), error: jest.fn() };
const nk = { storageRead: jest.fn(() => []), storageWrite: jest.fn(), usersGetId: jest.fn(() => []) };
const dispatcher = { broadcastMessage: jest.fn(), matchLabelUpdate: jest.fn() };
const ctx = { matchId: 'match-1' };

const SECOND = 1_000;
const HOUR = 3_600 * SECOND;

describe('closing empty matches', () => {
  let now = 0;
  let state: any;

  beforeEach(() => {
    now = Date.parse('2027-01-02T12:00:00Z');
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    state = runtime.matchInit(ctx, logger, nk, { playerIds: ['a', 'b'], modeId: 'standard' }).state;
  });
  afterEach(() => jest.restoreAllMocks());

  const loop = (elapsedMs = 0) => {
    now += elapsedMs;
    return runtime.matchLoop(ctx, logger, nk, dispatcher, 1, state, []);
  };
  const finish = () => {
    state.gameState = { ...state.gameState, winner: 'light', phase: 'ended' };
    state.resultRecorded = true;
  };

  it('closes a finished match a minute after the last player leaves', () => {
    finish();
    expect(loop()).not.toBeNull();
    expect(loop(59 * SECOND)).not.toBeNull();
    expect(loop(SECOND)).toBeNull();
  });

  it('keeps a finished match open while someone is still looking at it', () => {
    finish();
    const presence = { userId: 'a', sessionId: 's1' };
    runtime.matchJoin(ctx, logger, nk, dispatcher, 1, state, [presence]);
    expect(loop(HOUR)).not.toBeNull();

    runtime.matchLeave(ctx, logger, nk, dispatcher, 1, state, [presence]);
    expect(loop()).not.toBeNull();
    expect(loop(60 * SECOND)).toBeNull();
  });

  it('gives a match nobody has joined yet a day', () => {
    expect(loop()).not.toBeNull();
    expect(loop(23 * HOUR)).not.toBeNull();
    expect(loop(HOUR)).toBeNull();
  });
});
