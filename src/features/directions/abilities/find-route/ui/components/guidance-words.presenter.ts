import { m } from '#i18n/messages';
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
  spokenIn: (distance, instruction) => m.guidance_spoken_in({ distance, instruction }),
  spokenNow: (instruction) => m.guidance_spoken_now({ instruction }),
  spokenOff: () => m.guidance_spoken_off()
};

export { guidanceWords };
