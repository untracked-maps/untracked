import type { FindFound, Found } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import type { BearsEveryWord } from './bearing';

type FindPlaces = FindFound;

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
    })
  | (Told & { readonly kind: 'not-found'; readonly query: string })
  | { readonly kind: 'unavailable' };

type Index =
  | { readonly kind: 'ready'; readonly findPlaces: FindPlaces; readonly bearsEveryWord: BearsEveryWord }
  | { readonly kind: 'unavailable' };

export type { FindPlaces, Index, SearchState, Told };
