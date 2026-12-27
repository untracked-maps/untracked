import { m } from '#i18n/messages';
import type { AddressLine } from '#libraries/postal-address/address-line.presenter';
import type { PlaceList, SavedPlace, SharedList } from '../../../../domain/place-lists';
import type { OpenedList } from '../../domain/opened-list';
import { listName, placesCounted } from './list-names.presenter';

const SEPARATOR = ' · ';

const orderText = ({ list, nearest }: OpenedList): string => {
  const places = placesCounted(list);
  if (list.places.length === 0) {
    return places;
  }
  return nearest === 'visitor' ? m.my_places_nearest_you({ places }) : m.my_places_by_distance({ places });
};

const NAMED_BY_ADDRESS: ReadonlySet<string | undefined> = new Set(['address', 'street']);

type Address = NonNullable<SavedPlace['address']>;

const localityOf = ({ postalCode, addressLocality, addressCountry }: Address): Address => ({
  postalCode,
  addressLocality,
  addressCountry
});

const addressShown = ({ kind, address }: SavedPlace): Address | undefined =>
  address !== undefined && NAMED_BY_ADDRESS.has(kind) ? localityOf(address) : address;

const placeDetails = (place: SavedPlace, type: string | undefined, line: AddressLine | undefined): string => {
  const address = addressShown(place);
  return [type, address === undefined ? undefined : line?.(address)]
    .filter((detail) => detail !== undefined && detail !== '')
    .join(SEPARATOR);
};

const receivedText = (list: PlaceList): string => m.my_places_shared_count({ places: placesCounted(list) });

type ListShared = {
  readonly list: SharedList;
  readonly title: string;
  readonly copied: string;
};

const listShared = (list: PlaceList): ListShared => {
  const { icon, colour, places } = list;
  const name = listName(list);
  return {
    list: { name, icon, colour, places },
    title: m.my_places_share_title({ list: name, places: placesCounted(list) }),
    copied: m.my_places_list_link_copied()
  };
};

export { type ListShared, listShared, orderText, placeDetails, receivedText };
