import {
  combineLatest,
  concatMap,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  filter,
  map,
  merge,
  type Observable,
  of,
  shareReplay,
  skipWhile,
  withLatestFrom
} from 'rxjs';
import { fragmentOfView, type MapView, viewOfFragment } from './view-fragment';

type ReadFragment = () => Observable<string>;

type WriteFragment = (fragment: string) => Observable<string>;

type ViewInUrlPorts = {
  readonly readFragment: ReadFragment;
};

type KeepViewInUrlPorts = {
  readonly writeFragment: WriteFragment;
};

const SETTLING_TIME = 300;

const isView = (view: MapView | undefined): view is MapView => view !== undefined;

const viewInUrl =
  ({ readFragment }: ViewInUrlPorts) =>
  (): Observable<MapView> =>
    readFragment().pipe(map(viewOfFragment), filter(isView));

type Asked = readonly [fragment: string, link: string | undefined, extra: string];

const isUntouchedLink = ([, link, extra]: Asked): boolean => link !== undefined && extra === '';

const addressOf = ([fragment, link, extra]: Asked): string => (extra === '' ? (link ?? fragment) : `${fragment}&${extra}`);

const settledFragments = (views$: Observable<MapView>): Observable<string> =>
  views$.pipe(debounceTime(SETTLING_TIME), map(fragmentOfView));

const keepViewInUrl =
  ({ writeFragment }: KeepViewInUrlPorts) =>
  (
    views$: Observable<MapView>,
    steps$: Observable<unknown> = EMPTY,
    linkKept$: Observable<string | undefined> = of(undefined),
    extras$: Observable<string> = of('')
  ): Observable<string> => {
    const addresses$ = combineLatest([settledFragments(views$), linkKept$, extras$]).pipe(
      skipWhile(isUntouchedLink),
      map(addressOf),
      distinctUntilChanged(),
      shareReplay(1)
    );
    return merge(
      addresses$,
      steps$.pipe(
        withLatestFrom(addresses$),
        map(([, address]) => address)
      )
    ).pipe(concatMap(writeFragment));
  };

export { keepViewInUrl, type ReadFragment, type ViewInUrlPorts, viewInUrl, type WriteFragment };
