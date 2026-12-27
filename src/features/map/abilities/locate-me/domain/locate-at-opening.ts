import { EMPTY, filter, map, type Observable, switchMap, take, takeUntil } from 'rxjs';
import { isLongAbsence } from './absence';
import type { Locate, Located, LocateResult, OpeningView } from './locate-me';

type ReadPermission = () => Observable<PermissionState>;

type OpeningNotice = 'position-stays-on-device' | 'tap-to-locate';

type ToldBefore = (notice: OpeningNotice) => Observable<boolean>;

type FindVisitorPorts = {
  readonly readPermission: ReadPermission;
  readonly locate: Locate;
};

type LocateAtOpeningPorts = FindVisitorPorts & {
  readonly toldBefore: ToldBefore;
  readonly absence: () => number | undefined;
};

type Address = 'nothing' | 'last-view' | 'link';

type LocateAtOpeningInputs = {
  readonly address: Address;
  readonly installed: boolean;
  readonly moves: Observable<unknown>;
};

type Opening = {
  readonly view?: OpeningView;
  readonly notice?: OpeningNotice;
};

const OPENING_ZOOM = 15.5;

const isLocated = (result: LocateResult): result is Located => result.kind === 'located';

const viewOn = ({ position }: Located): OpeningView => ({ center: position, zoom: OPENING_ZOOM });

const viewFound = (locate: Locate): Observable<OpeningView> => locate().pipe(filter(isLocated), take(1), map(viewOn));

const viewOnVisitor = ({ readPermission, locate }: FindVisitorPorts): Observable<OpeningView> =>
  readPermission().pipe(
    take(1),
    filter((permission) => permission === 'granted'),
    switchMap(() => viewFound(locate))
  );

const toldOnce =
  (toldBefore: ToldBefore, notice: OpeningNotice) =>
  (opening: Opening): Observable<Opening> =>
    toldBefore(notice).pipe(
      take(1),
      map((told: boolean) => (told ? opening : { ...opening, notice }))
    );

const openingWith =
  ({ locate, toldBefore }: LocateAtOpeningPorts) =>
  (permission: PermissionState): Observable<Opening> =>
    permission === 'granted'
      ? viewFound(locate).pipe(
          map((view): Opening => ({ view })),
          switchMap(toldOnce(toldBefore, 'position-stays-on-device'))
        )
      : toldOnce(toldBefore, 'tap-to-locate')({});

const isKept = (address: Address, installed: boolean, absence: () => number | undefined): boolean =>
  address === 'link' || (address === 'last-view' && !(installed && isLongAbsence(absence())));

const locateAtOpening =
  (ports: LocateAtOpeningPorts) =>
  ({ address, installed, moves }: LocateAtOpeningInputs): Observable<Opening> =>
    isKept(address, installed, ports.absence)
      ? EMPTY
      : ports.readPermission().pipe(take(1), switchMap(openingWith(ports)), takeUntil(moves));

export { type FindVisitorPorts, locateAtOpening, type Opening, type OpeningNotice, type ReadPermission, viewOnVisitor };
