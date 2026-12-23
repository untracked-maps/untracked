import { defer, type Observable, switchMap } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { FetchFile } from '../../../../implementation/idfm/idfm-export';
import type { LoadTransitLines, TransitLine } from '../../domain/show-transit-lines';

const idfmTransitLines =
  (fetchFile: FetchFile): LoadTransitLines =>
  (): Observable<readonly TransitLine[]> =>
    defer(() => whenOnline(() => import('./transit-lines-file'))).pipe(switchMap((file) => file.transitLinesFrom(fetchFile)));

export { idfmTransitLines };
