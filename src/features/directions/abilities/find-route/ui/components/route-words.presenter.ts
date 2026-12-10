import { m } from '#i18n/messages';
import type { RentalWords } from './rental-steps.presenter';
import type { ChoiceWords } from './route-choice.presenter';
import type { TrafficWords } from './traffic.presenter';
import type { ProposalWords } from './transit-proposals.presenter';

const routeWords: ChoiceWords = {
  minutes: (minutes) => m.directions_minutes({ minutes }),
  hours: (hours, minutes) => m.directions_hours({ heures: hours, minutes }),
  arrival: (time, distance) => m.directions_arrival({ time, distance }),
  departure: (time, distance) => m.directions_departure({ time, distance }),
  more: (minutes) => m.directions_more_minutes({ minutes }),
  fewer: (minutes) => m.directions_fewer_minutes({ minutes }),
  sameTimeLonger: (distance) => m.directions_same_time_longer({ distance }),
  sameTime: () => m.directions_same_time(),
  bubbleMore: (minutes) => m.directions_bubble_more({ minutes }),
  bubbleLess: (minutes) => m.directions_bubble_less({ minutes }),
  bubbleSame: () => m.directions_bubble_same(),
  choose: (temps, rapport) => m.directions_choose_route({ temps, rapport }),
  turns: {
    depart: () => m.directions_step_depart(),
    left: () => m.directions_step_left(),
    right: () => m.directions_step_right()
  },
  arrivalAt: (destination) => m.directions_step_arrival({ destination }),
  stopAt: (stop) => m.directions_step_stop({ stop }),
  resumesAt: (time) => m.directions_step_resume({ time }),
  position: () => m.directions_your_position()
};

const rentalWords: RentalWords = {
  walkToStation: (station, minutes) => m.directions_rental_walk_start({ station, minutes }),
  ride: (service, start, end, minutes) => m.directions_rental_ride({ service, start, end, minutes }),
  walkToEnd: (minutes) => m.directions_rental_walk_end({ minutes }),
  bikes: (count) => (count === 1 ? m.directions_rental_bikes_one({ count }) : m.directions_rental_bikes_many({ count })),
  electric: (count) =>
    count === 1 ? m.directions_rental_electric_one({ count }) : m.directions_rental_electric_many({ count }),
  docks: (count) => (count === 1 ? m.directions_rental_docks_one({ count }) : m.directions_rental_docks_many({ count })),
  open: (service) => m.directions_rental_open({ service }),
  note: () => m.directions_rental_note(),
  bikesOnlyNote: () => m.directions_rental_note_bikes(),
  docksUnknown: () => m.directions_rental_docks_unknown()
};

const trafficWords: TrafficWords = {
  usual: (level, day, hour) => m.directions_traffic_usual({ niveau: level, jour: day, heure: hour }),
  freeFlow: () => m.directions_traffic_free_flow(),
  levels: {
    light: () => m.directions_traffic_light(),
    moderate: () => m.directions_traffic_moderate(),
    heavy: () => m.directions_traffic_heavy(),
    severe: () => m.directions_traffic_severe()
  }
};

const proposalWords: ProposalWords = {
  minutes: routeWords.minutes,
  hours: routeWords.hours,
  arrival: routeWords.arrival,
  departure: routeWords.departure,
  badges: {
    subway: (ligne) => m.directions_line_subway({ ligne }),
    rail: (ligne) => m.directions_line_rail({ ligne }),
    tram: (ligne) => m.directions_line_tram({ ligne }),
    bus: (ligne) => m.directions_line_bus({ ligne })
  },
  spoken: {
    subway: (ligne) => m.directions_line_subway_spoken({ ligne }),
    rail: (ligne) => m.directions_line_rail_spoken({ ligne }),
    tram: (ligne) => m.directions_line_tram_spoken({ ligne }),
    bus: (ligne) => m.directions_line_bus_spoken({ ligne })
  },
  followedBy: (start, end) => m.directions_lines_then({ start, end }),
  span: (start, end) => m.directions_proposal_times({ start, end }),
  leavesIn: (station, minutes) => m.directions_leaves_in({ station, minutes }),
  leavesNow: (station) => m.directions_leaves_now({ station }),
  leavesNowThen: (station, minutes) => m.directions_leaves_now_then({ station, minutes }),
  passes: (station, time) => m.directions_passes({ station, time }),
  train: (station, time, destination) => m.directions_train({ station, time, destination })
};

export { proposalWords, rentalWords, routeWords, trafficWords };
