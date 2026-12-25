import { m } from '#i18n/messages';
import type { SearchState } from '../../domain/search-state';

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
    return state.inZone === undefined ? m.search_places_not_found({ query: state.query }) : foundMessageOf(state.inZone);
  }
  return state.kind === 'unavailable' ? m.search_places_unavailable() : '';
};

const statusOf = (open: boolean, state: SearchState | undefined, answered = false): string =>
  open && state !== undefined && !(answered && state.kind === 'not-found') ? messageOf(state) : '';

const noteOf = (open: boolean, state: SearchState | undefined): string =>
  open && state !== undefined && 'online' in state ? m.search_places_online_unavailable() : '';

export { noteOf, statusOf };
