import { firstValueFrom, type Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceList, SavedPlace } from '../../../domain/place-lists';
import { type Backup, backUpPlaces, holdsPlaces, type Opened, type Restored, restoreBackup } from './back-up-places';
import type { TransferLink } from './transfer-places';

const ORSAY: SavedPlace = { id: 'paris-0003', name: 'Orsay', coordinates: { longitude: 2.3265, latitude: 48.86 } };
const RODIN: SavedPlace = { id: 'paris-0004', name: 'Rodin', coordinates: { longitude: 2.3158, latitude: 48.8553 } };
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [ORSAY] };
const BACKUP: Backup = {
  link: {
    lists: [{ name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [ORSAY], favourites: true }],
    own: []
  },
  date: '2026-12-06'
};
const RESTORED: Restored = {
  kind: 'restored',
  transfer: {
    lists: [{ name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [ORSAY], favourites: true }],
    shortcuts: { own: [] }
  },
  missing: { places: 0, from: [] },
  date: '2026-12-06'
};
const PLAIN: Opened = { kind: 'plain', backup: BACKUP };
const LOCKED: Opened = { kind: 'locked' };

const written = (lists: readonly PlaceList[], password: string | undefined): Promise<string | undefined> =>
  firstValueFrom(
    backUpPlaces({
      writeBackup: (backup) => of(JSON.stringify(backup)),
      lock: (content, locking) => of(`${locking}:${content}`),
      favouritesName: 'Favoris'
    })(of({ kept: { lists, shortcuts: { own: [] } }, date: '2026-12-06', password }))
  );

type Read = {
  readonly knownPlaces?: () => Observable<readonly SavedPlace[]>;
  readonly size?: number;
  readonly content?: () => Observable<string>;
  readonly password?: string;
  readonly opened?: ReadonlyMap<string, Opened>;
  readonly unlocked?: string;
};

const restored = ({
  knownPlaces = (): Observable<readonly SavedPlace[]> => of([ORSAY, RODIN]),
  size = 1,
  content = (): Observable<string> => of('file'),
  password,
  opened = new Map([['file', PLAIN]]),
  unlocked
}: Read): Promise<Restored> =>
  firstValueFrom(
    restoreBackup({
      knownPlaces,
      readBackup: (read) => of(opened.get(read) ?? LOCKED),
      unlock: () => of(unlocked)
    })(of({ size, content, password }))
  );

const earlier = (link: TransferLink): Promise<Restored> =>
  restored({ opened: new Map([['file', { kind: 'plain', backup: { ...BACKUP, link } }]]) });

describe('backing up their places', () => {
  it('writes every list with the day of the backup', async () => {
    expect(await written([FAVOURITES], undefined)).toBe(JSON.stringify(BACKUP));
  });

  it('locks the file with the password', async () => {
    expect(await written([FAVOURITES], 'rue des Martyrs')).toBe(`rue des Martyrs:${JSON.stringify(BACKUP)}`);
  });

  it('is offered once a place is saved', () => {
    expect(holdsPlaces({ lists: [FAVOURITES], shortcuts: { own: [] } })).toBe(true);
  });

  it('is not offered when nothing is saved', () => {
    expect(holdsPlaces({ lists: [{ ...FAVOURITES, places: [] }], shortcuts: { own: [] } })).toBe(false);
  });

  it('writes nothing when nothing is saved', async () => {
    expect(await written([{ ...FAVOURITES, places: [] }], undefined)).toBeUndefined();
  });
});

