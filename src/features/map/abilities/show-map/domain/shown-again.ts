import { filter, map, type Observable, pairwise, withLatestFrom } from 'rxjs';
import type { Coordinates } from './show-map';

type CoveredSheet = {
  readonly shown: Observable<Coordinates | undefined>;
  readonly covered: Observable<boolean>;
};

const shownAgain = ({ shown, covered }: CoveredSheet): Observable<Coordinates> =>
  covered.pipe(
    pairwise(),
    filter(([was, is]) => was && !is),
    withLatestFrom(shown),
    map(([, place]) => place),
    filter((place) => place !== undefined)
  );

export { shownAgain };
