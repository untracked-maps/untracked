import { map, type Observable } from 'rxjs';
import { type Found, isSpot, type Named } from '../../../domain/found';
import { type Coordinates, PLACE_KINDS, type Place, type PlaceKind } from '../../../domain/place';
import { isDouble, isSameAs } from './doubles';
import type { IndexPlaces } from './search-places';
import type { FindPlaces, IndexMine, Mine, SavedList, SavedPlace, Shown } from './search-state';

const MOST_FIRST = 3;

const MOST_RESULTS = 7;

const KINDS: ReadonlySet<string> = new Set(PLACE_KINDS);

const isPlaceKind = (kind: string | undefined): kind is PlaceKind => kind !== undefined && KINDS.has(kind);

const foundOnline = ({ id, name, coordinates, kind, address }: SavedPlace): readonly Named[] => {
  if (kind === 'shared-spot') {
    return [{ id, name, kind, coordinates, fame: 0, ...(address === undefined ? {} : { address }) }];
  }
  return isPlaceKind(kind) && address !== undefined ? [{ id, name, kind, address, coordinates, fame: 0 }] : [];
};

const placesOfSaved =
  (known: ReadonlyMap<string, Place>) =>
  (saved: SavedPlace): readonly Named[] => {
    const place = known.get(saved.id);
    return place === undefined ? foundOnline(saved) : [place];
  };

const listOf =
  (saved: readonly SavedPlace[]) =>
  (found: Found): readonly (readonly [string, SavedList])[] => {
    const list = saved.find(isSameAs(found))?.list;
    return list === undefined ? [] : [[found.id, list]];
  };

const isAddressed = (found: Found): boolean => !('fame' in found);

const onlyAddresses = (places: readonly Found[]): boolean => places.length > 0 && places.every(isAddressed);

const leadOf =
  (find: FindPlaces, saved: readonly SavedPlace[]) =>
  (query: string, reference: Coordinates) =>
  (places: readonly Found[]): Shown => {
    const first = onlyAddresses(places) ? [] : find(query, reference).slice(0, MOST_FIRST);
    const shown = [...first, ...places.filter((found) => !isDouble(first.filter((one) => !isSpot(one)))(found))].slice(
      0,
      MOST_RESULTS
    );
    const lists = new Map(shown.flatMap(listOf(saved)));
    return lists.size === 0 ? { places: shown } : { places: shown, saved: lists };
  };

const mineOf =
  (indexSaved: IndexPlaces): IndexMine =>
  (known: ReadonlyMap<string, Place>, saved: readonly SavedPlace[]): Observable<Mine> =>
    indexSaved(saved.flatMap(placesOfSaved(known))).pipe(map((find) => ({ lead: leadOf(find, saved) })));

export { mineOf };
