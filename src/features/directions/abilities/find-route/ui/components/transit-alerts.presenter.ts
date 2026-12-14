import type { Alert, AlertCause, Ride } from '../../domain/itinerary';
import { type AlertLevel, levelOf, type Warning } from '../../domain/traffic-alerts';
import { clockText, wallTextOf } from './trip-time.presenter';

type AlertWords = {
  readonly titles: Readonly<Record<AlertLevel, (stop: string) => string>>;
  readonly causes: ReadonlyMap<AlertCause, () => string>;
  readonly causeAt: (cause: string, stop: string) => string;
  readonly atStop: (stop: string) => string;
  readonly untilDay: (date: string) => string;
  readonly untilTime: (time: string) => string;
  readonly more: (count: number) => string;
  readonly warnings: Readonly<Record<Warning['level'], (line: string, stop: string) => string>>;
};

type AlertLine = { readonly level: AlertLevel; readonly title: string; readonly detail: string };

type Clock = { readonly locale: string; readonly timeZone: string };

const DATE_LENGTH = 10;

const dayOf = (at: Date, timeZone: string): string => wallTextOf(at, timeZone).slice(0, DATE_LENGTH);

const dateText = (at: Date, { locale, timeZone }: Clock): string =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone }).format(at);

const untilText = ({ end }: Alert, { departure }: Ride, words: AlertWords, clock: Clock): string => {
  if (end === undefined) {
    return '';
  }
  return dayOf(end, clock.timeZone) === dayOf(departure, clock.timeZone)
    ? words.untilTime(clockText(end, clock.locale, clock.timeZone))
    : words.untilDay(dateText(end, clock));
};

const placeText = ({ cause, stop }: Alert, words: AlertWords): string => {
  const told = words.causes.get(cause)?.() ?? '';
  if (stop === undefined) {
    return told;
  }
  return told === '' ? words.atStop(stop) : words.causeAt(told, stop);
};

const alertLinesOf = (ride: Ride, words: AlertWords, clock: Clock): readonly AlertLine[] =>
  (ride.alerts ?? []).map((alert) => {
    const level = levelOf(alert);
    return {
      level,
      title: words.titles[level](alert.stop ?? ''),
      detail: [placeText(alert, words), untilText(alert, ride, words, clock)].filter((part) => part !== '').join(' · ')
    };
  });

const closedStopsOf = ({ alerts = [] }: Ride): ReadonlySet<string> =>
  new Set(alerts.flatMap(({ effect, stop }) => (effect === 'NO_SERVICE' && stop !== undefined ? [stop] : [])));

const warningText = (warning: Warning, line: string, words: AlertWords): string =>
  words.warnings[warning.level](line, warning.stop ?? '');

export { type AlertLine, type AlertWords, alertLinesOf, closedStopsOf, warningText };
