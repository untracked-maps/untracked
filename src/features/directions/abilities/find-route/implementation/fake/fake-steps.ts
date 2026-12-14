import type { Step, Turn } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthOfShift, type Shift, shiftBetween } from './fake-geometry';

type Heading = Turn | 'ahead';

type Stretch = { readonly from: Coordinates; readonly shift: Shift };

const shiftsAlong = ([first, second, ...others]: readonly [Coordinates, ...Coordinates[]]): readonly Stretch[] =>
  second === undefined ? [] : [{ from: first, shift: shiftBetween(first, second) }, ...shiftsAlong([second, ...others])];

const stretchesOf = (path: readonly [Coordinates, ...Coordinates[]]): readonly Stretch[] =>
  shiftsAlong(path).filter(({ shift }) => Math.round(lengthOfShift(shift)) !== 0);

const headingOf = (previous: Stretch | undefined, { shift }: Stretch): Heading => {
  if (previous === undefined) {
    return 'depart';
  }
  const turn = previous.shift.east * shift.north - previous.shift.north * shift.east;
  if (turn > 0) {
    return 'left';
  }
  return turn < 0 ? 'right' : 'ahead';
};

const stepsAlong = (path: readonly [Coordinates, ...Coordinates[]]): readonly Step[] => {
  const stretches = stretchesOf(path);
  const turns = stretches.map((stretch, index) => ({ stretch, heading: headingOf(stretches[index - 1], stretch) }));
  return turns.flatMap(({ stretch, heading }, index) => {
    if (heading === 'ahead') {
      return [];
    }
    const end = turns.findIndex((next, nextIndex) => nextIndex > index && next.heading !== 'ahead');
    const length = stretches
      .slice(index, end === -1 ? undefined : end)
      .reduce((metres, { shift }) => metres + lengthOfShift(shift), 0);
    return [{ turn: heading, distance: Math.round(length), at: stretch.from }];
  });
};

export { stepsAlong };
