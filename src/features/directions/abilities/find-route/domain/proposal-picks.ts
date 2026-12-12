import { map, merge, type Observable, scan, startWith } from 'rxjs';
import type { Chosen } from './route-choice';

type Picked = Omit<Chosen, 'mode'>;

type Repick = (picked: Picked) => Picked;

const FIRST_PICKED: Picked = { rank: 0, detail: false, departure: 0 };

const toRank =
  (rank: number): Repick =>
  (): Picked => ({ rank, detail: false, departure: 0 });

const toDetail =
  (rank: number | undefined): Repick =>
  (picked: Picked): Picked =>
    rank === undefined
      ? { ...picked, detail: false }
      : { rank, detail: true, departure: rank === picked.rank ? picked.departure : 0 };

const toDeparture =
  (departure: number): Repick =>
  (picked: Picked): Picked => ({ ...picked, departure });

type Picking = {
  readonly ranks: Observable<number>;
  readonly details: Observable<number | undefined>;
  readonly departures: Observable<number>;
};

const pickedOf = ({ ranks, details, departures }: Picking): Observable<Picked> =>
  merge(ranks.pipe(map(toRank)), details.pipe(map(toDetail)), departures.pipe(map(toDeparture))).pipe(
    scan((picked, pick) => pick(picked), FIRST_PICKED),
    startWith(FIRST_PICKED)
  );

export { type Picked, type Picking, pickedOf };
