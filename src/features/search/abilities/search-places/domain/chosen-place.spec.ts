import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import { addressesChosenAt, type ChoiceOrigin, chosenOpened } from './chosen-place';

type Chosen = Pick<Found, 'kind' | 'coordinates'>;

const BAC = { longitude: 2.3262, latitude: 48.8585 };

const GERMAIN = { longitude: 2.333, latitude: 48.854 };

const CHOSEN: Readonly<Record<string, Chosen>> = {
  a: { kind: 'address', coordinates: BAC },
  s: { kind: 'street', coordinates: BAC },
  g: { kind: 'shared-spot', coordinates: BAC },
  d: { kind: 'district', coordinates: GERMAIN },
  p: { kind: 'museum', coordinates: BAC }
};

const scheduler = (): TestScheduler => new TestScheduler((actual, wanted) => expect(actual).toEqual(wanted));

describe('where an address chosen stands', () => {
  it('is told for an address', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(addressesChosenAt(cold('a', CHOSEN))).toBe('b', { b: BAC });
    });
  });

  it('is told for a street', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(addressesChosenAt(cold('s', CHOSEN))).toBe('b', { b: BAC });
    });
  });

  it('is told for a shared position', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(addressesChosenAt(cold('g', CHOSEN))).toBe('b', { b: BAC });
    });
  });

  it('is left to the sheet of a place', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(addressesChosenAt(cold('p', CHOSEN))).toBe('-');
    });
  });

  it('is told apart for a district', () => {
    scheduler().run(({ cold, expectObservable }) => {
      expectObservable(addressesChosenAt(cold('d', CHOSEN))).toBe('-');
    });
  });
});

const RESULT = {
  id: 'result',
  name: 'Saint-Germain',
  address: { postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: BAC
};

const openedWith = (chosen: Parameters<ReturnType<typeof chosenOpened>>[0], from: ChoiceOrigin): unknown => {
  const opened: unknown[] = [];
  chosenOpened({
    spot: (spot) => {
      opened.push({ spot });
    },
    shared: (shared) => {
      opened.push({ shared });
    },
    district: (district) => {
      opened.push({ district });
    },
    place: (place) => {
      opened.push({ place });
    }
  })(chosen, from);
  return opened;
};

const openedBy = (kind: string, from: ChoiceOrigin): unknown => openedWith({ ...RESULT, kind }, from);

describe('what a result chosen opens', () => {
  it('is the card of the spot of an address, with its address', () => {
    expect(openedBy('address', 'search')).toEqual([{ spot: { spot: BAC, address: RESULT.address } }]);
  });

  it('is the card of the spot of a street, with its address', () => {
    expect(openedBy('street', 'search')).toEqual([{ spot: { spot: BAC, address: RESULT.address } }]);
  });

  it('is the card of a shared position, with its name', () => {
    expect(openedBy('shared-spot', 'search')).toEqual([{ shared: { spot: BAC, name: 'Saint-Germain' } }]);
  });

  it('is the card of a shared position without an address', () => {
    expect(openedWith({ id: 'gladines', name: 'Chez Gladines', kind: 'shared-spot', coordinates: BAC }, 'search')).toEqual([
      { shared: { spot: BAC, name: 'Chez Gladines' } }
    ]);
  });

  it('is the sheet of a district, named with its postal code and locality', () => {
    expect(openedBy('district', 'search')).toEqual([
      { district: { name: 'Saint-Germain', postalCode: '75007', addressLocality: 'Paris', coordinates: BAC } }
    ]);
  });

  it('is the sheet of a place, telling where it was chosen and what the search knows of it', () => {
    expect(openedBy('museum', 'kind list')).toEqual([
      { place: { id: 'result', from: 'kind list', known: { ...RESULT, kind: 'museum' } } }
    ]);
  });
});
