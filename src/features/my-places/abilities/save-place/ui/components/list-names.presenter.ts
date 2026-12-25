import type { Observable } from 'rxjs';
import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { PlaceList, PlaceLists, SavedPlace } from '../../../../domain/place-lists';
import type { TransferTold } from '../../domain/list-transfers';
import type { RefusalTold, Told } from '../../domain/save-place';

const favouritesName = (): string => m.save_place_favourites();

const sharedName = (list: string): string => m.my_places_shared_name({ list });

const listName = (list: PlaceList): string => list.name ?? favouritesName();

const placesCounted = ({ places: { length } }: PlaceList): string =>
  new Intl.PluralRules(getLocale()).select(length) === 'one'
    ? m.save_place_count_one({ count: length })
    : m.save_place_count_many({ count: length });

const listsNamed = (lists: PlaceLists): string =>
  m.save_place_in_lists({
    lists: new Intl.ListFormat(getLocale(), { style: 'narrow', type: 'conjunction' }).format(lists.map(listName))
  });

type SavedProps = {
  readonly lists: Observable<PlaceLists>;
  readonly place: SavedPlace;
  readonly opens: string;
  readonly shortcuts: Observable<(place: SavedPlace) => readonly string[]>;
};

const SAVED_SEPARATOR = ' · ';

const savedNamed = (lists: PlaceLists, shortcuts: readonly string[]): string =>
  [...(lists.length > 0 ? [listsNamed(lists)] : []), ...shortcuts].join(SAVED_SEPARATOR);

const UNDONE_NEVER: ReadonlySet<Told['kind']> = new Set(['hidden', 'shown']);

type ToldNotice = {
  readonly text: string;
  readonly undoable: boolean;
  readonly opens?: string;
  readonly joined?: boolean;
};

const transferredText = ({ places, updated }: TransferTold): string => {
  if (places > 0) {
    return new Intl.PluralRules(getLocale()).select(places) === 'one'
      ? m.my_places_transfer_added_one()
      : m.my_places_transfer_added_many({ count: places });
  }
  return updated ? m.my_places_transfer_updated() : m.my_places_transfer_already();
};

const toldText = (told: Exclude<Told, RefusalTold | TransferTold>): string => {
  switch (told.kind) {
    case 'left':
      return m.save_place_left();
    case 'made':
      return m.my_places_list_made();
    case 'saved':
      return m.save_place_saved_in({ list: listName(told.list) });
    case 'takenOut':
      return m.my_places_taken_out({ place: told.place.name, list: listName(told.list) });
    case 'deleted':
      return m.my_places_list_deleted({ list: listName(told.list) });
    case 'hidden':
      return m.my_places_hidden_on_map({ list: listName(told.list) });
    case 'received':
      return m.my_places_list_received({ list: listName(told.list) });
    default:
      return m.my_places_shown_on_map({ list: listName(told.list) });
  }
};

const toldNotice = (told: Told): ToldNotice => {
  if (told.kind === 'refused') {
    return { text: told.place ? m.save_place_refused() : m.my_places_change_refused(), undoable: false };
  }
  if (told.kind === 'transferred') {
    return { text: transferredText(told), undoable: false, joined: true };
  }
  return told.kind === 'received'
    ? { text: toldText(told), undoable: false, opens: told.list.id }
    : { text: toldText(told), undoable: !UNDONE_NEVER.has(told.kind) };
};

export {
  favouritesName,
  listName,
  listsNamed,
  placesCounted,
  type SavedProps,
  savedNamed,
  sharedName,
  type ToldNotice,
  toldNotice
};
