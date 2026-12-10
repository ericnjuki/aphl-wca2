import { describe, expect, it } from 'vitest';
import { fillLabels } from './fill-labels';

const county = {
  level1: { singular: 'County', plural: 'Counties' },
  level2: { singular: 'Sub-county', plural: 'Sub-counties' },
};

describe('fillLabels', () => {
  it('fills singular, plural and lower-case tokens', () => {
    expect(
      fillLabels('{{level1}} {{level1s}} {{level1_lc}} {{level1s_lc}} {{level2}} {{level2s}} {{level2_lc}} {{level2s_lc}}', county),
    ).toBe('County Counties county counties Sub-county Sub-counties sub-county sub-counties');
  });

  it('leaves unknown tokens untouched', () => {
    expect(fillLabels('{{level3}} and {{nope_lc}}', county)).toBe('{{level3}} and {{nope_lc}}');
  });

  it('falls back to the default labels', () => {
    expect(fillLabels('{{level1s}} / {{level2_lc}}')).toBe('Regions / district');
  });

  it('fills the app path', () => {
    expect(fillLabels('`{{app}}/reports/users/:me`', county, '/lab/tool')).toBe('`/lab/tool/reports/users/:me`');
  });

  it('defaults the app path to the build-time app base', () => {
    expect(fillLabels('{{app}}/reports')).toBe('/wca/reports');
  });
});
