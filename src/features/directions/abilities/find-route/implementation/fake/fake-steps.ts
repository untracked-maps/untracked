import type { Step } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { lengthOfShift, type Shift, shiftBetween } from './fake-geometry';

const SHORTEST_STRETCH = 1;

const stretchesOf = ([first, ...others]: readonly [Coordinates, ...Coordinates[]]): readonly Shift[] =>
  others
    .reduce<{ readonly shifts: readonly Shift[]; readonly previous: Coordinates }>(
      ({ shifts, previous }, point) => ({ shifts: [...shifts, shiftBetween(previous, point)], previous: point }),
      { shifts: [], previous: first }
    )
    .shifts.filter((shift) => lengthOfShift(shift) >= SHORTEST_STRETCH);

const turnBetween = (one: Shift, other: Shift): number => one.east * other.north - one.north * other.east;

const startsRun = (previous: Shift | undefined, stretch: Shift): boolean =>
  previous === undefined || turnBetween(previous, stretch) !== 0;

const straightened = (stretches: readonly Shift[]): readonly Shift[] => {
  const starts = stretches.map((stretch, index) => startsRun(stretches[index - 1], stretch));
  return starts.flatMap((start, index) => {
    if (!start) {
      return [];
    }
    const end = starts.indexOf(true, index + 1);
    return [
      stretches
        .slice(index, end === -1 ? undefined : end)
        .reduce((sum, next) => ({ east: sum.east + next.east, north: sum.north + next.north }), { east: 0, north: 0 })
    ];
  });
};

const stepsAlong = (path: readonly [Coordinates, ...Coordinates[]]): readonly Step[] =>
  straightened(stretchesOf(path)).map((stretch, index, all) => {
    const previous = all[index - 1];
    const distance = Math.round(lengthOfShift(stretch));
    if (previous === undefined) {
      return { turn: 'depart', distance };
    }
    return { turn: turnBetween(previous, stretch) > 0 ? 'left' : 'right', distance };
  });

export { stepsAlong };
