import type { Week } from './opening-week';
import { readWeek } from './read-week';
import { type Checked, checked } from './typed-lines';
import { checkedWeek } from './written-week';

const isReadAs = (value: string, week: Week, country: string | undefined): boolean => {
  const read = readWeek(value, country);
  return read.readable && JSON.stringify(read.week) === JSON.stringify(week);
};

const confirmedWeek = (week: Week, known: readonly (string | undefined)[], country: string | undefined): Checked<string> => {
  const same = known.find((value) => value !== undefined && isReadAs(value, week, country));
  return same === undefined ? checkedWeek(week) : checked(same);
};

export { confirmedWeek };
