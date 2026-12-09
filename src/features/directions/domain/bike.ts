const BIKES = ['regular', 'electric', 'shared'] as const;

type Bike = (typeof BIKES)[number];

const SECONDS_PER_HOUR = 3600;
const METRES_PER_KILOMETRE = 1000;
const ELECTRIC_KILOMETRES_PER_HOUR = 22;

const cyclingSpeedOf = (bike: Bike): number | undefined =>
  bike === 'electric' ? (ELECTRIC_KILOMETRES_PER_HOUR * METRES_PER_KILOMETRE) / SECONDS_PER_HOUR : undefined;

export { BIKES, type Bike, cyclingSpeedOf };
