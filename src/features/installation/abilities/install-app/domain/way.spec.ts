import { describe, expect, it } from 'vitest';
import { isWayToInstall } from './way';

describe('a way to install', () => {
  it.each([
    ['browser window', true],
    ['share button', true],
    ['share menu', true],
    ['firefox menu', true],
    ['open in safari', false],
    ['open elsewhere', false],
    [undefined, false]
  ] as const)('%s installs the app: %s', (way, installs) => {
    expect(isWayToInstall(way)).toBe(installs);
  });
});
