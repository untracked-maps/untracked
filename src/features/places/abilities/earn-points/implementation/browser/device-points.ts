import { defer, type Observable, of } from 'rxjs';
import { type Counted, KINDS, type Kind } from '../../domain/earn-points';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DevicePoints = {
  readonly keptContributions: () => Observable<readonly Counted[]>;
  readonly keepContribution: (counted: Counted) => Observable<unknown>;
};

type Fields = Readonly<Partial<Record<string, unknown>>>;

const CONTRIBUTIONS_KEY = 'untracked-contributions';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const kindOf = (value: unknown): Kind | undefined => KINDS.find((kind) => kind === value);

const countedOf = (value: unknown): readonly Counted[] => {
  const { kind, place, day, points } = fieldsOf(value);
  const checked = kindOf(kind);
  return checked !== undefined &&
    typeof place === 'string' &&
    typeof day === 'string' &&
    DAY.test(day) &&
    Number.isInteger(points) &&
    Number(points) > 0
    ? [{ kind: checked, place, day, points: Number(points) }]
    : [];
};

const keptIn = (local: DeviceStorage): readonly Counted[] => {
  try {
    const stored: unknown = JSON.parse(String(local.getItem(CONTRIBUTIONS_KEY)));
    return Array.isArray(stored) ? stored.flatMap(countedOf) : [];
  } catch {
    return [];
  }
};

const devicePoints = (local: DeviceStorage): DevicePoints => ({
  keptContributions: () => defer(() => of(keptIn(local))),
  keepContribution: (counted) =>
    defer(() => {
      local.setItem(CONTRIBUTIONS_KEY, JSON.stringify([...keptIn(local), counted]));
      return of(counted);
    })
});

export { devicePoints };