describe('restoring a backup', () => {
  it('gives back the lists and the day of a plain backup', async () => {
    expect(await restored({})).toStrictEqual(RESTORED);
  });

  it('asks for the password of a locked backup', async () => {
    expect(await restored({ opened: new Map() })).toStrictEqual({ kind: 'protected' });
  });

  it('gives back the lists of a backup unlocked by its password', async () => {
    expect(
      await restored({ password: 'rue des Martyrs', opened: new Map([['plain', PLAIN]]), unlocked: 'plain' })
    ).toStrictEqual(RESTORED);
  });

  it('tells a wrong password', async () => {
    expect(await restored({ password: 'rue de Rivoli', opened: new Map() })).toStrictEqual({ kind: 'wrong password' });
  });

  it('refuses a locked file that holds another locked file', async () => {
    expect(await restored({ password: 'rue des Martyrs', opened: new Map(), unlocked: 'locked' })).toStrictEqual({
      kind: 'not a backup'
    });
  });

  it('refuses a file that cannot be read', async () => {
    expect(await restored({ content: () => throwError(() => new Error('Not a backup.')) })).toStrictEqual({
      kind: 'not a backup'
    });
  });

  it('gives back what the app still knows of a backup by identifiers alone', async () => {
    expect(
      await earlier({
        lists: [{ name: 'Musées', icon: 'star', colour: '#E0862F', places: [{ id: 'paris-0003' }, { id: 'W1' }] }],
        home: { id: 'W1' },
        work: { id: 'paris-0003' },
        own: [{ name: 'Foot', icon: 'sport', place: { id: 'W2' } }]
      })
    ).toStrictEqual({
      kind: 'restored',
      transfer: {
        lists: [{ name: 'Musées', icon: 'star', colour: '#E0862F', places: [ORSAY] }],
        shortcuts: { work: ORSAY, own: [] }
      },
      missing: { places: 2, from: [{ name: 'Musées' }, 'home', { name: 'Foot' }] },
      date: '2026-12-06'
    });
  });

  it('gives back the shortcuts the app still knows, and tells a missing work', async () => {
    expect(
      await earlier({
        lists: [],
        home: { id: 'paris-0003' },
        work: { id: 'W1' },
        own: [{ name: 'Foot', icon: 'sport', place: { id: 'paris-0003' } }]
      })
    ).toStrictEqual({
      kind: 'restored',
      transfer: { lists: [], shortcuts: { home: ORSAY, own: [{ name: 'Foot', icon: 'sport', place: ORSAY }] } },
      missing: { places: 1, from: ['work'] },
      date: '2026-12-06'
    });
  });

  it('reads a file of 10 MB', async () => {
    expect(await restored({ size: 10_000_000 })).toStrictEqual(RESTORED);
  });

  it('refuses a file over 10 MB', async () => {
    expect(await restored({ size: 10_000_001 })).toStrictEqual({ kind: 'not a backup' });
  });
});

describe('restoring places the app may still know', () => {
  it('gives back a place as the app knows it today', async () => {
    const renamed = { ...ORSAY, name: "Musée d'Orsay" };
    expect(await restored({ knownPlaces: () => of([RODIN, renamed]) })).toStrictEqual({
      ...RESTORED,
      transfer: {
        lists: [{ name: 'Favoris', icon: 'heart', colour: '#D63A7A', places: [renamed], favourites: true }],
        shortcuts: { own: [] }
      }
    });
  });

  it('refuses a backup that names places by identifiers when those of the app cannot be loaded', async () => {
    const link: TransferLink = {
      lists: [{ name: 'Musées', icon: 'star', colour: '#E0862F', places: [ORSAY, { id: 'W1' }] }],
      own: []
    };
    expect(
      await restored({
        knownPlaces: () => throwError(() => new Error('Offline.')),
        opened: new Map([['file', { kind: 'plain', backup: { ...BACKUP, link } }]])
      })
    ).toStrictEqual({ kind: 'not a backup' });
  });

  it('gives back the places of the file when those of the app cannot be loaded', async () => {
    expect(await restored({ knownPlaces: () => throwError(() => new Error('Offline.')) })).toStrictEqual(RESTORED);
  });
});

describe('the categories of a backup', () => {
  it('are given back', async () => {
    const categories = [{ category: 'parks' }];
    expect(await earlier({ lists: [], own: [], categories })).toMatchObject({ transfer: { categories } });
  });
});
