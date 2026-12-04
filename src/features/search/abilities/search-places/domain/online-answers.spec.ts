import { map, type Observable, of, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import type { Found } from '../../../domain/found';
import type { Coordinates, Place } from '../../../domain/place';
import { onlineAnswers } from './online-answers';

const NEAR: Coordinates = { longitude: 2.3522, latitude: 48.8566 };

const place = (id: string, name: string, longitude = NEAR.longitude, latitude = NEAR.latitude): Place => ({
  id,
  name,
  kind: 'museum',
  address: { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude, latitude },
  fame: 0
});

const ZONE: Found = {
  id: '8e',
  name: 'Paris 8e',
  kind: 'district',
  address: { postalCode: '75008', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: NEAR
};

const KNOWN = place('known', 'Grand Palais');

const PETIT_PALAIS = place('N1', 'Petit Palais');

type Options = {
  readonly local?: readonly Found[];
  readonly strong?: boolean;
  readonly online?: Observable<readonly Found[]>;
  readonly covered?: boolean;
};

const answerOf = ({
  local = [KNOWN],
  strong = true,
  online = of([PETIT_PALAIS]),
  covered = true
}: Options): readonly string[] => {
  const ids: string[] = [];
  new TestScheduler((actual, expected) => expect(actual).toEqual(expected)).run(({ flush }) => {
    onlineAnswers({ searchOnline: () => online, covers: () => covered })({
      query: 'palais',
      near: NEAR,
      local,
      strong
    }).subscribe({
      next: (places): void => {
        ids.push(...places.map(({ id }) => id));
      },
      error: (error: unknown): void => {
        ids.push(String(error));
      }
    });
    flush();
  });
  return ids;
};

const later = (milliseconds: number): Observable<readonly Found[]> => timer(milliseconds).pipe(map(() => [PETIT_PALAIS]));

describe('online answers, in order', () => {
  it('adds the places found online after the places that bear every word', () => {
    expect(answerOf({})).toEqual(['known', 'N1']);
  });

  it('puts the places found online first when the app finds the name only misspelt', () => {
    expect(answerOf({ strong: false })).toEqual(['N1', 'known']);
  });

  it('keeps a zone first when the app finds the name', () => {
    expect(answerOf({ local: [KNOWN, ZONE] })).toEqual(['8e', 'known', 'N1']);
  });

  it('keeps a zone first when the app finds the name only misspelt', () => {
    expect(answerOf({ local: [KNOWN, ZONE], strong: false })).toEqual(['8e', 'N1', 'known']);
  });

  it('gives seven places at most', () => {
    expect(
      answerOf({ online: of(['1', '2', '3', '4', '5', '6', '7'].map((id) => place(id, 'Petit Palais', 2.2))) })
    ).toHaveLength(7);
  });
});

describe('online answers, without doubles', () => {
  it('leaves out a place the app knows by its identifier', () => {
    expect(answerOf({ online: of([place('known', 'National Galleries', 2.2)]) })).toEqual(['known']);
  });

  it('leaves out a place of the same name within 250 metres', () => {
    expect(answerOf({ online: of([place('N2', 'GRAND-PALAIS', 2.355)]) })).toEqual(['known']);
  });

  it('keeps a place of the same name 250 metres away, to the metre', () => {
    expect(answerOf({ online: of([place('N2', 'Grand Palais', NEAR.longitude, NEAR.latitude + 0.002_26)]) })).toEqual([
      'known',
      'N2'
    ]);
  });

  it('keeps a place of another name nearby', () => {
    expect(answerOf({})).toEqual(['known', 'N1']);
  });
});

describe('online answers, far away', () => {
  it('keeps a place 25 degrees away', () => {
    expect(answerOf({ online: of([place('N2', 'Petit Palais', NEAR.longitude, NEAR.latitude - 25)]) })).toEqual([
      'known',
      'N2'
    ]);
  });

  it('leaves out a place farther than 25 degrees when the app finds the name', () => {
    expect(answerOf({ online: of([place('N2', 'Petit Palais', NEAR.longitude - 25, NEAR.latitude - 0.1)]) })).toEqual([
      'known'
    ]);
  });

  it('keeps a far place when the app finds the name only misspelt', () => {
    expect(answerOf({ strong: false, online: of([place('N2', 'Petit Palais', -71.2, 46.8)]) })).toEqual(['N2', 'known']);
  });

  it('keeps a far place where the app has no data', () => {
    expect(answerOf({ covered: false, online: of([place('N2', 'Petit Palais', -71.2, 46.8)]) })).toEqual(['known', 'N2']);
  });
});

describe('online answers, given up', () => {
  it('waits less than 4 seconds where the app has data', () => {
    expect(answerOf({ online: later(3999) })).toEqual(['known', 'N1']);
  });

  it('gives up after 4 seconds where the app has data', () => {
    expect(answerOf({ online: later(4001) })).toEqual(['EmptyError: no elements in sequence']);
  });

  it('waits less than 10 seconds where the app has no data', () => {
    expect(answerOf({ covered: false, online: later(9999) })).toEqual(['known', 'N1']);
  });

  it('gives up after 10 seconds where the app has no data', () => {
    expect(answerOf({ covered: false, online: later(10_001) })).toEqual(['EmptyError: no elements in sequence']);
  });
});
