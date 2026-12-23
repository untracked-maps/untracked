import { combineLatest, from, map, type Observable } from 'rxjs';
import { whenOnline } from '#libraries/network/when-online';
import type { LoadPlaces } from '../../../../domain/place';
import type { FindLink } from '../../domain/linked-place';
import type { LoadLinkFinder } from '../../domain/read-map-link';

const lazyLinkFinder =
  (loadPlaces: LoadPlaces): LoadLinkFinder =>
  (): Observable<FindLink> =>
    combineLatest([from(whenOnline(() => import('../google-and-apple/google-and-apple-links'))), loadPlaces()]).pipe(
      map(([{ googleAndAppleLinks }, places]) => googleAndAppleLinks(places))
    );

export { lazyLinkFinder };
