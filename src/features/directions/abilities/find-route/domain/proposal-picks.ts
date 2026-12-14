import { map, merge, type Observable, scan, startWith } from 'rxjs';
import type { Chosen } from './route-choice';

type Picked = Omit<Chosen, 'mode'>;

type Repick = (picked: Picked) => Picked;

const FIRST_PICKED: Picked = { rank: 0, detail: false, departure: 0 };

const unframed = ({ step: _, ...picked }: Picked): Picked => picked;

const toRank =
  (rank: number): Repick =>
  (): Picked => ({ rank, detail: false, departure: 0 });

const toDetail =
  (rank: number | undefined): Repick =>
  (picked: Picked): Picked =>
    rank === undefined
      ? { ...unframed(picked), detail: false }
      : { rank, detail: true, departure: rank === picked.rank ? picked.departure : 0 };

const toDeparture =
  (departure: number): Repick =>
  (picked: Picked): Picked => ({ ...unframed(picked), departure });

const toStep =
  (step: number | undefined): Repick =>
  (picked: Picked): Picked =>
    step === undefined || !picked.detail ? unframed(picked) : { ...picked, step };

type Picking = {
  readonly ranks: Observable<number>;
  readonly details: Observable<number | undefined>;
  readonly departures: Observable<number>;
  readonly steps: Observable<number | undefined>;
};

const pickedOf = ({ ranks, details, departures, steps }: Picking): Observable<Picked> =>
  merge(ranks.pipe(map(toRank)), details.pipe(map(toDetail)), departures.pipe(map(toDeparture)), steps.pipe(map(toStep))).pipe(
    scan((picked, pick) => pick(picked), FIRST_PICKED),
    startWith(FIRST_PICKED)
  );

export { type Picking, pickedOf };
