import { getMatchConfig } from '@/logic/matchConfigs';
import { getMatchRules } from './matchRules';

describe('getMatchRules', () => {
  it('describes the standard game', () => {
    const rules = getMatchRules(getMatchConfig('standard'));
    expect(rules).toContain('bring all 7 of your checkers home');
    expect(rules).toContain('a checker on the middle rosette can’t be captured');
    expect(rules).not.toContain('a capture also gives you another roll');
  });

  it('follows the settings of the other modes', () => {
    expect(getMatchRules(getMatchConfig('gameMode_1_piece'))).toContain('No captures');
    const capture = getMatchRules(getMatchConfig('gameMode_capture'));
    expect(capture).toContain('checkers on the middle rosette can be captured too');
    expect(capture).toContain('a capture also gives you another roll');
    expect(getMatchRules(getMatchConfig('gameMode_full_path'))).toContain('a different route of');
  });
});
