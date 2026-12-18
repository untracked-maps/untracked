import type { ArriveAction, AskHowItWasPorts, Memory } from '../../domain/ask-how-it-was';

type ArrivalStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DeviceArrivals = Pick<AskHowItWasPorts, 'remembered' | 'remember'>;

type Fields = Readonly<Partial<Record<string, unknown>>>;

const ARRIVALS_KEY = 'untracked-arrivals';

const EMPTY: Memory = { arrivals: [], asked: [] };

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

const isTime = (value: unknown): value is string => isText(value) && !Number.isNaN(Date.parse(value));

const arrivalOf = (value: unknown): readonly ArriveAction[] => {
  const { toLocation, endTime } = fieldsOf(value);
  const { identifier, name } = fieldsOf(toLocation);
  return isText(identifier) && isText(name) && isTime(endTime)
    ? [{ toLocation: { identifier, name }, endTime: new Date(endTime).toISOString() }]
    : [];
};

const listOf = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

const memoryOf = (value: unknown): Memory => {
  const { arrivals, asked } = fieldsOf(value);
  return { arrivals: listOf(arrivals).flatMap(arrivalOf), asked: listOf(asked).filter(isText) };
};

const parsed = (text: string | null): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return EMPTY;
  }
};

const deviceArrivals = (storage: ArrivalStorage): DeviceArrivals => ({
  remembered: (): Memory => memoryOf(parsed(storage.getItem(ARRIVALS_KEY))),
  remember: (memory): void => storage.setItem(ARRIVALS_KEY, JSON.stringify(memory))
});

export { deviceArrivals };
