import { describe, expect, it } from 'vitest';
import { placeOf, writtenElsewhere } from './stored-places';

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

const LOUVRE = { id: 'louvre', name: 'Louvre', coordinates: { longitude: 2.3376, latitude: 48.8606 } };

describe('the note of a place kept on this device', () => {
  it('is read', () => {
    expect(placeOf({ ...LOUVRE, note: 'Le soir' })).toStrictEqual([{ ...LOUVRE, note: 'Le soir' }]);
  });

  it('is cut at 4,000 characters', () => {
    expect(placeOf({ ...LOUVRE, note: 'a'.repeat(4001) })).toStrictEqual([{ ...LOUVRE, note: 'a'.repeat(4000) }]);
  });

  it('is left out when it is empty', () => {
    expect(placeOf({ ...LOUVRE, note: '' })).toStrictEqual([LOUVRE]);
  });

  it('is left out when it is not text', () => {
    expect(placeOf({ ...LOUVRE, note: 7 })).toStrictEqual([LOUVRE]);
  });
});
