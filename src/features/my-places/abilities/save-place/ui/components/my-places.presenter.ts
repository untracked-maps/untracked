import { m } from '#i18n/messages';
import { isNamed } from '../../../../domain/place-lists';
import type { ListInUse } from '../../domain/lists-in-use';

type Folded = {
  readonly shown: readonly ListInUse[];
  readonly hidden: number;
};

const SHOWN_WHOLE = 5;

const SHOWN_FOLDED = 4;

const YESTERDAY = 1;

const foldedOf = (lists: readonly ListInUse[], unfolded: boolean): Folded =>
  unfolded || lists.length <= SHOWN_WHOLE
    ? { shown: lists, hidden: 0 }
    : { shown: lists.slice(0, SHOWN_FOLDED), hidden: lists.length - SHOWN_FOLDED };

const isFoldable = (lists: readonly ListInUse[]): boolean => lists.length > SHOWN_WHOLE;

const DONE_TEXTS = {
  added: [m.my_places_added_today, m.my_places_added_yesterday, m.my_places_added_days_ago],
  opened: [m.my_places_opened_today, m.my_places_opened_yesterday, m.my_places_opened_days_ago]
} as const;

const lastDoneText = ({ lastDone }: ListInUse): string | undefined => {
  if (lastDone === undefined) {
    return undefined;
  }
  const [today, yesterday, daysAgo] = DONE_TEXTS[lastDone.done];
  if (lastDone.daysAgo === 0) {
    return today();
  }
  return lastDone.daysAgo === YESTERDAY ? yesterday() : daysAgo({ count: lastDone.daysAgo });
};

const refusalOf = (lists: readonly ListInUse[], typed: string, favouritesName: string): string | undefined =>
  lists.some(({ list }) => isNamed(typed.trim(), favouritesName)(list)) ? m.my_places_name_taken() : undefined;

export { foldedOf, isFoldable, lastDoneText, refusalOf };
