import type { Line } from '../../domain/itinerary';

type FakeLine = Line & {
  readonly every: number;
  readonly stopsEvery: number;
  readonly metresPerMinute: number;
  readonly headsigns: readonly [string, ...string[]];
};

type Lines = readonly [FakeLine, ...FakeLine[]];

const SUBWAY = { kind: 'subway', textColor: 'FFFFFF', every: 3, stopsEvery: 2, metresPerMinute: 450 } as const;
const RAIL = { kind: 'rail', textColor: 'FFFFFF', every: 10, stopsEvery: 4, metresPerMinute: 800 } as const;
const BUS = { kind: 'bus', textColor: 'FFFFFF', every: 8, stopsEvery: 2, metresPerMinute: 250 } as const;

const SUBWAYS: Lines = [
  { ...SUBWAY, name: '21', color: '7B3FA0', headsigns: ['Val-Fleuri', 'Bois-Joli'] },
  { ...SUBWAY, name: '22', color: '00796B', headsigns: ['Les Marronniers', 'Plaine Haute'] },
  { ...SUBWAY, name: '23', color: 'B04A00', headsigns: ['Coteaux Verts', 'Butte Saulnier'] }
];

const RAILS: Lines = [
  { ...RAIL, name: 'F', color: '2D5F8B', headsigns: ['Vallée Haute', 'Grand Champ'] },
  { ...RAIL, name: 'G', color: 'A1124A', headsigns: ['Bois Clairet', 'Rives Basses'] }
];

const BUSES: Lines = [
  { ...BUS, name: '990', color: '3D4F5C', headsigns: ['Mail Aubert', 'Val Vernier'] },
  { ...BUS, name: '991', color: '6B4E16', headsigns: ['Pré Fleuri', 'Cour des Saules'] }
];

const TRAMS: Lines = [
  {
    kind: 'tram',
    name: '21',
    color: '4A6B1F',
    textColor: 'FFFFFF',
    every: 6,
    stopsEvery: 2,
    metresPerMinute: 300,
    headsigns: ['Parc Joliot', 'Croix Verte']
  }
];

const picked = <T>(items: readonly [T, ...T[]], rank: number): T =>
  items.reduce((chosen, item, index) => (index === rank % items.length ? item : chosen));

const lineOf = ({ kind, name, color, textColor }: FakeLine): Line => ({ kind, name, color, textColor });

export { BUSES, type FakeLine, lineOf, picked, RAILS, SUBWAYS, TRAMS };
