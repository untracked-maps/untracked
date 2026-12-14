import { m } from '#i18n/messages';
import { proposalWords } from './proposal-words.presenter';
import { routeWords } from './route-words.presenter';
import type { DepartureWords } from './transit-departures.presenter';
import type { StepWords } from './transit-steps.presenter';

const stepWords: StepWords = {
  alerts: proposalWords.alerts,
  closed: () => m.directions_alert_closed(),
  minutes: routeWords.minutes,
  hours: routeWords.hours,
  badges: proposalWords.badges,
  spoken: proposalWords.spoken,
  walkTo: (lieu) => m.directions_walk_to({ lieu }),
  transferTo: (lieu) => m.directions_transfer_to({ lieu }),
  walked: (temps, distance) => m.directions_walked({ temps, distance }),
  ride: (ligne, destination, station) => m.directions_ride({ ligne, destination, station }),
  stops: (count, temps) =>
    count === 1 ? m.directions_ride_stops_one({ count, temps }) : m.directions_ride_stops_many({ count, temps }),
  alight: (station) => m.directions_alight({ station }),
  stopAt: routeWords.stopAt,
  resumesAt: routeWords.resumesAt,
  arrivalAt: routeWords.arrivalAt,
  position: routeWords.position
};

const departureWords: DepartureWords = {
  towards: (destination) => m.directions_departure_towards({ destination }),
  leavesIn: (minutes) => m.directions_departure_in({ minutes }),
  leavesNow: () => m.directions_departure_now()
};

export { departureWords, stepWords };
