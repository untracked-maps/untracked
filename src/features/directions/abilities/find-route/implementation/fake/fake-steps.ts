import type { Step, Turn } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthOfShift, type Shift, shiftBetween } from './fake-geometry';

type Heading = Turn | 'ahead';

const stretchesOf = (path: readonly [Coordinates, ...Coordinates[]]): readonly Shift[] =>
  path
    .flatMap((point, index) => {
      const next = path[index + 1];
      return next === undefined ? [] : [shiftBetween(point, next)];
    })
    .filter((shift) => Math.round(lengthOfShift(shift)) !== 0);

const headingOf = (previous: Shift | undefined, stretch: Shift): Heading => {
  if (previous === undefined) {
    return 'depart';
  }
  const turn = previous.east * stretch.north - previous.north * stretch.east;
  if (turn > 0) {
    return 'left';
  }
  return turn < 0 ? 'right' : 'ahead';
};

const stepsAlong = (path: readonly [Coordinates, ...Coordinates[]]): readonly Step[] => {
  const stretches = stretchesOf(path);
  const headings = stretches.map((stretch, index) => headingOf(stretches[index - 1], stretch));
  return headings.flatMap((heading, index) => {
    if (heading === 'ahead') {
      return [];
    }
    const end = headings.findIndex((next, nextIndex) => nextIndex > index && next !== 'ahead');
    const length = stretches
      .slice(index, end === -1 ? undefined : end)
      .reduce((metres, stretch) => metres + lengthOfShift(stretch), 0);
    return [{ turn: heading, distance: Math.round(length) }];
  });
};

export { stepsAlong };
