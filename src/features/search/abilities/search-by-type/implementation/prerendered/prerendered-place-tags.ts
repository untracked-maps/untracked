import { catchError, combineLatest, defer, map, type Observable, of, shareReplay } from 'rxjs';
import type { LoadPlaces, Place } from '../../../../domain/place';

type FetchDetails = () => Promise<Response>;

type Tags = NonNullable<Place['tags']>;

type TagsById = ReadonlyMap<string, Tags>;

const NO_TAGS: TagsById = new Map();

const isFields = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null;

const textsOf = (value: Readonly<Record<string, unknown>>): Tags =>
  Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));

const tagsOf = (value: unknown): readonly (readonly [string, Tags])[] =>
  isFields(value) && typeof value['id'] === 'string' && isFields(value['tags']) ? [[value['id'], textsOf(value['tags'])]] : [];

const tagsIn = (file: unknown): TagsById => new Map(Array.isArray(file) ? file.flatMap(tagsOf) : []);

const contentOf = async (response: Response): Promise<unknown> => {
  if (!response.ok) {
    throw new Error(response.statusText);
  }
  return await response.json();
};

const withTags =
  (tags: TagsById) =>
  (place: Place): Place => {
    const found = tags.get(place.id);
    return found === undefined ? place : { ...place, tags: found };
  };

const prerenderedPlaceTags = (loadPlaces: LoadPlaces, fetchDetails: FetchDetails): LoadPlaces => {
  const tags$: Observable<TagsById> = defer(async () => contentOf(await fetchDetails())).pipe(map(tagsIn), shareReplay(1));
  return () =>
    combineLatest([loadPlaces(), tags$.pipe(catchError(() => of(NO_TAGS)))]).pipe(
      map(([places, tags]) => places.map(withTags(tags)))
    );
};

export { prerenderedPlaceTags };
