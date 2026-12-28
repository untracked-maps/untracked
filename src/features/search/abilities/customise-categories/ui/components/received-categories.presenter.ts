import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { CategoryChoice } from '../../../../domain/categories';
import { categoriesMissing, type SentCategory } from '../../domain/category-transfers';

const receivedCategoriesText = (choice: CategoryChoice, sent: readonly SentCategory[]): string | undefined => {
  const { length: count } = categoriesMissing(choice, sent);
  if (count === 0) {
    return undefined;
  }
  return new Intl.PluralRules(getLocale()).select(count) === 'one'
    ? m.customise_categories_received_one()
    : m.customise_categories_received_many({ count });
};

export { receivedCategoriesText };
