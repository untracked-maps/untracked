import { defer, map, type Observable } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { LoadSatelliteImagery } from '../../domain/choose-basemap';
import type { Orthophotos } from './orthophotos';

const ignOrthophotos: LoadSatelliteImagery<Orthophotos> = (): Observable<Orthophotos> =>
  defer(() => whenOnline(() => import('./orthophotos'))).pipe(map((module) => module.orthophotos));

export { ignOrthophotos };
