import { m } from '#i18n/messages';
import type { OpenedList } from '../../domain/opened-list';
import { placesCounted } from './list-names.presenter';

const orderText = ({ list, nearest }: OpenedList): string => {
  const places = placesCounted(list);
  if (list.places.length === 0) {
    return places;
  }
  return nearest === 'visitor' ? m.my_places_nearest_you({ places }) : m.my_places_by_distance({ places });
};

export { orderText };
