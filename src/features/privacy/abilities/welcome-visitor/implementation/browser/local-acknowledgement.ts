import { BehaviorSubject } from 'rxjs';
import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';
import type { Acknowledged } from '../../domain/welcome-visitor';

export type Acknowledgement = {
  readonly acknowledged: Acknowledged;
  readonly acknowledge: () => void;
};

export const localAcknowledgement = (storage: Pick<Storage, 'getItem' | 'setItem'>, key: string): Acknowledgement => {
  const acknowledged$ = new BehaviorSubject(storage.getItem(key) === 'true');
  return {
    acknowledged: () => acknowledged$.asObservable(),
    acknowledge: (): void => {
      keepIfPossible(storage, key, 'true');
      acknowledged$.next(true);
    }
  };
};
