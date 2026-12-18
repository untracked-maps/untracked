type Coordinates = {
  readonly longitude: number;
  readonly latitude: number;
};

type Side = 'north' | 'south' | 'east' | 'west';

type Entrance = { readonly side: Side; readonly at: Coordinates };

type Endpoint =
  | { readonly kind: 'position' }
  | {
      readonly kind: 'point';
      readonly name: string;
      readonly at: Coordinates;
      readonly entrances?: readonly Coordinates[];
      readonly entrance?: Entrance;
      readonly id?: string;
    };

type TripTime = { readonly kind: 'leave' | 'arrive'; readonly at: Date };

type Trip = {
  readonly from: Endpoint;
  readonly via?: Endpoint;
  readonly to: Endpoint;
  readonly when?: TripTime;
};

type Field = 'from' | 'via' | 'to';

type ChosenEnd = {
  readonly field: Field;
  readonly end: Endpoint;
};

const swapped = (trip: Trip): Trip => ({ ...trip, from: trip.to, to: trip.from });

const timed = ({ when: _, ...trip }: Trip, when: TripTime | undefined, now: Date): Trip =>
  when === undefined || when.at.getTime() <= now.getTime() ? trip : { ...trip, when };

const withEnd = (trip: Trip, { field, end }: ChosenEnd): Trip => ({ ...trip, [field]: end });

const withoutStop = ({ via: _, ...trip }: Trip): Trip => trip;

export {
  type ChosenEnd,
  type Coordinates,
  type Endpoint,
  type Field,
  type Side,
  swapped,
  type Trip,
  type TripTime,
  timed,
  withEnd,
  withoutStop
};
