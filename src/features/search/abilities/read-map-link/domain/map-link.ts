import type { Coordinates } from '../../../domain/place';

type MapLink =
  | { readonly kind: 'point'; readonly at: Coordinates; readonly name?: string }
  | { readonly kind: 'view'; readonly at: Coordinates; readonly zoom: number }
  | { readonly kind: 'name'; readonly name: string }
  | { readonly kind: 'short' };

type ReadLink = (text: string) => MapLink | undefined;

export type { MapLink, ReadLink };
