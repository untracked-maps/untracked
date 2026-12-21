import { m } from '#i18n/messages';

const FIRST = '1';

const partText = ({ value }: Intl.DateTimeFormatPart): string => (value === FIRST ? m.about_first_of_month() : value);

const dayText = (day: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    .formatToParts(Date.parse(`${day}T00:00`))
    .map(partText)
    .join('');

const openStreetMapDetail = (day: string | undefined, locale: string): string =>
  day === undefined ? m.about_openstreetmap() : m.about_openstreetmap_dated({ date: dayText(day, locale) });

export { openStreetMapDetail };
