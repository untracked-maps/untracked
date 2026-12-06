import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import { isSamePlace, type SavedPlace } from '../../../../domain/place-lists';
import type { Transfer, TransferredList } from '../../../../domain/transfer';

type TransferSent = {
  readonly title: string;
  readonly url: string;
  readonly copied: string;
};

type TransferShown = {
  readonly transfer: Transfer;
  readonly shortcuts: string | undefined;
  readonly from?: string;
  readonly told?: readonly string[];
};

const LONGEST_CODED_LINK = 1500;

const transferSent = (url: string): TransferSent => ({
  title: m.category_my_places(),
  url,
  copied: m.my_places_transfer_copied()
});

const isCoded = (link: string): boolean => link.length <= LONGEST_CODED_LINK;

const isOne = (count: number): boolean => new Intl.PluralRules(getLocale()).select(count) === 'one';

const isFirst = (place: SavedPlace, index: number, places: readonly SavedPlace[]): boolean =>
  places.findIndex(isSamePlace(place)) === index;

const placesIn = (lists: readonly TransferredList[]): number => lists.flatMap(({ places }) => places).filter(isFirst).length;

const transferHolds = (lists: readonly TransferredList[]): string => {
  const places = placesIn(lists);
  return m.my_places_transfer_holds({
    places: isOne(places) ? m.save_place_count_one({ count: places }) : m.save_place_count_many({ count: places }),
    lists: isOne(lists.length)
      ? m.my_places_transfer_lists_one({ count: lists.length })
      : m.my_places_transfer_lists_many({ count: lists.length })
  });
};

export { isCoded, type TransferSent, type TransferShown, transferHolds, transferSent };
