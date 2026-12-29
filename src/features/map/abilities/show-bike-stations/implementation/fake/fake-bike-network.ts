import { defer, map } from 'rxjs';
import { quietlyWhenOnline } from '#libraries/network/when-online';
import type { Bounds, LoadBikeNetwork } from '../../domain/show-bike-stations';

const FAKE_BIKE_AREA: Bounds = { west: 2.22, south: 48.81, east: 2.47, north: 48.912 };

const fakeBikeNetwork: LoadBikeNetwork = () =>
  defer(() => quietlyWhenOnline(() => import('#libraries/fake-bike-stations/fake-bike-stations'))).pipe(
    map(({ FAKE_BIKE_SHARE, fakeBikeStations }) => ({
      name: FAKE_BIKE_SHARE.name,
      url: FAKE_BIKE_SHARE.url,
      stations: fakeBikeStations()
    }))
  );

export { FAKE_BIKE_AREA, fakeBikeNetwork };
