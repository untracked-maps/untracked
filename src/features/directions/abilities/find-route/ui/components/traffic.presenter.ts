import type { Directions } from '../../domain/find-route';
import type { TrafficLevel } from '../../domain/itinerary';

type TrafficWords = {
  readonly usual: (level: string, day: string, hour: string) => string;
  readonly freeFlow: () => string;
  readonly levels: Readonly<Record<TrafficLevel, () => string>>;
};

type Place = { readonly locale: string; readonly timeZone: string };

const LEADING_ZERO = /0(?=\d)/u;

const trafficOf = (directions: Directions, words: TrafficWords, { locale, timeZone }: Place): string | undefined => {
  const traffic = directions.kind === 'routed' ? directions.routes[directions.mode]?.traffic : undefined;
  if (traffic === undefined) {
    return undefined;
  }
  return traffic.kind === 'usual'
    ? words.usual(
        words.levels[traffic.level](),
        new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long' }).format(traffic.hour),
        new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric' }).format(traffic.hour).replace(LEADING_ZERO, '')
      )
    : words.freeFlow();
};

export { type TrafficWords, trafficOf };
