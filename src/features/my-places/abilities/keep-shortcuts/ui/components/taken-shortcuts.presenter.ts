import { m } from '#i18n/messages';
import { getLocale } from '#i18n/runtime';
import type { Shortcuts } from '../../../../domain/shortcuts';
import type { SentShortcuts } from '../../../../domain/transfer';
import { shortcutsTaken } from '../../domain/shortcut-transfers';

const ownCounted = (count: number): string =>
  new Intl.PluralRules(getLocale()).select(count) === 'one'
    ? m.my_places_transfer_shortcuts_one({ count })
    : m.my_places_transfer_shortcuts_many({ count });

const takenText = (shortcuts: Shortcuts, sent: SentShortcuts): string | undefined => {
  const { home, work, own } = shortcutsTaken(shortcuts, sent);
  const names = [
    ...(home === undefined ? [] : [m.shortcuts_home()]),
    ...(work === undefined ? [] : [m.shortcuts_work()]),
    ...(own.length === 0 ? [] : [ownCounted(own.length)])
  ];
  return names.length === 0 ? undefined : new Intl.ListFormat(getLocale(), { type: 'conjunction' }).format(names);
};

export { takenText };
