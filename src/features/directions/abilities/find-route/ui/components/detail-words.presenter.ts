import { m } from '#i18n/messages';
import { proposalWords } from './proposal-words.presenter';
import { routeWords } from './route-words.presenter';
import type { StationWords } from './station-advice.presenter';
import type { DepartureWords } from './transit-departures.presenter';
import type { StepWords } from './transit-steps.presenter';

const stationWords: StationWords = {
  entrance: (code) => m.directions_entrance_best({ code }),
  exit: (code) => m.directions_exit_best({ code }),
  exitNamed: (code, name) => m.directions_exit_best_named({ code, name }),
  stay: () => m.directions_stay_inside(),
  places: {
    front: () => m.directions_board_front(),
    middle: () => m.directions_board_middle(),
    back: () => m.directions_board_back()
  },
  board: (position, car, cars) => m.directions_board_car({ position, car, cars })
};

const stepWords: StepWords = {
  alerts: proposalWords.alerts,
  stations: stationWords,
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
