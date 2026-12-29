import { defer, type Observable, of, switchMap } from 'rxjs';
import { quietlyWhenOnline } from '#libraries/network/when-online';
import type { FetchFile } from '../../../../implementation/idfm/idfm-export';
import type { BikeLane, LoadBikeLanesIn } from '../../domain/show-bike-lanes';

const REGION = { west: 1.4, south: 48.1, east: 3.6, north: 49.25 };

const NONE: readonly BikeLane[] = [];

const idfmBikeLanes =
  (fetchFile: FetchFile): LoadBikeLanesIn =>
  (bounds): Observable<readonly BikeLane[]> =>
    bounds.east > REGION.west && bounds.west < REGION.east && bounds.north > REGION.south && bounds.south < REGION.north
      ? defer(() => quietlyWhenOnline(() => import('./bike-lanes-file'))).pipe(
          switchMap((file) => file.bikeLanesFrom(fetchFile, bounds))
        )
      : of(NONE);

export { idfmBikeLanes };
