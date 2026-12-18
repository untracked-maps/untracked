import { concatMap, map, type Observable, pairwise } from 'rxjs';
import type { Endpoint, Trip } from './trip';

type Followed = {
  readonly kind: string;
  readonly trip?: Trip;
  readonly guidance?: { readonly kind: string; readonly arrived?: boolean };
};

type Progress = { readonly guided: false } | { readonly guided: true; readonly to: Endpoint; readonly arrived: boolean };

const progressOf = ({ trip, guidance }: Followed): Progress =>
  trip !== undefined && guidance?.kind === 'guided'
    ? { guided: true, to: trip.to, arrived: guidance.arrived === true }
    : { guided: false };

type GuidanceEnd = {
  readonly to: Endpoint;
  readonly arrived: boolean;
};

const endOf = ([was, is]: readonly [Progress, Progress]): readonly GuidanceEnd[] => {
  if (!was.guided) {
    return [];
  }
  if (!is.guided) {
    return [{ to: was.to, arrived: was.arrived }];
  }
  return is.arrived && !was.arrived ? [{ to: is.to, arrived: true }] : [];
};

const guidanceEnds = (followed: Observable<Followed>): Observable<GuidanceEnd> =>
  followed.pipe(map(progressOf), pairwise(), concatMap(endOf));

export { type Followed, type GuidanceEnd, guidanceEnds };
