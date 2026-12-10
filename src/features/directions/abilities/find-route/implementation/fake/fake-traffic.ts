import type { Traffic, TrafficLevel } from '../../domain/itinerary';
import type { Coordinates } from '../../domain/trip';
import { inParis } from './fake-paris';

type Day = 'weekday' | 'saturday' | 'sunday';

const PROFILE: Readonly<Record<Day, string>> = {
  weekday: 'llllllmhshmmmmmmmhhhmmll',
  saturday: 'llllllllllmmmmmmmmmmllll',
  sunday: 'llllllllllllllllmmmmllll'
};

const LEVELS: Readonly<Record<string, TrafficLevel>> = { m: 'moderate', h: 'heavy', s: 'severe' };

const SLOWER: Readonly<Record<TrafficLevel, number>> = { light: 1, moderate: 1.25, heavy: 1.5, severe: 2 };

const DAYS: ReadonlyMap<string, Day> = new Map([
  ['Sat', 'saturday'],
  ['Sun', 'sunday']
]);

const MILLISECONDS_PER_HOUR = 3_600_000;

const wallOf = (at: Date): { readonly day: Day; readonly hour: number } => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(at);
  const partOf = (type: 'weekday' | 'hour'): string => String(parts.find((part) => part.type === type)?.value);
  return { day: DAYS.get(partOf('weekday')) ?? 'weekday', hour: Number(partOf('hour')) };
};

const levelAt = (at: Date): TrafficLevel => {
  const { day, hour } = wallOf(at);
  return LEVELS[PROFILE[day].charAt(hour)] ?? 'light';
};

const hourOf = (at: Date): Date => new Date(Math.floor(at.getTime() / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR);

const trafficBetween = (from: Coordinates, to: Coordinates, at: Date): Traffic =>
  inParis(from) || inParis(to) ? { kind: 'usual', level: levelAt(at), hour: hourOf(at) } : { kind: 'free-flow' };

const slowedBy = (traffic: Traffic): number => (traffic.kind === 'usual' ? SLOWER[traffic.level] : 1);

export { slowedBy, trafficBetween };
