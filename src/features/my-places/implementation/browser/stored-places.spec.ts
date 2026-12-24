import { describe, expect, it } from 'vitest';
import { writtenElsewhere } from './stored-places';

const KEY = 'untracked-maps.my-places';

const toldOf = (written: string | null): number => {
  const host = new EventTarget();
  const told: unknown[] = [];
  writtenElsewhere(host, KEY).subscribe((event) => {
    told.push(event);
  });
  host.dispatchEvent(Object.assign(new Event('storage'), { key: written }));
  return told.length;
};

describe('what another tab writes on this device', () => {
  it('is told when it is what this tab keeps', () => {
    expect(toldOf(KEY)).toBe(1);
  });

  it('is told when the other tab erased everything', () => {
    expect(toldOf(null)).toBe(1);
  });

  it('is not told when it is something else', () => {
    expect(toldOf('untracked-maps.theme')).toBe(0);
  });
});
