import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';

type ImportTold = {
  readonly notFound: readonly string[];
  readonly noted: boolean;
  readonly listsMissing: boolean;
};

const NAMES_SHOWN = 3;

const isOne = (count: number): boolean => new Intl.PluralRules(getLocale()).select(count) === 'one';

const namesText = (names: readonly string[]): string => {
  const shown = names.slice(0, NAMES_SHOWN).join(', ');
  const count = names.length - NAMES_SHOWN;
  if (count <= 0) {
    return shown;
  }
  return isOne(count)
    ? m.my_places_import_others_one({ names: shown, count })
    : m.my_places_import_others_many({ names: shown, count });
};

const notFoundText = (names: readonly string[]): readonly string[] => {
  const count = names.length;
  if (count === 0) {
    return [];
  }
  const text = namesText(names);
  return [
    isOne(count)
      ? m.my_places_import_not_found_one({ count, names: text })
      : m.my_places_import_not_found_many({ count, names: text })
  ];
};

const importTold = ({ notFound, noted, listsMissing }: ImportTold): readonly string[] => [
  ...notFoundText(notFound),
  ...(noted ? [m.my_places_import_notes()] : []),
  ...(listsMissing ? [m.my_places_import_no_lists()] : [])
];

const importedFromText = (): string => m.my_places_import_from();

const starredName = (): string => m.my_places_import_starred();

export { importedFromText, importTold, starredName };
