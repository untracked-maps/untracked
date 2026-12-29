import { tellingMissedLoads, type WhenOnline, whenOnlineIn } from './network';

const PAUSE_BETWEEN_TRIES = 1000;

const quietlyWhenOnline: WhenOnline = whenOnlineIn(globalThis, PAUSE_BETWEEN_TRIES);

const whenOnline: WhenOnline = tellingMissedLoads(globalThis, quietlyWhenOnline);

const onceOnline =
  <Loaded>(load: () => Promise<Loaded>) =>
  (): Promise<Loaded> =>
    quietlyWhenOnline(load);

export { onceOnline, quietlyWhenOnline, whenOnline };
