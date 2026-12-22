type Position = { readonly longitude: number; readonly latitude: number };

type FakeBikeStation = {
  readonly id: string;
  readonly name: string;
  readonly at: Position;
  readonly renting: boolean;
  readonly vehicles: number;
  readonly electric?: number;
  readonly docks?: number;
};

const FAKE_BIKE_SHARE = { name: 'Vélib’', url: 'https://www.velib-metropole.fr/' };

const STREETS: readonly string[] = [
  'Square Durand',
  'Rue Martin',
  'Place des Lilas',
  'Rue Lemoine',
  'Quai Bernard',
  'Rue des Peupliers',
  'Place Carnot',
  'Rue Mercier',
  'Rue Fontaine',
  'Avenue Moreau',
  'Rue des Tilleuls'
];

const FIRST = { longitude: 2.221, latitude: 48.811 };
const STEP = { longitude: 0.0055, latitude: 0.0036 };
const COLUMNS = 45;
const ROWS = 28;

const SEED = { square: 7919, line: 104_729, modulus: 1_000_003 };
const SHIFT_STEPS = 7;
const STEPS_PER_CELL = 12;
const MOST_VEHICLES = 24;
const ELECTRIC_PARTS = 7;
const MOST_DOCKS = 30;
const ONE_NOT_RENTING_IN = 41;
const ONE_WITHOUT_DETAIL_IN = 13;

const seedOf = (rank: number): number => (rank * rank * SEED.square + rank * SEED.line) % SEED.modulus;

const streetAt = (index: number): string | undefined => STREETS[index % STREETS.length];

const nameOf = (rank: number, seed: number): string =>
  `${streetAt(rank)} - ${streetAt(rank + 1 + (seed % (STREETS.length - 1)))}`;

const countsOf = (seed: number, vehicles: number): Pick<FakeBikeStation, 'electric' | 'docks'> =>
  seed % ONE_WITHOUT_DETAIL_IN === 0
    ? {}
    : { electric: Math.floor((vehicles * (seed % ELECTRIC_PARTS)) / ELECTRIC_PARTS), docks: seed % MOST_DOCKS };

const stationAt = (_: unknown, rank: number): FakeBikeStation => {
  const seed = seedOf(rank);
  const vehicles = seed % MOST_VEHICLES;
  const shiftOf = (steps: number): number => (steps % SHIFT_STEPS) / STEPS_PER_CELL;
  return {
    id: `fake-bike-station-${rank}`,
    name: nameOf(rank, seed),
    at: {
      longitude: FIRST.longitude + STEP.longitude * ((rank % COLUMNS) + shiftOf(seed)),
      latitude: FIRST.latitude + STEP.latitude * (Math.floor(rank / COLUMNS) + shiftOf(seed + rank))
    },
    renting: seed % ONE_NOT_RENTING_IN !== 0,
    vehicles,
    ...countsOf(seed, vehicles)
  };
};

const fakeBikeStations = (): readonly FakeBikeStation[] => Array.from({ length: COLUMNS * ROWS }, stationAt);

export { FAKE_BIKE_SHARE, type FakeBikeStation, fakeBikeStations };
