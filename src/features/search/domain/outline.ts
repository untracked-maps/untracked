import type { Observable } from 'rxjs';
import type { Coordinates } from './place';

type Outline = readonly Coordinates[];

type KnownOutline = {
  readonly name: string;
  readonly postalCode: string;
  readonly outline: Outline;
};

type LoadOutlines = () => Observable<readonly KnownOutline[]>;

export type { KnownOutline, LoadOutlines, Outline };
