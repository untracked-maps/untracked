import { combineLatest, distinctUntilChanged, map, type Observable, of, shareReplay, startWith } from 'rxjs';
import { metresBetween } from '../../../domain/distance';
import { type Freshness, freshnessOf, type Tags } from './freshness';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type GlancePlace = {
  readonly id: string;
  readonly coordinates: Coordinates;
  readonly tags?: Tags;
};

type Access = 'yes' | 'limited' | 'no';

type Rated = {
  readonly average: number;
  readonly count: number;
};

type GlanceColumn =
  | { readonly kind: 'hours' }
  | ({ readonly kind: 'rating' } & Rated)
  | { readonly kind: 'distance'; readonly metres: number }
  | { readonly kind: 'wheelchair'; readonly access: Access }
  | { readonly kind: 'entrance'; readonly fee: 'free' | 'paid' };

type Glance = {
  readonly columns: readonly GlanceColumn[];
  readonly freshness?: Freshness;
};

type GlanceAtPlaceInputs = {
  readonly opened: Observable<GlancePlace | undefined>;
  readonly position: Observable<Coordinates | undefined>;
  readonly hoursShown: Observable<boolean>;
  readonly time: Observable<number>;
  readonly rated?: Observable<Rated | undefined>;
};

const COLUMNS_AT_MOST = 4;

const NOTHING: Glance = { columns: [] };

const isAccess = (value: string | undefined): value is Access => value === 'yes' || value === 'limited' || value === 'no';

const hoursColumn = (shown: boolean): readonly GlanceColumn[] => (shown ? [{ kind: 'hours' }] : []);

const ratingColumn = (rated: Rated | undefined): readonly GlanceColumn[] =>
  rated === undefined ? [] : [{ kind: 'rating', ...rated }];

const distanceColumn = (place: GlancePlace, position: Coordinates | undefined): readonly GlanceColumn[] =>
  position === undefined ? [] : [{ kind: 'distance', metres: metresBetween(position, place.coordinates) }];

const wheelchairColumn = (tags: Tags): readonly GlanceColumn[] => {
  const access = tags['wheelchair'];
  return isAccess(access) ? [{ kind: 'wheelchair', access }] : [];
};

const entranceColumn = (tags: Tags): readonly GlanceColumn[] => {
  switch (tags['fee']) {
    case 'yes':
      return [{ kind: 'entrance', fee: 'paid' }];
    case 'no':
      return [{ kind: 'entrance', fee: 'free' }];
    default:
      return [];
  }
};

const glanceOf = ([place, position, hoursShown, now, rated]: readonly [
  GlancePlace | undefined,
  Coordinates | undefined,
  boolean,
  number,
  Rated | undefined
]): Glance => {
  if (place === undefined) {
    return NOTHING;
  }
  const tags = place.tags ?? {};
  const columns = [
    ...hoursColumn(hoursShown),
    ...ratingColumn(rated),
    ...distanceColumn(place, position),
    ...wheelchairColumn(tags),
    ...entranceColumn(tags)
  ].slice(0, COLUMNS_AT_MOST);
  const freshness = freshnessOf(tags, now);
  return freshness === undefined ? { columns } : { columns, freshness };
};

const sameGlance = (previous: Glance, next: Glance): boolean => JSON.stringify(previous) === JSON.stringify(next);

const glanceAtPlace = ({
  opened,
  position,
  hoursShown,
  time,
  rated = of(undefined)
}: GlanceAtPlaceInputs): Observable<Glance> =>
  combineLatest([opened, position, hoursShown, time, rated]).pipe(
    map(glanceOf),
    startWith(NOTHING),
    distinctUntilChanged(sameGlance),
    shareReplay({ bufferSize: 1, refCount: true })
  );

export { type Access, type Glance, type GlanceColumn, type GlancePlace, glanceAtPlace };
