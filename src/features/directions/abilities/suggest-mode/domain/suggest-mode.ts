import { combineLatest, distinctUntilChanged, map, type Observable } from 'rxjs';
import { type Bike, cyclingSpeedOf } from '../../../domain/bike';
import type { Mode } from '../../../domain/mode';

type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type Suggestion =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'near' }
  | { readonly kind: 'estimated'; readonly mode: Mode; readonly minutes: number };

type SuggestModePorts = {
  readonly keptMode: () => Observable<Mode | undefined>;
  readonly keptBike: () => Observable<Bike | undefined>;
};

type SuggestModeInputs = {
  readonly positions: Observable<Coordinates | undefined>;
  readonly destination: Coordinates;
};

const EARTH_RADIUS = 6_371_008.8;
const DEGREES_PER_HALF_TURN = 180;
const DETOUR = 1.3;
const NEAR_METRES = 60;
const METRES_PER_MINUTE: Readonly<Record<Mode, number>> = { walk: 80, bike: 250, transit: 330, car: 300 };
const WAIT_MINUTES: Readonly<Record<Mode, number>> = { walk: 0, bike: 0, transit: 4, car: 0 };
const SHORT_WALK = 10;
const FIRST_WALK = 20;
const LONGEST: Readonly<Record<Mode, number>> = {
  walk: 25,
  bike: 45,
  transit: Number.POSITIVE_INFINITY,
  car: Number.POSITIVE_INFINITY
};

const FIRST_BIKE: Bike = 'regular';

const UNKNOWN: Suggestion = { kind: 'unknown' };
const NEAR: Suggestion = { kind: 'near' };

const inRadians = (degrees: number): number => (degrees / DEGREES_PER_HALF_TURN) * Math.PI;

const crowMetres = (from: Coordinates, to: Coordinates): number => {
  const across = Math.sin(inRadians(to.latitude - from.latitude) / 2) ** 2;
  const along =
    Math.cos(inRadians(from.latitude)) *
    Math.cos(inRadians(to.latitude)) *
    Math.sin(inRadians(to.longitude - from.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(across + along));
};

const SECONDS_PER_MINUTE = 60;

const metresPerMinute = (mode: Mode, bike: Bike): number => {
  const cyclingSpeed = mode === 'bike' ? cyclingSpeedOf(bike) : undefined;
  return cyclingSpeed === undefined ? METRES_PER_MINUTE[mode] : cyclingSpeed * SECONDS_PER_MINUTE;
};

const minutesBy =
  (metres: number, bike: Bike) =>
  (mode: Mode): number =>
    Math.round((metres * DETOUR) / metresPerMinute(mode, bike) + WAIT_MINUTES[mode]);

const modeFor = (minutes: (mode: Mode) => number, kept: Mode | undefined): Mode => {
  const walking = minutes('walk');
  if (walking <= SHORT_WALK) {
    return 'walk';
  }
  if (kept === undefined) {
    return walking <= FIRST_WALK ? 'walk' : 'transit';
  }
  return minutes(kept) <= LONGEST[kept] ? kept : 'transit';
};

type Kept = { readonly mode: Mode | undefined; readonly bike: Bike };

const suggestionOf = (position: Coordinates | undefined, destination: Coordinates, kept: Kept): Suggestion => {
  if (position === undefined) {
    return UNKNOWN;
  }
  const metres = crowMetres(position, destination);
  if (metres < NEAR_METRES) {
    return NEAR;
  }
  const minutes = minutesBy(metres, kept.bike);
  const mode = modeFor(minutes, kept.mode);
  return { kind: 'estimated', mode, minutes: minutes(mode) };
};

const sameSuggestion = (before: Suggestion, after: Suggestion): boolean => JSON.stringify(before) === JSON.stringify(after);

const suggestMode =
  ({ keptMode, keptBike }: SuggestModePorts) =>
  ({ positions, destination }: SuggestModeInputs): Observable<Suggestion> =>
    combineLatest([keptMode(), keptBike(), positions]).pipe(
      map(([mode, bike, position]) => suggestionOf(position, destination, { mode, bike: bike ?? FIRST_BIKE })),
      distinctUntilChanged(sameSuggestion)
    );

export { type Suggestion, suggestMode };
