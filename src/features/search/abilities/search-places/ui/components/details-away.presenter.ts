import { m } from '#i18n/messages';
import type { AddressLine } from '#libraries/postal-address/address-line.presenter';
import { kilometresBetween } from '../../../../domain/distance';
import type { Found } from '../../../../domain/found';
import { detailsOf } from '../../../../ui/components/kind-labels.presenter';
import type { SavedList, SearchState } from '../../domain/search-state';

const FARTHEST_UNTOLD_KILOMETRES = 20;

const kilometresText = (kilometres: number, locale: string): string =>
  kilometres.toLocaleString(locale, { style: 'unit', unit: 'kilometer', maximumFractionDigits: 0 });

const savedListOf = (state: SearchState | undefined, found: Found): SavedList | undefined =>
  state?.kind === 'found' ? state.saved?.get(found.id) : undefined;

const detailsAwayOf =
  (line: AddressLine | undefined, state: SearchState | undefined, locale: string) =>
  (found: Found): string => {
    const list = savedListOf(state, found);
    const details = list === undefined ? detailsOf(line)(found) : m.search_places_saved_in({ liste: list.name });
    const kilometres = state?.kind === 'found' ? kilometresBetween(state.from, found.coordinates) : 0;
    return kilometres > FARTHEST_UNTOLD_KILOMETRES
      ? m.search_places_details_away({ details, distance: kilometresText(kilometres, locale) })
      : details;
  };

export { detailsAwayOf, savedListOf };
