import type { Shortcuts } from '../../../domain/shortcuts';
import type { SentShortcut, SentShortcuts } from '../../../domain/transfer';
import { FIXED_SHORTCUTS, type FixedShortcut, isFull, shortcutName, withFixed, withOwn } from './shortcuts';

const isNamed =
  (name: string) =>
  (shortcut: { readonly name: string }): boolean =>
    shortcut.name.toLocaleLowerCase() === name.toLocaleLowerCase();

const withSentOwn = (shortcuts: Shortcuts, { name: sentName, icon, place }: SentShortcut): Shortcuts => {
  const name = shortcutName(sentName);
  return isFull(shortcuts) || shortcuts.own.some(isNamed(name)) ? shortcuts : withOwn(shortcuts, name, icon, place);
};

const withSentFixed =
  (sent: SentShortcuts) =>
  (shortcuts: Shortcuts, fixed: FixedShortcut): Shortcuts =>
    shortcuts[fixed] === undefined ? withFixed(shortcuts, fixed, sent[fixed]) : shortcuts;

const transferredInto = (shortcuts: Shortcuts, sent: SentShortcuts): Shortcuts =>
  sent.own.reduce(withSentOwn, FIXED_SHORTCUTS.reduce(withSentFixed(sent), shortcuts));

const fixedTaken = (before: Shortcuts, after: Shortcuts, fixed: FixedShortcut): Partial<SentShortcuts> => {
  const place = after[fixed];
  return place === undefined || before[fixed] !== undefined ? {} : { [fixed]: place };
};

const shortcutsTaken = (shortcuts: Shortcuts, sent: SentShortcuts): SentShortcuts => {
  const after = transferredInto(shortcuts, sent);
  return {
    ...fixedTaken(shortcuts, after, 'home'),
    ...fixedTaken(shortcuts, after, 'work'),
    own: after.own.slice(shortcuts.own.length).map(({ name, icon, place }) => ({ name, icon, place }))
  };
};

export { shortcutsTaken, transferredInto };
