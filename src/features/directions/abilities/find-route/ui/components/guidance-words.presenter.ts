import { m } from '#i18n/messages';
import { stepWords } from './detail-words.presenter';
import type { SpokenWords } from './guidance-spoken.presenter';
import { routeWords } from './route-words.presenter';

const { minutes, hours, turns, arrivalAt, stopAt, position } = routeWords;

const guidanceWords: SpokenWords = {
  minutes,
  hours,
  turns,
  arrivalAt,
  stopAt,
  position,
  now: () => m.guidance_now(),
  arrived: () => m.guidance_arrived(),
  legs: {
    badges: stepWords.badges,
    spoken: stepWords.spoken,
    alerts: stepWords.alerts,
    stations: stepWords.stations,
    walkTo: (lieu) => m.guidance_walk_to({ lieu }),
    walkToAccess: (lieu, code) => m.guidance_walk_to_access({ lieu, code }),
    walkToStation: (station) => m.guidance_walk_to_station({ station }),
    take: (service, origine, destination) => m.guidance_take({ service, origine, destination }),
    drop: (service, station) => m.guidance_drop({ service, station }),
    board: (ligne, direction) => m.guidance_board({ ligne, direction }),
    boardAt: (station, heure) => m.guidance_board_at({ station, heure }),
    boardWhere: (place) => m.guidance_board_where({ position: place }),
    alight: (station) => m.guidance_alight({ station }),
    stops: (count) => (count === 1 ? m.guidance_stops_one({ count }) : m.guidance_stops_many({ count })),
    arrivingAt: (heure) => m.guidance_arriving_at({ heure }),
    exitBy: (code) => m.guidance_exit({ code }),
    stay: () => m.directions_stay_inside(),
    closed: stepWords.closed
  },
  spokenIn: (distance, instruction) => m.guidance_spoken_in({ distance, instruction }),
  spokenNow: (instruction) => m.guidance_spoken_now({ instruction }),
  spokenOff: () => m.guidance_spoken_off(),
  spokenArrived: (lieu) => m.guidance_spoken_arrived({ lieu }),
  spokenBoard: (instruction, heure) => m.guidance_spoken_board({ instruction, heure }),
  spokenAlight: (instruction, compte) => m.guidance_spoken_alight({ instruction, compte })
};

export { guidanceWords };
