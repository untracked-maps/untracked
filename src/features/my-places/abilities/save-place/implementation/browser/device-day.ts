const YEAR_DIGITS = 4;

const DIGITS = 2;

const FIRST_MONTH = 1;

const dayOf = (now: Date): string =>
  [
    String(now.getFullYear()).padStart(YEAR_DIGITS, '0'),
    String(now.getMonth() + FIRST_MONTH).padStart(DIGITS, '0'),
    String(now.getDate()).padStart(DIGITS, '0')
  ].join('-');

export { dayOf };
