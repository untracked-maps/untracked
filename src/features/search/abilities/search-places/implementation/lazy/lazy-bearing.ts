import { from, map } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { LoadBearing } from '../../domain/search-places';

const lazyBearing: LoadBearing = () =>
  from(whenOnline(() => import('../../domain/bearing'))).pipe(map(({ bearsEveryWord }) => bearsEveryWord));

export { lazyBearing };
