import { describe, expect, it } from 'vitest';
import { type LicenseList, licenseRefusals } from './refusals';

const ALLOWED: readonly string[] = ['MIT', 'Apache-2.0 WITH LLVM-exception'];

const listed = (license: string, name: string, versions: readonly string[]): LicenseList => ({
  [license]: [{ name, versions, license }]
});

describe('licenses outside the allow-list', () => {
  it('accepts a package whose licence is allowed', () => {
    expect(licenseRefusals(listed('MIT', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([]);
  });

  it('accepts a licence with an exception that the allow-list names with it', () => {
    expect(licenseRefusals(listed('(Apache-2.0 WITH LLVM-exception)', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([]);
  });

  it('accepts a choice of licences of which one is allowed', () => {
    expect(licenseRefusals(listed('(GPL-2.0-only OR MIT)', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([]);
  });

  it('refuses a package whose licence is not allowed', () => {
    expect(licenseRefusals(listed('WTFPL', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([
      'tool@1.0.0 under WTFPL: a licence outside the allow-list, without an exception'
    ]);
  });

  it('refuses a combination of licences of which one is not allowed', () => {
    expect(licenseRefusals(listed('(MIT AND CC-BY-3.0)', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([
      'tool@1.0.0 under (MIT AND CC-BY-3.0): a licence outside the allow-list, without an exception'
    ]);
  });

  it('refuses a licence that is no SPDX expression', () => {
    expect(licenseRefusals(listed('Unknown', 'tool', ['1.0.0']), ALLOWED, [])).toEqual([
      'tool@1.0.0 under Unknown: a licence outside the allow-list, without an exception'
    ]);
  });

  it('refuses each installed version of a package', () => {
    expect(licenseRefusals(listed('WTFPL', 'tool', ['1.0.0', '2.0.0']), ALLOWED, [])).toEqual([
      'tool@1.0.0 under WTFPL: a licence outside the allow-list, without an exception',
      'tool@2.0.0 under WTFPL: a licence outside the allow-list, without an exception'
    ]);
  });
});

describe('exceptions to the allow-list', () => {
  it('accepts a package excepted at its version under its licence', () => {
    expect(
      licenseRefusals(listed('WTFPL', 'tool', ['1.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])
    ).toEqual([]);
  });

  it('refuses a package excepted at another version', () => {
    expect(
      licenseRefusals(listed('WTFPL', 'tool', ['2.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])
    ).toContain('tool@2.0.0 under WTFPL: a licence outside the allow-list, without an exception');
  });

  it('refuses a package excepted under another licence', () => {
    expect(
      licenseRefusals(listed('CC-BY-4.0', 'tool', ['1.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])
    ).toContain('tool@1.0.0 under CC-BY-4.0: a licence outside the allow-list, without an exception');
  });

  it('refuses a package when the exception names another one', () => {
    expect(
      licenseRefusals(listed('WTFPL', 'tool', ['1.0.0']), ALLOWED, [{ name: 'other', version: '1.0.0', license: 'WTFPL' }])
    ).toContain('tool@1.0.0 under WTFPL: a licence outside the allow-list, without an exception');
  });
});

describe('exceptions no longer needed', () => {
  it('refuses an exception for a package no longer installed', () => {
    expect(licenseRefusals({}, ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])).toEqual([
      'tool@1.0.0 under WTFPL: an exception no longer needed'
    ]);
  });

  it('refuses an exception for a version no longer installed', () => {
    expect(
      licenseRefusals(listed('WTFPL', 'tool', ['2.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])
    ).toContain('tool@1.0.0 under WTFPL: an exception no longer needed');
  });

  it('refuses an exception for a licence the package no longer states', () => {
    expect(
      licenseRefusals(listed('CC-BY-4.0', 'tool', ['1.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'WTFPL' }])
    ).toContain('tool@1.0.0 under WTFPL: an exception no longer needed');
  });

  it('refuses an exception for a licence the allow-list now covers', () => {
    expect(
      licenseRefusals(listed('MIT', 'tool', ['1.0.0']), ALLOWED, [{ name: 'tool', version: '1.0.0', license: 'MIT' }])
    ).toEqual(['tool@1.0.0 under MIT: an exception no longer needed']);
  });
});
