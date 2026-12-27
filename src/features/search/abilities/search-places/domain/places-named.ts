import type { Named } from '../../../domain/found';
import type { Coordinates } from '../../../domain/place';
import { queryWordsOf } from '../../../domain/words';
import { type Candidate, rankedOf, strongFirst } from './ranking';
import { type FindWord, type WordMatch, wordMatches } from './word-matches';

const MOST_PLACES = 7;

const qualitiesOf = (place: Named, matchesPerWord: readonly ReadonlyMap<string, WordMatch>[]): readonly number[] =>
  matchesPerWord.flatMap((matches) => {
    const match = matches.get(place.id);
    return match === undefined ? [] : [match.quality];
  });

const candidatesOf = (matchesPerWord: readonly ReadonlyMap<string, WordMatch>[]): readonly Candidate[] =>
  [...(matchesPerWord[0]?.values() ?? [])]
    .map(({ place }): Candidate => ({ place, qualities: qualitiesOf(place, matchesPerWord) }))
    .filter(({ qualities }) => qualities.length === matchesPerWord.length);

const placesNamed = (
  findWord: FindWord,
  query: string,
  reference: Coordinates,
  most: number = MOST_PLACES
): readonly Named[] => {
  const words = queryWordsOf(query);
  return candidatesOf(words.map((word, index) => wordMatches(findWord, word, index === words.length - 1)))
    .map(rankedOf(query, reference))
    .toSorted(strongFirst)
    .slice(0, most)
    .map(({ place }) => place);
};

export { placesNamed };
