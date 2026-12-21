import type { Memory, RemindToInstallPorts } from '../../domain/remind-to-install';

type ReminderStorage = Pick<Storage, 'getItem' | 'setItem'>;

type DeviceReminder = Pick<RemindToInstallPorts, 'remembered' | 'remember'>;

type Fields = Readonly<Partial<Record<string, unknown>>>;

const REMINDER_KEY = 'untracked-install-reminder';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const fieldsOf = (value: unknown): Fields => Object.fromEntries(Object.entries(new Object(value)));

const isDay = (value: unknown): value is string =>
  typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(value));

const daysOf = (value: unknown): readonly string[] => (Array.isArray(value) ? value.filter(isDay) : []);

const memoryOf = (value: unknown): Memory => {
  const { days, used, later } = fieldsOf(value);
  return { days: daysOf(days), used: used === true, later: daysOf(later) };
};

const parsed = (text: string | null): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return undefined;
  }
};

const deviceReminder = (storage: ReminderStorage): DeviceReminder => ({
  remembered: (): Memory => memoryOf(parsed(storage.getItem(REMINDER_KEY))),
  remember: (memory): void => storage.setItem(REMINDER_KEY, JSON.stringify(memory))
});

export { deviceReminder };
