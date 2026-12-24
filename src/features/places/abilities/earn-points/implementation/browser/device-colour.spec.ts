import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Colour } from '../../domain/colour';
import { deviceColour } from './device-colour';

const shelfOf = (stored: Readonly<Record<string, string>>): Pick<Storage, 'getItem' | 'setItem'> => {
  const shelf = new Map(Object.entries(stored));
  return { getItem: (key) => shelf.get(key) ?? null, setItem: (key, value) => shelf.set(key, value) && undefined };
};

const colourIn = (stored: Readonly<Record<string, string>>): Promise<Colour> =>
  firstValueFrom(deviceColour(shelfOf(stored)).keptColour());

const fullStorage: Pick<Storage, 'getItem' | 'setItem'> = {
  getItem: () => null,
  setItem: () => {
    throw new DOMException('The storage is full.', 'QuotaExceededError');
  }
};

describe('the colour of the position kept on the device', () => {
  it('is the classic one on a first visit', async () => {
    expect(await colourIn({})).toBe('classic');
  });

  it('is the one kept', async () => {
    expect(await colourIn({ 'untracked-position-colour': 'violet' })).toBe('violet');
  });

  it('is the classic one when what is kept is no colour', async () => {
    expect(await colourIn({ 'untracked-position-colour': 'pink' })).toBe('classic');
  });

  it('is read back once kept', async () => {
    const colour = deviceColour(shelfOf({}));
    await firstValueFrom(colour.keepColour('green'));
    expect(await firstValueFrom(colour.keptColour())).toBe('green');
  });

  it('is the one chosen, for the visit, when the storage is full', async () => {
    expect(await firstValueFrom(deviceColour(fullStorage).keepColour('green'))).toBe('green');
  });
});
