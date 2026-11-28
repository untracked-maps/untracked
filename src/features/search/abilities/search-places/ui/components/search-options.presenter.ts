import type { Found } from '../../../../domain/found';
import type { SearchState } from '../../domain/search-places';

const placesOf = (state: SearchState): readonly Found[] => (state.kind === 'found' ? state.places : []);

const offersSuggestions = (open: boolean, state: SearchState): boolean => open && state.kind === 'idle';

export { offersSuggestions, placesOf };
