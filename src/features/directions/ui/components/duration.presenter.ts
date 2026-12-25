type DurationWords = {
  readonly minutes: (minutes: number) => string;
  readonly hours: (hours: number, minutes: string) => string;
};

const MINUTES_PER_HOUR = 60;

const durationIn = (minutes: number, words: DurationWords): string =>
  minutes < MINUTES_PER_HOUR
    ? words.minutes(minutes)
    : words.hours(Math.floor(minutes / MINUTES_PER_HOUR), String(minutes % MINUTES_PER_HOUR).padStart(2, '0'));

export { type DurationWords, durationIn, MINUTES_PER_HOUR };
