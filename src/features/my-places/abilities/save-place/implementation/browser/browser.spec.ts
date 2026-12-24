import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { PlaceLists } from '../../../../domain/place-lists';
import { listsElsewhere, localLists } from './local-lists';

const KEY = 'untracked-maps.my-places';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'> & { readonly kept: () => string | undefined };

const deviceKeeping = (text?: string): DeviceStorage => {
  const values = new Map(text === undefined ? [] : [[KEY, text]]);
  return {
    kept: () => values.get(KEY),
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value): void => {
      values.set(key, value);
    }
  };
};

const storedWith = (value: unknown): DeviceStorage => deviceKeeping(JSON.stringify(value));

const readFrom = (storage: DeviceStorage): Promise<PlaceLists> => firstValueFrom(localLists(storage).storedLists());

const PALAIS = { id: 'node/1', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const LISTS: PlaceLists = [
  { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [PALAIS] },
  { id: 'list-12', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [] }
];

const FAVOURITES = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const placesRead = async (places: unknown): Promise<unknown> =>
  (await readFrom(storedWith([{ ...FAVOURITES, places }])))[0]?.places;

const listsRead = async (lists: unknown): Promise<readonly string[]> => (await readFrom(storedWith(lists))).map(({ id }) => id);

describe('the lists kept on this device', () => {
  it('are none on a first visit', async () => {
    expect(await readFrom(deviceKeeping())).toEqual([]);
  });

  it('are read as an earlier visit kept them', async () => {
    expect(await readFrom(storedWith(LISTS))).toStrictEqual(LISTS);
  });

  it('are read when asked, not before', async () => {
    const storage = deviceKeeping();
    const lists$ = localLists(storage).storedLists();
    storage.setItem(KEY, JSON.stringify(LISTS));
    expect(await firstValueFrom(lists$)).toStrictEqual(LISTS);
  });

  it('are kept under their own key', async () => {
    const storage = deviceKeeping();
    await firstValueFrom(localLists(storage).storeLists(LISTS));
    expect(storage.kept()).toBe(JSON.stringify(LISTS));
  });

  it('are kept only once asked', () => {
    const storage = deviceKeeping();
    localLists(storage).storeLists(LISTS);
    expect(storage.kept()).toBeUndefined();
  });
});

describe('the lists kept by another version', () => {
  it('are none when what is kept is not JSON', async () => {
    expect(await readFrom(deviceKeeping('[{'))).toEqual([]);
  });

  it('are none when what is kept is not a list', async () => {
    expect(await readFrom(storedWith(FAVOURITES))).toEqual([]);
  });

  it('skip what is not an object', async () => {
    expect(await listsRead(['favourites', null, FAVOURITES])).toStrictEqual(['favourites']);
  });

  it('skip a list whose identifier is not text', async () => {
    expect(await listsRead([{ ...FAVOURITES, id: 3 }])).toStrictEqual([]);
  });

  it('skip a list whose identifier this version does not make', async () => {
    expect(
      await listsRead([
        { ...FAVOURITES, id: 'list-01' },
        { ...FAVOURITES, id: 'my-list-1' },
        { ...FAVOURITES, id: 'list-1x' }
      ])
    ).toStrictEqual([]);
  });

  it('skip a list given twice', async () => {
    expect(await listsRead([FAVOURITES, { ...FAVOURITES, id: 'list-1' }, FAVOURITES])).toStrictEqual(['favourites', 'list-1']);
  });

  it('skip a list with an unknown icon', async () => {
    expect(await listsRead([{ ...FAVOURITES, icon: 'skull' }])).toStrictEqual([]);
  });

  it('skip a list with an unknown colour', async () => {
    expect(await listsRead([{ ...FAVOURITES, colour: '#000000' }])).toStrictEqual([]);
  });

  it('skip a list whose colour is not text', async () => {
    expect(await listsRead([{ ...FAVOURITES, colour: 0xd6_3a_7a }])).toStrictEqual([]);
  });

  it('read a name that is not text as no name', async () => {
    expect((await readFrom(storedWith([{ ...FAVOURITES, name: 7 }])))[0]).toStrictEqual(FAVOURITES);
  });
});

describe('the saved places kept with a place given twice', () => {
  it('keep once a place given twice, and every other place', async () => {
    const louvre = { ...PALAIS, id: 'louvre', name: 'Louvre' };
    expect(await placesRead([PALAIS, louvre, { ...PALAIS, name: 'Palais' }])).toStrictEqual([PALAIS, louvre]);
  });
});

describe('the saved places kept by another version', () => {
  it('read places that are not a list as none', async () => {
    expect(await placesRead('node/1')).toStrictEqual([]);
  });

  it('skip a place whose identifier is not text', async () => {
    expect(await placesRead([{ ...PALAIS, id: 1 }])).toStrictEqual([]);
  });

  it('skip a place whose name is not text', async () => {
    expect(await placesRead([{ ...PALAIS, name: null }])).toStrictEqual([]);
  });

  it('skip a place without coordinates', async () => {
    expect(await placesRead([{ id: 'node/1', name: 'Grand Palais' }])).toStrictEqual([]);
  });

  it('skip a place whose longitude is not a number', async () => {
    expect(await placesRead([{ ...PALAIS, coordinates: { longitude: '2.3', latitude: 48.8 } }])).toStrictEqual([]);
  });

  it('skip a place off the globe east or west', async () => {
    expect(await placesRead([{ ...PALAIS, coordinates: { longitude: -180.5, latitude: 48.8 } }])).toStrictEqual([]);
  });

  it('skip a place off the globe north or south', async () => {
    expect(await placesRead([{ ...PALAIS, coordinates: { longitude: 2.3, latitude: 90.5 } }])).toStrictEqual([]);
  });

  it('read a place at the edges of the globe', async () => {
    expect(await placesRead([{ ...PALAIS, coordinates: { longitude: 180, latitude: -90 } }])).toStrictEqual([
      { ...PALAIS, coordinates: { longitude: 180, latitude: -90 } }
    ]);
  });

  it('skip the fields they do not know', async () => {
    expect(await placesRead([{ ...PALAIS, phone: '+33 1', coordinates: { ...PALAIS.coordinates, z: 1 } }])).toStrictEqual([
      PALAIS
    ]);
  });

  it('read the last use of a list and the day a place was added', async () => {
    expect((await readFrom(storedWith([{ ...FAVOURITES, used: 1, addedOn: '2026-12-04' }])))[0]).toStrictEqual({
      ...FAVOURITES,
      used: 1,
      addedOn: '2026-12-04'
    });
  });
});

describe('the lists kept by another tab', () => {
  it('are told once written', () => {
    const host = new EventTarget();
    const told: unknown[] = [];
    listsElsewhere(host).subscribe((written) => {
      told.push(written);
    });
    host.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }));
    expect(told).toHaveLength(1);
  });
});
