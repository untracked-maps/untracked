import { map, type Observable, startWith, take } from 'rxjs';

type CreditMapInputs = {
  readonly moves: Observable<unknown>;
};

const FOLDED = true;

const creditMap = ({ moves }: CreditMapInputs): Observable<boolean> =>
  moves.pipe(
    take(1),
    map((): boolean => FOLDED),
    startWith(!FOLDED)
  );

export { creditMap };
