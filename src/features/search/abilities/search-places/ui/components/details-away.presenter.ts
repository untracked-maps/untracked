import { m } from '#i18n/messages';
import type { AddressLine } from '#libraries/postal-address/address-line.presenter';
import { kilometresBetween } from '../../../../domain/distance';
import type { Found } from '../../../../domain/found';
import { detailsOf } from '../../../../ui/components/kind-labels.presenter';
import type { SearchState } from '../../domain/search-places';

const FARTHEST_UNTOLD_KILOMETRES = 20;

const kilometresText = (kilometres: number, locale: string): string =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilometer', maximumFractionDigits: 0 }).format(kilometres);

const detailsAwayOf =
  (line: AddressLine | undefined, state: SearchState | undefined, locale: string) =>
  (found: Found): string => {
    const details = detailsOf(line)(found);
    const kilometres = state?.kind === 'found' ? kilometresBetween(state.from, found.coordinates) : 0;
    return kilometres > FARTHEST_UNTOLD_KILOMETRES
      ? m.search_places_details_away({ details, distance: kilometresText(kilometres, locale) })
      : details;
  };

export { detailsAwayOf };
