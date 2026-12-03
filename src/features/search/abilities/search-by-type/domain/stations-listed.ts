import type { ListKey } from '../../../domain/categories';
import type { Place } from '../../../domain/place';

type Stations = {
  readonly places: readonly Place[];
  readonly timetabled: readonly string[];
};

const FILTERLESS: readonly ListKey[] = ['metro'];

const MOST_STATIONS = 8;

const MOST_TIMETABLED = 5;

const isFirstOfItsName = (place: Place, index: number, places: readonly Place[]): boolean =>
  places.findIndex(({ name }) => name === place.name) === index;

const stationsOf = (places: readonly Place[]): Stations => {
  const stations = places.filter(isFirstOfItsName).slice(0, MOST_STATIONS);
  return { places: stations, timetabled: stations.slice(0, MOST_TIMETABLED).map(({ id }) => id) };
};

export { FILTERLESS, stationsOf };
