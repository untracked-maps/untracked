import { type WhenOnline, whenOnlineIn } from './network';

const PAUSE_BETWEEN_TRIES = 1000;

const whenOnline: WhenOnline = whenOnlineIn(globalThis, PAUSE_BETWEEN_TRIES);

export { whenOnline };
