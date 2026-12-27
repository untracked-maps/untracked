import type { Named } from '../../../domain/found';
import { namesOf } from '../../../domain/place';
import { indexedWordsOf, queryWordsOf } from '../../../domain/words';

type BearsEveryWord = (query: string) => (place: Named) => boolean;

const bearsEveryWord: BearsEveryWord = (query: string) => {
  const words = queryWordsOf(query);
  return (place: Named): boolean => {
    const named = new Set(namesOf(place).flatMap(indexedWordsOf));
    return words.length > 0 && words.every((word) => named.has(word));
  };
};

export { type BearsEveryWord, bearsEveryWord };
