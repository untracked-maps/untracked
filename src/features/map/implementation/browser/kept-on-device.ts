import { BehaviorSubject, type Observable } from 'rxjs';
import { keepIfPossible } from '#libraries/keep-if-possible/keep-if-possible';

type KeptOnDevice<Value> = {
  readonly kept: () => Observable<Value>;
  readonly keep: (value: Value) => void;
};

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'>;

const keptOnDevice = <Value>(
  storage: DeviceStorage,
  key: string,
  [first, ...others]: readonly [Value, ...Value[]]
): KeptOnDevice<Value> => {
  const stored = storage.getItem(key);
  const kept$ = new BehaviorSubject(others.find((value) => String(value) === stored) ?? first);
  return {
    kept: () => kept$.asObservable(),
    keep: (value: Value): void => {
      keepIfPossible(storage, key, String(value));
      kept$.next(value);
    }
  };
};

export { type KeptOnDevice, keptOnDevice };
