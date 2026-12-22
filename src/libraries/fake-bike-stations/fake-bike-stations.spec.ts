import { describe, expect, it } from 'vitest';
import { type FakeBikeStation, fakeBikeStations } from './fake-bike-stations';

const rounded = ({ at, ...station }: FakeBikeStation): FakeBikeStation => ({
  ...station,
  at: { longitude: Number(at.longitude.toFixed(6)), latitude: Number(at.latitude.toFixed(6)) }
});

const ranked = (...ranks: readonly number[]): readonly FakeBikeStation[] =>
  fakeBikeStations()
    .filter((_, rank) => ranks.includes(rank))
    .map(rounded);

const howMany = (accepts: (station: FakeBikeStation) => boolean): number => fakeBikeStations().filter(accepts).length;

describe('the fake bike stations', () => {
  it('are named, placed and counted from their rank', () => {
    expect(ranked(0, 1, 60, 1259)).toEqual([
      {
        id: 'fake-bike-station-0',
        name: 'Square Durand - Rue Martin',
        at: { longitude: 2.221, latitude: 48.811 },
        renting: false,
        vehicles: 0
      },
      {
        id: 'fake-bike-station-1',
        name: 'Rue Martin - Rue des Tilleuls',
        at: { longitude: 2.228_333, latitude: 48.8125 },
        renting: true,
        vehicles: 16,
        electric: 9,
        docks: 28
      },
      {
        id: 'fake-bike-station-60',
        name: 'Rue des Peupliers - Rue Lemoine',
        at: { longitude: 2.304_417, latitude: 48.8164 },
        renting: false,
        vehicles: 14
      },
      {
        id: 'fake-bike-station-1259',
        name: 'Rue des Peupliers - Rue Lemoine',
        at: { longitude: 2.463, latitude: 48.91 },
        renting: true,
        vehicles: 6,
        electric: 0,
        docks: 18
      }
    ]);
  });

  it('are the same at each reading', () => {
    expect(fakeBikeStations()).toEqual(fakeBikeStations());
  });

  it('bear an identifier of their own each', () => {
    expect(new Set(fakeBikeStations().map(({ id }) => id)).size).toBe(1260);
  });

  it('stand at the corners of eleven streets', () => {
    const streets = fakeBikeStations().flatMap(({ name }) => name.split(' - '));
    expect(new Set(streets)).toEqual(
      new Set([
        'Avenue Moreau',
        'Place Carnot',
        'Place des Lilas',
        'Quai Bernard',
        'Rue Fontaine',
        'Rue Lemoine',
        'Rue Martin',
        'Rue Mercier',
        'Rue des Peupliers',
        'Rue des Tilleuls',
        'Square Durand'
      ])
    );
  });

  it('are never named after one street twice', () => {
    expect(howMany(({ name }) => new Set(name.split(' - ')).size < 2)).toBe(0);
  });

  it('stay within the network', () => {
    expect(
      howMany(
        ({ at: { longitude, latitude } }) => longitude < 2.22 || longitude > 2.47 || latitude < 48.81 || latitude > 48.912
      )
    ).toBe(0);
  });

  it.each([
    ['have no bike', 53, ({ vehicles }: FakeBikeStation): boolean => vehicles === 0],
    ['have no free dock', 41, ({ docks }: FakeBikeStation): boolean => docks === 0],
    ['do not rent', 38, ({ renting }: FakeBikeStation): boolean => !renting],
    [
      'tell only how many bikes they have',
      110,
      ({ electric, docks }: FakeBikeStation): boolean => (electric ?? docks) === undefined
    ]
  ])('sometimes %s', (_, count, accepts) => {
    expect(howMany(accepts)).toBe(count);
  });

  it('never have more electric bikes than bikes', () => {
    expect(howMany(({ electric = 0, vehicles }) => electric > vehicles)).toBe(0);
  });
});
