import { EMPTY, filter, map, type Observable, switchMap, take, takeUntil } from 'rxjs';
import type { Locate, Located, LocateResult } from './locate-me';

type Permission = 'granted' | 'prompt' | 'denied';

type ReadPermission = () => Observable<Permission>;

type OpeningNotice = 'position-stays-on-device' | 'tap-to-locate';

type ToldBefore = (notice: OpeningNotice) => Observable<boolean>;

type LocateAtOpeningPorts = {
  readonly readPermission: ReadPermission;
  readonly locate: Locate;
  readonly toldBefore: ToldBefore;
};

type LocateAtOpeningInputs = {
  readonly addressShown: boolean;
  readonly moves: Observable<unknown>;
};

type OpeningView = {
  readonly center: Located['position'];
  readonly zoom: number;
};

type Opening = {
  readonly view?: OpeningView;
  readonly notice?: OpeningNotice;
};

const OPENING_ZOOM = 15.5;

const isLocated = (result: LocateResult): result is Located => result.kind === 'located';

const openingOn = ({ position }: Located): Opening => ({ view: { center: position, zoom: OPENING_ZOOM } });

const toldOnce =
  (toldBefore: ToldBefore, notice: OpeningNotice) =>
  (opening: Opening): Observable<Opening> =>
    toldBefore(notice).pipe(
      take(1),
      map((told: boolean) => (told ? opening : { ...opening, notice }))
    );

const openingWith =
  ({ locate, toldBefore }: LocateAtOpeningPorts) =>
  (permission: Permission): Observable<Opening> =>
    permission === 'granted'
      ? locate().pipe(filter(isLocated), take(1), map(openingOn), switchMap(toldOnce(toldBefore, 'position-stays-on-device')))
      : toldOnce(toldBefore, 'tap-to-locate')({});

const locateAtOpening =
  (ports: LocateAtOpeningPorts) =>
  ({ addressShown, moves }: LocateAtOpeningInputs): Observable<Opening> =>
    addressShown ? EMPTY : ports.readPermission().pipe(take(1), switchMap(openingWith(ports)), takeUntil(moves));

export { locateAtOpening, type Opening, type OpeningNotice, type Permission, type ReadPermission };
