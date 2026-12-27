import type { Named } from '../../../../domain/found';
import type { Coordinates } from '../../../../domain/place';
import { placesNamed } from '../../domain/places-named';
import type { FindPlaces } from '../../domain/search-state';
import { wordFinderOf } from './word-finder';

const searchableIndexOf = (places: readonly Named[]): FindPlaces => {
  const findWord = wordFinderOf(places);
  return (query: string, reference: Coordinates, most?: number): readonly Named[] =>
    placesNamed(findWord, query, reference, most);
};

export { searchableIndexOf };
