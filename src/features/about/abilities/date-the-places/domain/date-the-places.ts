import { catchError, filter, map, type Observable, of, shareReplay, switchMap, take } from 'rxjs';

type Dataset = {
  readonly '@type': 'Dataset';
  readonly dateModified?: string;
};

type LoadDataset = () => Observable<Dataset>;

type DateThePlacesPorts = {
  readonly dataset: LoadDataset;
};

type DateThePlacesInputs = {
  readonly opened: Observable<boolean>;
};

const dayOf = ({ dateModified }: Dataset): string | undefined => dateModified;

const dateThePlaces =
  ({ dataset }: DateThePlacesPorts) =>
  ({ opened }: DateThePlacesInputs): Observable<string | undefined> =>
    opened.pipe(
      filter(Boolean),
      take(1),
      switchMap(() =>
        dataset().pipe(
          map(dayOf),
          catchError(() => of(undefined))
        )
      ),
      shareReplay(1)
    );

export { type Dataset, dateThePlaces, type LoadDataset };
