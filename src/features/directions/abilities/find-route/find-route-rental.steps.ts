import type { Itinerary, Leg, Step } from './domain/itinerary';
import type { Coordinates } from './domain/trip';

const STATION = { name: 'Quai', vehiclesAvailable: 3 };

const RENTAL: NonNullable<Leg['rental']> = { systemName: 'Vélib’', url: 'https://velib.test/', from: STATION, to: STATION };

const stepAt = (turn: Step['turn'], at: Coordinates): Step => ({ turn, distance: 0, at });

const rentedBetween = (from: Coordinates, to: Coordinates): Itinerary['legs'] => [
  { mode: 'walk', path: [from, from] },
  { mode: 'bike', path: [from, to], rental: RENTAL, steps: [stepAt('depart', from), stepAt('left', to)] },
  { mode: 'walk', path: [to, to], duration: 120, distance: 150 }
];

export { rentedBetween };
