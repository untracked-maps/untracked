import { m } from '#i18n/messages';
import type { GuidanceWords } from './guidance.presenter';
import { routeWords } from './route-words.presenter';

const { minutes, hours, turns, arrivalAt, stopAt, position } = routeWords;

const guidanceWords: GuidanceWords = { minutes, hours, turns, arrivalAt, stopAt, position, now: () => m.guidance_now() };

export { guidanceWords };
