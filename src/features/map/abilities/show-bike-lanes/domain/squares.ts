type Bounds = {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
};

type Square = {
  readonly column: number;
  readonly row: number;
};

const COLUMNS_PER_DEGREE = 10;

const ROWS_PER_DEGREE = 20;

const between = (first: number, last: number): readonly number[] =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const squaresIn = ({ west, south, east, north }: Bounds): readonly Square[] => {
  const rows = between(Math.floor(south * ROWS_PER_DEGREE), Math.floor(north * ROWS_PER_DEGREE));
  return between(Math.floor(west * COLUMNS_PER_DEGREE), Math.floor(east * COLUMNS_PER_DEGREE)).flatMap((column) =>
    rows.map((row) => ({ column, row }))
  );
};

const boundsOf = ({ column, row }: Square): Bounds => ({
  west: column / COLUMNS_PER_DEGREE,
  south: row / ROWS_PER_DEGREE,
  east: (column + 1) / COLUMNS_PER_DEGREE,
  north: (row + 1) / ROWS_PER_DEGREE
});

export { type Bounds, boundsOf, type Square, squaresIn };
