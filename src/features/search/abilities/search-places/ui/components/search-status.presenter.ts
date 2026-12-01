import { m } from '#i18n/messages';
import type { SearchState } from '../../domain/search-places';

const foundMessageOf = (count: number): string =>
  count === 1 ? m.search_places_found_one() : m.search_places_found_many({ count });

const messageOf = (state: SearchState): string => {
  if (state.kind === 'searching') {
    return m.search_places_searching();
  }
  if (state.kind === 'found') {
    return foundMessageOf(state.places.length);
  }
  if (state.kind === 'not-found') {
    return m.search_places_not_found({ query: state.query });
  }
  return state.kind === 'unavailable' ? m.search_places_unavailable() : '';
};

const isSaidElsewhere = (state: SearchState, answered: boolean): boolean => answered && state.kind === 'not-found';

const statusOf = (open: boolean, state: SearchState | undefined, answered = false): string =>
  open && state !== undefined && !isSaidElsewhere(state, answered) ? messageOf(state) : '';

export { statusOf };
