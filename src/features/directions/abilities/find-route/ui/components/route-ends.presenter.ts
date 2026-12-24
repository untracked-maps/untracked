import { reachedAt } from '../../domain/entrances';
import type { Directions } from '../../domain/find-route';
import type { Coordinates, Endpoint } from '../../domain/trip';

type EndMark = { readonly kind: 'start' | 'arrival' | 'position'; readonly at: Coordinates };

const markOf = (end: Endpoint, chosen: 'start' | 'arrival', position: Coordinates | undefined): readonly EndMark[] => {
  if (end.kind === 'point') {
    return [{ kind: chosen, at: reachedAt(end) }];
  }
  return position === undefined ? [] : [{ kind: 'position', at: position }];
};

const endMarksOf = (directions: Directions): readonly EndMark[] => {
  if (directions.kind === 'closed') {
    return [];
  }
  const { from, to } = directions.trip;
  const legs = directions.kind === 'routed' ? directions.routes[directions.mode]?.legs : undefined;
  return [...markOf(from, 'start', legs?.[0].path[0]), ...markOf(to, 'arrival', legs?.at(-1)?.path.at(-1))];
};

export { type EndMark, endMarksOf };
