import { m } from '#i18n/messages';
import type { ChoiceWords } from './route-choice.presenter';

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

export { routeWords };
