import type { Observable } from 'rxjs';
import type { FindFound, Found } from '../../../domain/found';
import type { Coordinates, Place, PostalAddress } from '../../../domain/place';
import type { BearsEveryWord } from './bearing';

type FindPlaces = FindFound;

type SavedList = {
  readonly name: string;
  readonly icon: string;
  readonly colour: string;
};

type SavedPlace = {
  readonly id: string;
  readonly name: string;
  readonly coordinates: Coordinates;
  readonly kind?: string;
  readonly address?: PostalAddress;
  readonly list: SavedList;
};

type Shown = {
  readonly places: readonly Found[];
  readonly saved?: ReadonlyMap<string, SavedList>;
};

type Mine = {
  readonly lead: (query: string, reference: Coordinates) => (places: readonly Found[]) => Shown;
};

type IndexMine = (known: ReadonlyMap<string, Place>, saved: readonly SavedPlace[]) => Observable<Mine>;

type Told = { readonly online?: 'failed' };

type SearchState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'searching'; readonly query: string }
  | (Told & {
      readonly kind: 'found';
      readonly query: string;
      readonly places: readonly Found[];
      readonly from: Coordinates;
      readonly brand?: string | undefined;
      readonly saved?: ReadonlyMap<string, SavedList>;
    })
  | (Told & { readonly kind: 'not-found'; readonly query: string })
  | { readonly kind: 'unavailable' };

type Index =
  | {
      readonly kind: 'ready';
      readonly findPlaces: FindPlaces;
      readonly bearsEveryWord: BearsEveryWord;
      readonly known: ReadonlyMap<string, Place>;
    }
  | { readonly kind: 'unavailable' };

export type { FindPlaces, Index, IndexMine, Mine, SavedList, SavedPlace, SearchState, Shown, Told };
