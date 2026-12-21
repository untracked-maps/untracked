import { defer, type Observable, of } from 'rxjs';
import { type Counted, KINDS, type Kind } from '../../domain/counted';

type DeviceStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DevicePoints = {
  readonly keptContributions: () => Observable<readonly Counted[]>;
  readonly keepContribution: (counted: Counted) => Observable<unknown>;
  readonly keptSeen: () => Observable<number>;
  readonly keepSeen: (seen: number) => Observable<unknown>;
};

type Fields = Readonly<Partial<Record<string, unknown>>>;

const CONTRIBUTIONS_KEY = 'untracked-contributions';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const kindOf = (value: unknown): Kind | undefined => KINDS.find((kind) => kind === value);

const optionalOf = ({
  category,
  postalCode,
  addressLocality
}: Fields): Pick<Counted, 'category' | 'postalCode' | 'addressLocality'> => ({
  ...(typeof category === 'string' ? { category } : {}),
  ...(typeof postalCode === 'string' ? { postalCode } : {}),
  ...(typeof addressLocality === 'string' ? { addressLocality } : {})
});

const countedOf = (value: unknown): readonly Counted[] => {
  const fields = fieldsOf(value);
  const { kind, place, day, points } = fields;
  const checked = kindOf(kind);
  return checked !== undefined &&
    typeof place === 'string' &&
    typeof day === 'string' &&
    DAY.test(day) &&
    Number.isInteger(points) &&
    Number(points) > 0
    ? [{ kind: checked, place, day, points: Number(points), ...optionalOf(fields) }]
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

const SEEN_KEY = 'untracked-contributions-seen';

const seenIn = (local: DeviceStorage): number => {
  const seen = Number(local.getItem(SEEN_KEY));
  return Number.isInteger(seen) ? Math.max(seen, 0) : 0;
};

const devicePoints = (local: DeviceStorage): DevicePoints => ({
  keptContributions: () => defer(() => of(keptIn(local))),
  keepContribution: (counted) =>
    defer(() => {
      local.setItem(CONTRIBUTIONS_KEY, JSON.stringify([...keptIn(local), counted]));
      return of(counted);
    }),
  keptSeen: () => defer(() => of(seenIn(local))),
  keepSeen: (seen) =>
    defer(() => {
      local.setItem(SEEN_KEY, String(seen));
      return of(seen);
    })
});

export { devicePoints };
