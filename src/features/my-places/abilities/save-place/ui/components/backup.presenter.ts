import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';

type PasswordChecked =
  | { readonly ready: true; readonly password: string | undefined }
  | { readonly ready: false; readonly refusal: string | undefined; readonly password?: undefined };

const SHORTEST_PASSWORD = 8;

const MILLISECONDS_PER_DAY = 86_400_000;

const NO_PASSWORD: PasswordChecked = { ready: true, password: undefined };

const lengthOf = (text: string): number => [...text].length;

const confirmed = (password: string, confirmation: string): PasswordChecked => {
  if (password === confirmation) {
    return { ready: true, password };
  }
  return { ready: false, refusal: confirmation === '' ? undefined : m.my_places_backup_different() };
};

const passwordChecked = (password: string, confirmation: string): PasswordChecked => {
  if (password === '' && confirmation === '') {
    return NO_PASSWORD;
  }
  return lengthOf(password) < SHORTEST_PASSWORD
    ? { ready: false, refusal: m.my_places_backup_too_short() }
    : confirmed(password, confirmation);
};

const daysBetween = (day: string, today: string): number =>
  Math.max(0, (Date.parse(today) - Date.parse(day)) / MILLISECONDS_PER_DAY);

const isOne = (count: number): boolean => new Intl.PluralRules(getLocale()).select(count) === 'one';

const lastBackupText = (day: string | undefined, today: string): string => {
  if (day === undefined) {
    return m.my_places_backup_never();
  }
  const count = daysBetween(day, today);
  if (count === 0) {
    return m.my_places_backup_today();
  }
  return isOne(count) ? m.my_places_backup_days_ago_one({ count }) : m.my_places_backup_days_ago_many({ count });
};

const backupFileName = (date: string): string => m.my_places_backup_file({ date });

const fileChosen = (files: ArrayLike<File> | null): File | undefined => files?.[0];

const filesChosen = (files: ArrayLike<File> | null): readonly File[] => Array.from(files ?? []);

const backupMadeText = (): string => m.my_places_backup_made();

const backupTitle = (): string => m.my_places_backup_shared();

const restoredFromText = (date: string): string =>
  m.my_places_restore_from({
    date: new Intl.DateTimeFormat(getLocale(), { dateStyle: 'long', timeZone: 'UTC' }).format(Date.parse(date))
  });

export {
  backupFileName,
  backupMadeText,
  backupTitle,
  fileChosen,
  filesChosen,
  lastBackupText,
  type PasswordChecked,
  passwordChecked,
  restoredFromText
};
