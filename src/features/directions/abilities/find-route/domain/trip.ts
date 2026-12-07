type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type Endpoint = { readonly kind: 'position' } | { readonly kind: 'point'; readonly name: string; readonly at: Coordinates };

type Trip = {
  readonly from: Endpoint;
  readonly to: Endpoint;
};

type Field = keyof Trip;

type ChosenEnd = {
  readonly field: Field;
  readonly end: Endpoint;
};

const swapped = ({ from, to }: Trip): Trip => ({ from: to, to: from });

const withEnd = (trip: Trip, { field, end }: ChosenEnd): Trip => ({ ...trip, [field]: end });

export { type ChosenEnd, type Coordinates, type Endpoint, type Field, swapped, type Trip, withEnd };
