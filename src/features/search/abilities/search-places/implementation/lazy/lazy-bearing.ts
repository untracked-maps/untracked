import { from, map } from 'rxjs';
import type { LoadBearing } from '../../domain/search-places';

const lazyBearing: LoadBearing = () => from(import('../../domain/bearing')).pipe(map(({ bearsEveryWord }) => bearsEveryWord));

export { lazyBearing };
