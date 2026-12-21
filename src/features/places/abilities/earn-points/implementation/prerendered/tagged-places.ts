import { map, type Observable } from 'rxjs';
import type { Coordinates } from '../../../../domain/distance';
import type { NearbyPlace } from '../../domain/to-do-nearby';

type TaggedPlace = {
  readonly id: string;
  readonly name: string;
  readonly kind?: string;
  readonly coordinates: Coordinates;
  readonly tags?: Readonly<Partial<Record<string, string>>>;
};

const nearbyOf = ({ id, name, kind, coordinates, tags }: TaggedPlace): NearbyPlace => {
  const openingHours = tags?.['opening_hours'];
  return {
    id,
    name,
    coordinates,
    ...(kind === undefined ? {} : { kind }),
    ...(openingHours === undefined ? {} : { openingHours })
  };
};

const taggedPlaces = (load: () => Observable<readonly TaggedPlace[]>) => (): Observable<readonly NearbyPlace[]> =>
  load().pipe(map((places) => places.map(nearbyOf)));

export { taggedPlaces };
