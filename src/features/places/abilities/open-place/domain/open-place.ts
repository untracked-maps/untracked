import {
  catchError,
  concatMap,
  defer,
  distinctUntilChanged,
  endWith,
  filter,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  shareReplay,
  startWith,
  switchMap,
  take
} from 'rxjs';
import { type Area, isCovered } from '../../../domain/coverage';
import type { Tags } from './good-to-know';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type SheetPlace = {
  readonly id: string;
  readonly name: string;
  readonly kind?: string;
  readonly cuisine?: string;
  readonly family?: string;
  readonly address?: PostalAddress;
  readonly phone?: string;
  readonly website?: string;
  readonly menu?: string;
  readonly instagram?: string;
  readonly facebook?: string;
  readonly tags?: Tags;
  readonly coordinates: Coordinates;
  readonly entrances?: readonly Coordinates[];
};

type PostalAddress = {
  readonly houseNumber?: string;
  readonly street?: string;
  readonly postalCode: string;
  readonly addressLocality: string;
  readonly addressCountry: string;
};

type Origin = 'search' | 'kind list' | 'map' | 'link';

type Opening = {
  readonly id: string;
  readonly from: Origin;
  readonly at?: Coordinates;
  readonly known?: SheetPlace;
};

type PlaceSheet =
  | { readonly status: 'closed' }
  | { readonly status: 'open'; readonly place: SheetPlace; readonly from: Origin; readonly outOfArea?: true }
  | { readonly status: 'missing'; readonly at?: Coordinates };

type LoadPlaces = () => Observable<readonly SheetPlace[]>;

type OpenPlacePorts = {
  readonly loadPlaces: LoadPlaces;
  readonly areas: readonly Area[];
};

type OpenPlaceInputs = {
  readonly opened: Observable<Opening>;
  readonly closed: Observable<unknown>;
};

type Copied = 'copied' | 'not copied';

type CopyText = (text: string) => Observable<unknown>;

type CopyAddressPorts = {
  readonly copyText: CopyText;
};

const CLOSED: PlaceSheet = { status: 'closed' };

const openedPlaceOf = (sheet: PlaceSheet): SheetPlace | undefined => (sheet.status === 'open' ? sheet.place : undefined);

const isOpened = (place: SheetPlace | undefined): place is SheetPlace => place !== undefined;

const isOutOfArea = (sheet: PlaceSheet): boolean => sheet.status === 'open' && sheet.outOfArea === true;

const placesOpenedAt = (sheet$: Observable<PlaceSheet>): Observable<Coordinates> =>
  sheet$.pipe(
    map(openedPlaceOf),
    distinctUntilChanged(),
    filter(isOpened),
    map(({ coordinates }) => coordinates)
  );

const notFound = ({ from, at }: Opening): PlaceSheet => {
  if (from !== 'link') {
    return CLOSED;
  }
  return at === undefined ? { status: 'missing' } : { status: 'missing', at };
};

const sheetOfPlace =
  (areas: readonly Area[], from: Origin) =>
  (place: SheetPlace): PlaceSheet =>
    isCovered(areas)(place.coordinates) ? { status: 'open', place, from } : { status: 'open', place, from, outOfArea: true };

const sheetOf =
  (areas: readonly Area[], opening: Opening) =>
  (places: readonly SheetPlace[]): PlaceSheet => {
    const place = places.find(({ id }) => id === opening.id) ?? opening.known;
    return place === undefined ? notFound(opening) : sheetOfPlace(areas, opening.from)(place);
  };

const openPlace = ({ loadPlaces, areas }: OpenPlacePorts): ((inputs: OpenPlaceInputs) => Observable<PlaceSheet>) => {
  const places$ = defer(loadPlaces).pipe(
    take(1),
    catchError(() => of<readonly SheetPlace[]>([])),
    shareReplay(1)
  );
  return ({ opened, closed }: OpenPlaceInputs): Observable<PlaceSheet> =>
    merge(opened.pipe(map((opening) => places$.pipe(map(sheetOf(areas, opening))))), closed.pipe(map(() => of(CLOSED)))).pipe(
      switchMap((sheet) => sheet),
      startWith(CLOSED),
      shareReplay({ bufferSize: 1, refCount: true })
    );
};

const copied =
  ({ copyText }: CopyAddressPorts) =>
  (text: string): Observable<Copied> =>
    copyText(text).pipe(
      ignoreElements(),
      endWith<Copied>('copied'),
      catchError(() => of<Copied>('not copied'))
    );

const copyAddress =
  (ports: CopyAddressPorts) =>
  (copies: Observable<string>): Observable<Copied> =>
    copies.pipe(concatMap(copied(ports)));

export {
  type CopyText,
  copyAddress,
  isOutOfArea,
  type LoadPlaces,
  type Opening,
  openedPlaceOf,
  openPlace,
  type PlaceSheet,
  type PostalAddress,
  placesOpenedAt,
  type SheetPlace
};
