import type { Week } from './opening-week';
import { type ParseHours, readWeek } from './read-week';
import { type Checked, checked } from './typed-lines';
import { checkedWeek } from './written-week';

const confirmedWeek =
  (parse: ParseHours) =>
  (week: Week, known: readonly (string | undefined)[], country: string | undefined): Checked<string> => {
    const same = known.find((value) => {
      const read = readWeek(parse)(value, country);
      return value !== undefined && read.readable && JSON.stringify(read.week) === JSON.stringify(week);
    });
    return same === undefined ? checkedWeek(week) : checked(same);
  };

export { confirmedWeek };
