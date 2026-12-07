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
  share,
  shareReplay,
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

type Written = readonly [fragment: string, kept: boolean, extra: string];

const unlessKept = ([, kept, extra]: Written): boolean => !kept || extra !== '';

const withExtra = ([fragment, , extra]: Written): string => (extra === '' ? fragment : `${fragment}&${extra}`);

const settledFragments = (views$: Observable<MapView>): Observable<string> =>
  views$.pipe(debounceTime(SETTLING_TIME), map(fragmentOfView), distinctUntilChanged(), share());

const keepViewInUrl =
  ({ writeFragment }: KeepViewInUrlPorts) =>
  (
    views$: Observable<MapView>,
    steps$: Observable<unknown> = EMPTY,
    linkKept$: Observable<boolean> = of(false),
    extras$: Observable<string> = of('')
  ): Observable<string> => {
    const fragments$ = settledFragments(views$);
    const latestExtra$ = extras$.pipe(distinctUntilChanged(), shareReplay(1));
    return merge(
      combineLatest([fragments$, linkKept$, latestExtra$]).pipe(filter(unlessKept), map(withExtra), distinctUntilChanged()),
      steps$.pipe(
        withLatestFrom(fragments$, linkKept$, latestExtra$),
        map(([, fragment, kept, extra]): Written => [fragment, kept, extra]),
        filter(unlessKept),
        map(withExtra)
      )
    ).pipe(concatMap(writeFragment));
  };

export { keepViewInUrl, type ReadFragment, type ViewInUrlPorts, viewInUrl, type WriteFragment };
