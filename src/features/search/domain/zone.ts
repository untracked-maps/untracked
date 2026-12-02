import type { Coordinates } from './place';

type Bounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type Zone = {
  readonly name: string;
  readonly center: Coordinates;
  readonly bounds: Bounds;
  readonly postcode?: string;
};

type Where = { readonly what: string; readonly zone: Zone } | { readonly what: string; readonly unknown: string };

export type { Bounds, Where, Zone };
