import type { Itinerary, Leg, Ride } from './itinerary';

const SHORT_TRANSFER_SECONDS = 600;

const rideAfter = (legs: readonly Leg[], index: number): number =>
  legs.findIndex((leg, other) => other > index && leg.ride !== undefined);

const rideBefore = (legs: readonly Leg[], index: number): number =>
  legs.findLastIndex((leg, other) => other < index && leg.ride !== undefined);

const shortBetween = (legs: readonly Leg[], from: number, to: number): boolean =>
  from !== -1 &&
  to !== -1 &&
  legs.slice(from + 1, to).reduce((seconds, { duration = 0 }) => seconds + duration, 0) < SHORT_TRANSFER_SECONDS;

const staying = ({ exit: _, ...ride }: Ride): Ride => ({ ...ride, stays: true });

const arriving = ({ entrance: _, ...ride }: Ride): Ride => ride;

const advised =
  (legs: readonly Leg[]) =>
  (leg: Leg, index: number): Leg => {
    if (leg.ride === undefined) {
      return leg;
    }
    const stays = shortBetween(legs, index, rideAfter(legs, index));
    const arrives = shortBetween(legs, rideBefore(legs, index), index);
    const left = stays ? staying(leg.ride) : leg.ride;
    return { ...leg, ride: arrives ? arriving(left) : left };
  };

const withStationsTold = (route: Itinerary): Itinerary => {
  const [first, ...others] = route.legs;
  const advise = advised(route.legs);
  return { ...route, legs: [advise(first, 0), ...others.map((leg, index) => advise(leg, index + 1))] };
};

export { withStationsTold };
