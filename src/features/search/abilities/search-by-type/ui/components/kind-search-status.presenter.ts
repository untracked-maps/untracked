import { m } from '#i18n/messages';
import { zoneNameOf } from '../../../../ui/components/zone-names.presenter';
import type { KindSearch } from '../../domain/search-by-type';

type Found = Extract<KindSearch, { readonly status: 'found' }>;

const foundStatusOf = (search: Found): string => {
  if (search.zone !== undefined) {
    return zoneNameOf(search.zone);
  }
  if (search.name !== undefined) {
    return search.fromYou === true ? m.search_by_type_named_near_you() : m.search_by_type_named_by_distance();
  }
  return search.places.length === 1
    ? m.search_by_type_found_one()
    : m.search_by_type_found_many({ count: search.places.length });
};

const statusOf = (search: KindSearch): string => {
  if (search.status === 'searching') {
    return m.search_by_type_searching();
  }
  if (search.status === 'found') {
    return foundStatusOf(search);
  }
  if (search.status === 'none-near') {
    return m.search_by_type_none_near();
  }
  return search.status === 'unavailable' ? m.search_by_type_unavailable() : '';
};

const subtitleOf = (search: KindSearch): string =>
  search.status === 'found' && search.zone === undefined && search.name === undefined
    ? m.search_by_type_near_centre()
    : statusOf(search);

export { statusOf, subtitleOf };
