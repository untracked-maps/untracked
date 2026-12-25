import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { Correction } from '../../domain/correct-place';
import { fakeOpenStreetMap } from './fake-openstreetmap';

type Kept = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const storageOf = (items: Readonly<Record<string, string>> = {}): Kept => {
  const kept = new Map(Object.entries(items));
  return {
    getItem: (key: string): string | null => kept.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      kept.set(key, value);
    },
    removeItem: (key: string): void => {
      kept.delete(key);
    }
  };
};

const CORRECTION: Correction = {
  dateModified: '2026-12-18T12:00:00.000Z',
  changes: {
    name: 'Café du Canal',
    address: { houseNumber: '12 bis', street: 'rue des Lilas' },
    website: 'https://cafe.fr',
    phone: '+33 1 45 51 00 00',
    openingHours: 'Mo-Fr 09:00-19:00',
    terrace: 'no',
    wheelchair: 'limited'
  }
};

const serviceOf = (local: Kept = storageOf(), session: Kept = storageOf()): ReturnType<typeof fakeOpenStreetMap> =>
  fakeOpenStreetMap({ local, session, conflictsAt: ['busy'], now: () => Date.parse('2026-12-20T12:00:00Z') });

const keptFrom = (text: string): Promise<Correction | undefined> =>
  firstValueFrom(serviceOf(storageOf({ 'untracked-corrections': text })).keptCorrection('cafe'));

describe('the simulated OpenStreetMap', () => {
  it('keeps a correction sent', async () => {
    const service = serviceOf();
    await firstValueFrom(service.sendCorrection('cafe', CORRECTION));
    expect(await firstValueFrom(service.keptCorrection('cafe'))).toStrictEqual(CORRECTION);
  });

  it('answers sent', async () => {
    expect(await firstValueFrom(serviceOf().sendCorrection('cafe', CORRECTION))).toBe('sent');
  });

  it('keeps the corrections of other places', async () => {
    const service = serviceOf();
    await firstValueFrom(service.sendCorrection('cafe', CORRECTION));
    await firstValueFrom(service.sendCorrection('bar', CORRECTION));
    expect(await firstValueFrom(service.keptCorrection('cafe'))).toStrictEqual(CORRECTION);
  });

  it('answers a conflict for a place changed by someone else', async () => {
    expect(await firstValueFrom(serviceOf().sendCorrection('busy', CORRECTION))).toBe('conflict');
  });

  it('keeps nothing of a conflict', async () => {
    const service = serviceOf();
    await firstValueFrom(service.sendCorrection('busy', CORRECTION));
    expect(await firstValueFrom(service.keptCorrection('busy'))).toBeUndefined();
  });

  it('keeps nothing for a place never corrected', async () => {
    expect(await firstValueFrom(serviceOf().keptCorrection('cafe'))).toBeUndefined();
  });
});

describe('a correction read from the device', () => {
  it('is dropped when the device holds no JSON', async () => {
    expect(await keptFrom('{')).toBeUndefined();
  });

  it('is dropped without a date', async () => {
    expect(await keptFrom(JSON.stringify({ cafe: { dateModified: 'lundi', changes: {} } }))).toBeUndefined();
  });

  it('is dropped with a date that is not text', async () => {
    expect(await keptFrom(JSON.stringify({ cafe: { dateModified: 1, changes: {} } }))).toBeUndefined();
  });

  it('keeps only the lines it can read', async () => {
    const changes = {
      name: ' ',
      address: { houseNumber: 'douze', street: 'rue' },
      website: 3,
      phone: '',
      terrace: 'maybe',
      wheelchair: true,
      kind: 'bar'
    };
    expect(await keptFrom(JSON.stringify({ cafe: { dateModified: CORRECTION.dateModified, changes } }))).toStrictEqual({
      dateModified: CORRECTION.dateModified,
      changes: {}
    });
  });

  it('keeps an address without a number', async () => {
    const changes = { address: { street: 'rue des Lilas' } };
    expect(
      (await keptFrom(JSON.stringify({ cafe: { dateModified: CORRECTION.dateModified, changes } })))?.changes
    ).toStrictEqual(changes);
  });

  it('drops an address without a street', async () => {
    const changes = { address: { houseNumber: '12' } };
    expect(
      (await keptFrom(JSON.stringify({ cafe: { dateModified: CORRECTION.dateModified, changes } })))?.changes
    ).toStrictEqual({});
  });

  it('drops a text with spaces around', async () => {
    const changes = { name: ' Café ' };
    expect(
      (await keptFrom(JSON.stringify({ cafe: { dateModified: CORRECTION.dateModified, changes } })))?.changes
    ).toStrictEqual({});
  });
});

describe('the simulated account', () => {
  it('is none at first', async () => {
    expect(await firstValueFrom(serviceOf().account())).toBeUndefined();
  });

  it('is the one signed in', async () => {
    const service = serviceOf();
    service.signIn({ displayName: 'Hérisson des Lilas' });
    expect(await firstValueFrom(service.account())).toStrictEqual({ displayName: 'Hérisson des Lilas' });
  });

  it('is none once signed out', async () => {
    const service = serviceOf();
    service.signIn({ displayName: 'Hérisson des Lilas' });
    service.signOut();
    expect(await firstValueFrom(service.account())).toBeUndefined();
  });

  it('is read from the device', async () => {
    const local = storageOf({ 'untracked-openstreetmap-account': JSON.stringify({ displayName: 'Merle' }) });
    expect(await firstValueFrom(serviceOf(local).account())).toStrictEqual({ displayName: 'Merle' });
  });

  it('is none when the device holds no name', async () => {
    const local = storageOf({ 'untracked-openstreetmap-account': JSON.stringify({ displayName: 4 }) });
    expect(await firstValueFrom(serviceOf(local).account())).toBeUndefined();
  });
});

describe('the draft kept while signing in', () => {
  const Draft = { place: 'cafe', changes: { name: 'Café du Canal' } };

  it('is taken back', () => {
    const service = serviceOf();
    service.keepDraft(Draft);
    expect(service.takeDraft()).toStrictEqual(Draft);
  });

  it('is taken once', () => {
    const service = serviceOf();
    service.keepDraft(Draft);
    service.takeDraft();
    expect(service.takeDraft()).toBeUndefined();
  });

  it('is read from the tab', () => {
    const session = storageOf({ 'untracked-correction-draft': JSON.stringify(Draft) });
    expect(serviceOf(storageOf(), session).takeDraft()).toStrictEqual(Draft);
  });

  it('is none without a place', () => {
    const session = storageOf({ 'untracked-correction-draft': JSON.stringify({ ...Draft, place: '' }) });
    expect(serviceOf(storageOf(), session).takeDraft()).toBeUndefined();
  });
});
