import { type WhenOnline, whenOnlineIn } from './network';

const PAUSE_BETWEEN_TRIES = 1000;

const whenOnline: WhenOnline = whenOnlineIn(globalThis, PAUSE_BETWEEN_TRIES);

const onceOnline =
  <Loaded>(load: () => Promise<Loaded>) =>
  (): Promise<Loaded> =>
    whenOnline(load);

export { onceOnline, whenOnline };
