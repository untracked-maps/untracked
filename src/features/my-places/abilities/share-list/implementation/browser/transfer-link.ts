import type { Observable } from 'rxjs';
import { SHORTCUT_ICONS, type ShortcutIcon } from '../../../../domain/shortcuts';
import type { SentCategory } from '../../../../domain/transfer';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import type { LinkedPlace } from '../../domain/linked-places';
import type { LinkedList, LinkedShortcut, ReadTransfer, TransferLink, WriteTransfer } from '../../domain/transfer-places';
import { TRANSFER_KEY } from './list-in-fragment';
import { fragmentRead, fragmentWritten, type Item, isIncomplete, itemListOf, itemOf, linkedOf, listLinkOf } from './list-link';

type Fixed = 'home' | 'work';

type ShortcutsRead = Pick<TransferLink, Fixed | 'own'>;

const FAVOURITES = 'favourites';

const ICONS: ReadonlySet<unknown> = new Set<ShortcutIcon>(SHORTCUT_ICONS);

const FIXED: ReadonlySet<unknown> = new Set<Fixed>(['home', 'work']);

const isShortcutIcon = (value: unknown): value is ShortcutIcon => ICONS.has(value);

const isFixed = (value: unknown): value is Fixed => FIXED.has(value);

const listItemOf = (list: LinkedList): Item => ({
  ...itemListOf(list),
  ...(list.favourites === true ? { identifier: FAVOURITES } : {})
});

const fixedItems = (identifier: Fixed, place: LinkedPlace | undefined): readonly Item[] =>
  place === undefined ? [] : [{ '@type': 'ListItem', identifier, item: itemOf(place) }];

const ownItem = ({ name, icon, place }: LinkedShortcut): Item => ({ '@type': 'ListItem', name, icon, item: itemOf(place) });

const categoriesItem = (categories: readonly SentCategory[] = []): Item =>
  categories.length === 0
    ? {}
    : {
        categories: {
          '@type': 'ItemList',
          itemListElement: categories.map(({ category, ...given }) => ({ '@type': 'ListItem', identifier: category, ...given }))
        }
      };

const transferItemOf = ({ lists, home, work, own, categories }: TransferLink): Item => ({
  '@type': 'ItemList',
  itemListElement: lists.map(listItemOf),
  shortcuts: {
    '@type': 'ItemList',
    itemListElement: [...fixedItems('home', home), ...fixedItems('work', work), ...own.map(ownItem)]
  },
  ...categoriesItem(categories)
});

const itemsOf = (value: unknown): readonly unknown[] => {
  const { '@type': type, itemListElement: items } = fieldsOf(value);
  return type === 'ItemList' && Array.isArray(items) ? items : isIncomplete();
};

const linkedListOf = (value: unknown): LinkedList => {
  const list = listLinkOf(value);
  return fieldsOf(value)['identifier'] === FAVOURITES ? { ...list, favourites: true } : list;
};

const withShortcut = (read: ShortcutsRead, value: unknown): ShortcutsRead => {
  const { '@type': type, identifier, name, icon, item } = fieldsOf(value);
  if (type !== 'ListItem') {
    return isIncomplete();
  }
  if (isFixed(identifier)) {
    return { ...read, [identifier]: linkedOf(item) };
  }
  return typeof name === 'string' && name.trim() !== '' && isShortcutIcon(icon)
    ? { ...read, own: [...read.own, { name, icon, place: linkedOf(item) }] }
    : isIncomplete();
};

const categoryOf = (value: unknown): SentCategory => {
  const { '@type': type, identifier: category, name } = fieldsOf(value);
  if (type !== 'ListItem' || typeof category !== 'string') {
    return isIncomplete();
  }
  return typeof name === 'string' ? { category, name } : { category };
};

const categoriesIn = (value: unknown): Pick<TransferLink, 'categories'> =>
  value === undefined ? {} : { categories: itemsOf(value).map(categoryOf) };

const transferLinkOf = (value: unknown): TransferLink => ({
  lists: itemsOf(value).map(linkedListOf),
  ...itemsOf(fieldsOf(value)['shortcuts']).reduce(withShortcut, { own: [] }),
  ...categoriesIn(fieldsOf(value)['categories'])
});

const writtenTransfer =
  (page: string): WriteTransfer =>
  (link): Observable<string> =>
    fragmentWritten(page, TRANSFER_KEY, transferItemOf(link));

const transferRead =
  (fragment: string): ReadTransfer =>
  (): Observable<TransferLink | undefined> =>
    fragmentRead(fragment, TRANSFER_KEY, transferLinkOf);

export { transferItemOf, transferLinkOf, transferRead, writtenTransfer };
