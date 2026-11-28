import { m } from '#i18n/messages';
import { getLocale, type Locale, locales, localizeHref } from '#i18n/runtime';

type LanguageLink = {
  readonly href: string;
  readonly lang: Locale;
  readonly text: string;
  readonly current: boolean;
};

const languageLinksOf = (path: string): readonly LanguageLink[] =>
  locales.map((locale) => ({
    href: localizeHref(path, { locale }),
    lang: locale,
    text: m.language_name({}, { locale }),
    current: locale === getLocale()
  }));

export { languageLinksOf };
