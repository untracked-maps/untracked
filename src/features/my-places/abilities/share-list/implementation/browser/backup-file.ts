import { defer, type Observable, of } from 'rxjs';
import { fieldsOf } from '../../../../implementation/browser/stored-places';
import type { Opened, ReadBackup, WriteBackup } from '../../domain/back-up-places';
import { isIncomplete } from './list-link';
import { transferItemOf, transferLinkOf } from './transfer-link';

const CONTEXT = 'https://schema.org';

const LOCKED_FORMAT = 'untracked-maps.locked-backup';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const INDENT = 2;

const openedOf = (value: unknown): Opened => {
  const { '@context': context, dateCreated: date, format } = fieldsOf(value);
  if (format === LOCKED_FORMAT) {
    return { kind: 'locked' };
  }
  return context === CONTEXT && typeof date === 'string' && DAY.test(date)
    ? { kind: 'plain', backup: { link: transferLinkOf(value), date } }
    : isIncomplete();
};

const writtenBackup: WriteBackup = ({ link, date }): Observable<string> =>
  of(JSON.stringify({ '@context': CONTEXT, ...transferItemOf(link), dateCreated: date }, undefined, INDENT));

const backupRead: ReadBackup = (content): Observable<Opened> => defer(() => of(openedOf(JSON.parse(content))));

export { backupRead, LOCKED_FORMAT, writtenBackup };
