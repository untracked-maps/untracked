type Car = { readonly x: number; readonly head: boolean; readonly chosen: boolean };

const FEWEST = 2;
const MOST = 10;
const PITCH = 25;
const MARGIN = 4;

const drawnOf = (cars: number): number => Math.min(MOST, Math.max(FEWEST, cars));

const carsOf = (car: number, cars: number): readonly Car[] => {
  const drawn = drawnOf(cars);
  return Array.from({ length: drawn }, (_, index) => ({
    x: index * PITCH,
    head: index === drawn - 1,
    chosen: drawn - index === car
  }));
};

const widthOf = (cars: number): number => drawnOf(cars) * PITCH + MARGIN;

export { carsOf, widthOf };
