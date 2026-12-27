import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';

type SessionStorage = Pick<Storage, 'getItem' | 'setItem'>;

type LastDeparture = {
  readonly absence: () => number | undefined;
  readonly keepDeparture: (at: number) => void;
};

const DEPARTURE_KEY = 'untracked-maps.left-at';

const lastDeparture = (session: SessionStorage, now: () => number): LastDeparture => ({
  absence: (): number | undefined => {
    const absence = now() - Number(session.getItem(DEPARTURE_KEY) ?? Number.NaN);
    return Number.isNaN(absence) ? undefined : absence;
  },
  keepDeparture: (at): void => {
    keepIfPossible(session, DEPARTURE_KEY, String(at));
  }
});

export { lastDeparture };
