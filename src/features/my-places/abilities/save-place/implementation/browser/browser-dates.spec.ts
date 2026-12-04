import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList } from '../../../../domain/place-lists';
import { localLists } from './local-lists';

const FAVOURITES = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const firstRead = async (list: unknown): Promise<PlaceList | undefined> => {
  const text = JSON.stringify([list]);
  const lists = await firstValueFrom(localLists({ getItem: () => text, setItem: (): void => undefined }).storedLists());
  return lists[0];
};

const usedRead = async (used: unknown): Promise<number | undefined> => (await firstRead({ ...FAVOURITES, used }))?.used;

const dayRead = async (addedOn: unknown): Promise<string | undefined> => (await firstRead({ ...FAVOURITES, addedOn }))?.addedOn;

describe('the use of a list kept on this device', () => {
  it('is skipped when it is not a number', async () => {
    expect(await usedRead('3')).toBeUndefined();
  });

  it('is skipped when it is not whole', async () => {
    expect(await usedRead(1.5)).toBeUndefined();
  });

  it('is skipped below one', async () => {
    expect(await usedRead(0)).toBeUndefined();
  });
});

describe('the day a place was added to a list kept on this device', () => {
  it('is skipped when it is not text', async () => {
    expect(await dayRead(20_261_204)).toBeUndefined();
  });

  it('is skipped when it is not a day', async () => {
    expect(await dayRead('4 décembre')).toBeUndefined();
  });

  it('is skipped when something comes before it', async () => {
    expect(await dayRead('x2026-12-04')).toBeUndefined();
  });

  it('is skipped when something comes after it', async () => {
    expect(await dayRead('2026-12-04x')).toBeUndefined();
  });

  it('is skipped when its day lacks a digit', async () => {
    expect(await dayRead('2026-12-4')).toBeUndefined();
  });

  it('is skipped when its year lacks a digit', async () => {
    expect(await dayRead('226-12-04')).toBeUndefined();
  });

  it('is skipped when its month does not exist', async () => {
    expect(await dayRead('2026-13-04')).toBeUndefined();
  });

  it('is skipped when its month has no such day', async () => {
    expect(await dayRead('2026-02-30')).toBeUndefined();
  });

  it('is read when it is a day', async () => {
    expect(await dayRead('2026-02-28')).toBe('2026-02-28');
  });
});

const openedRead = async (openedOn: unknown): Promise<string | undefined> =>
  (await firstRead({ ...FAVOURITES, openedOn }))?.openedOn;

const hiddenRead = async (hidden: unknown): Promise<boolean | undefined> =>
  (await firstRead({ ...FAVOURITES, hidden }))?.hidden;

describe('the day a list kept on this device was opened', () => {
  it('is read when it is a day', async () => {
    expect(await openedRead('2026-12-03')).toBe('2026-12-03');
  });

  it('is skipped when it is not a day', async () => {
    expect(await openedRead('hier')).toBeUndefined();
  });
});

describe('a list kept hidden on the map', () => {
  it('is read hidden', async () => {
    expect(await hiddenRead(true)).toBe(true);
  });

  it('is read shown when hidden is not true', async () => {
    expect(await hiddenRead('true')).toBeUndefined();
  });
});

describe('the pictogram of a list kept on this device', () => {
  it('is read among the ten', async () => {
    expect((await firstRead({ ...FAVOURITES, id: 'list-1', icon: 'book' }))?.icon).toBe('book');
  });
});
