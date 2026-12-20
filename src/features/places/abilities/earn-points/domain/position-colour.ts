import { concatMap, filter, map, merge, type Observable, take } from 'rxjs';
import { COLOURS, type Colour } from './colour';
import { type KeptContributions, type Level, THRESHOLDS, totalOf } from './earn-points';

type Swatch = {
  readonly colour: Colour;
  readonly level: Level | undefined;
  readonly from: number;
  readonly unlocked: boolean;
};

type PositionColourPorts = {
  readonly keptColour: () => Observable<Colour>;
  readonly keepColour: (colour: Colour) => Observable<unknown>;
  readonly keptContributions: KeptContributions;
};

type PositionColourInputs = {
  readonly choices: Observable<Colour>;
};

const LEVEL_OF: Readonly<Record<Colour, Level | undefined>> = {
  classic: undefined,
  green: 'scout',
  orange: 'ferryman',
  violet: 'lookout',
  red: 'lighthouse'
};

const fromOf = (colour: Colour): number => {
  const level = LEVEL_OF[colour];
  return level === undefined ? 0 : THRESHOLDS[level];
};

const paletteAt = (total: number): readonly Swatch[] =>
  COLOURS.map((colour) => ({ colour, level: LEVEL_OF[colour], from: fromOf(colour), unlocked: fromOf(colour) <= total }));

const COLOUR_OF: Readonly<Record<Level, Colour>> = {
  scout: 'green',
  ferryman: 'orange',
  lookout: 'violet',
  lighthouse: 'red'
};

const colourOf = (level: Level): Colour => COLOUR_OF[level];

const allowed =
  ({ keptContributions, keepColour }: PositionColourPorts) =>
  (colour: Colour): Observable<Colour> =>
    keptContributions().pipe(
      take(1),
      filter((kept) => fromOf(colour) <= totalOf(kept)),
      concatMap(() => keepColour(colour).pipe(take(1))),
      map(() => colour)
    );

const positionColour =
  (ports: PositionColourPorts) =>
  ({ choices }: PositionColourInputs): Observable<Colour> =>
    merge(ports.keptColour().pipe(take(1)), choices.pipe(concatMap(allowed(ports))));

export { colourOf, type PositionColourPorts, paletteAt, positionColour, type Swatch };
