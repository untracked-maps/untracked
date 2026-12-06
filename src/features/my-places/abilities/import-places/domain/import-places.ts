import { catchError, concatMap, map, type Observable, of } from 'rxjs';
import { LIST_COLOURS, type SavedPlace } from '../../../domain/place-lists';
import type { Transfer, TransferredList } from '../../../domain/transfer';
import { foundIn, type GooglePlace, notFoundIn, type Placed, placedIn } from './google-places';

type GoogleList = {
  readonly name: string;
  readonly places: readonly GooglePlace[];
};

type GoogleLabel = {
  readonly label: string;
  readonly place: GooglePlace;
};

type Takeout = {
  readonly lists: readonly GoogleList[];
  readonly starred: readonly GooglePlace[];
  readonly labelled: readonly GoogleLabel[];
};

type TakeoutFile = {
  readonly name: string;
  readonly bytes: Uint8Array;
};

type ImportChosen = {
  readonly size: number;
  readonly files: () => Observable<readonly TakeoutFile[]>;
};

type Imported =
  | {
      readonly kind: 'imported';
      readonly transfer: Transfer;
      readonly notFound: readonly string[];
      readonly noted: boolean;
      readonly listsMissing: boolean;
    }
  | { readonly kind: 'unreadable' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'too large' };

type ImportPlacesPorts = {
  readonly knownPlaces: () => Observable<readonly SavedPlace[]>;
  readonly readTakeout: (files: readonly TakeoutFile[]) => Observable<Takeout>;
  readonly starredName: string;
};

const LARGEST_EXPORT_IN_BYTES = 100_000_000;

const FAVOURITES_NAMES: readonly string[] = ['addresses favorites', 'favorite places', 'favourite places'];

const HOME_LABELS: readonly string[] = ['domicile', 'home', 'maison'];

const WORK_LABELS: readonly string[] = ['travail', 'work', 'bureau'];

const STARRED_COLOUR = '#C7972B';

const UNREADABLE: Imported = { kind: 'unreadable' };

const isFavourites = (name: string): boolean => FAVOURITES_NAMES.includes(name.toLocaleLowerCase());

const labelledAs =
  (labels: readonly string[]) =>
  ({ label }: GoogleLabel): boolean =>
    labels.includes(label.toLocaleLowerCase());

type Placing = (place: GooglePlace) => Placed;

const listOf =
  (placing: Placing) =>
  ({ name, places }: GoogleList, index: number): TransferredList => ({
    name,
    icon: 'star',
    colour: String(LIST_COLOURS[index % LIST_COLOURS.length]),
    places: foundIn(places.map(placing)),
    ...(isFavourites(name) ? { favourites: true } : {})
  });

const starredList = (placing: Placing, starred: readonly GooglePlace[], name: string): readonly TransferredList[] =>
  starred.length === 0 ? [] : [{ name, icon: 'star', colour: STARRED_COLOUR, places: foundIn(starred.map(placing)) }];

const shortcut = (placing: Placing, labelled: readonly GoogleLabel[], labels: readonly string[]): readonly Placed[] =>
  labelled
    .filter(labelledAs(labels))
    .slice(0, 1)
    .map(({ place }) => placing(place));

const shortcutOf = (placed: readonly Placed[]): SavedPlace | undefined => foundIn(placed)[0];

const isEmpty = ({ lists, starred, labelled }: Takeout): boolean =>
  lists.length === 0 &&
  starred.length === 0 &&
  !labelled.some(labelledAs(HOME_LABELS)) &&
  !labelled.some(labelledAs(WORK_LABELS));

const importedOf =
  ({ lists, starred, labelled }: Takeout, starredName: string) =>
  (known: readonly SavedPlace[]): Imported => {
    const placing = placedIn(known);
    const home = shortcut(placing, labelled, HOME_LABELS);
    const work = shortcut(placing, labelled, WORK_LABELS);
    const homePlace = shortcutOf(home);
    const workPlace = shortcutOf(work);
    const places = [...lists.flatMap((list) => list.places), ...starred];
    return {
      kind: 'imported',
      transfer: {
        lists: [...lists.map(listOf(placing)), ...starredList(placing, starred, starredName)],
        shortcuts: {
          ...(homePlace === undefined ? {} : { home: homePlace }),
          ...(workPlace === undefined ? {} : { work: workPlace }),
          own: []
        }
      },
      notFound: [...new Set(notFoundIn([...places.map(placing), ...home, ...work]))],
      noted: places.some(({ noted }) => noted === true),
      listsMissing: lists.length === 0
    };
  };

const importedFrom = (ports: ImportPlacesPorts, takeout: Takeout): Observable<Imported> =>
  isEmpty(takeout) ? of<Imported>({ kind: 'empty' }) : ports.knownPlaces().pipe(map(importedOf(takeout, ports.starredName)));

const importPlaces =
  (ports: ImportPlacesPorts) =>
  (chosen: Observable<ImportChosen>): Observable<Imported> =>
    chosen.pipe(
      concatMap(({ size, files }) =>
        size > LARGEST_EXPORT_IN_BYTES
          ? of<Imported>({ kind: 'too large' })
          : files().pipe(
              concatMap(ports.readTakeout),
              concatMap((takeout) => importedFrom(ports, takeout)),
              catchError(() => of(UNREADABLE))
            )
      )
    );

export {
  type GoogleLabel,
  type GoogleList,
  type ImportChosen,
  type Imported,
  type ImportPlacesPorts,
  importPlaces,
  type Takeout,
  type TakeoutFile
};
