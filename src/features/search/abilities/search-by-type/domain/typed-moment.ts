import { at, NIGHT_ENDS, NOW, type TypedMoment, type WallClock, type When } from './moments';

const PASSED_LONG_AGO = 180;

const DAYS_A_WEEK = 7;

const dayOf = ({ ahead, weekday }: TypedMoment, clock: WallClock): number | undefined =>
  weekday === undefined ? ahead : (weekday - clock.weekday + DAYS_A_WEEK) % DAYS_A_WEEK;

const hourTodayOf = (minutes: number, evening: boolean, clock: WallClock): When => {
  if (minutes >= clock.minutes) {
    return at(0, minutes);
  }
  return evening || clock.minutes - minutes < PASSED_LONG_AGO ? NOW : at(1, minutes);
};

const whenTyped = (moment: TypedMoment, clock: WallClock): When => {
  const { minutes } = moment;
  const day = dayOf(moment, clock);
  if (day === undefined) {
    return minutes === undefined ? NOW : hourTodayOf(minutes, moment.evening === true, clock);
  }
  if (minutes === undefined) {
    return { kind: 'day', daysAhead: day };
  }
  if (day === 0 && minutes < clock.minutes) {
    return NOW;
  }
  return at(minutes < NIGHT_ENDS ? day + 1 : day, minutes);
};

export { whenTyped };
