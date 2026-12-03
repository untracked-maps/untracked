import type { MapLink } from '../../domain/map-link';
import { coordinatesIn, groupedCoordinates, namedLink, pointOf } from './link-parts';

const appleLink = ({ searchParams }: URL): MapLink | undefined => {
  const name = searchParams.get('q') ?? searchParams.get('name') ?? searchParams.get('address') ?? undefined;
  const at = groupedCoordinates(coordinatesIn(searchParams.get('ll') ?? searchParams.get('coordinate')));
  return at === undefined ? namedLink(name) : pointOf(at, name);
};

export { appleLink };
