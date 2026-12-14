import assert from 'node:assert/strict';
import { type DataTable, Given, Then } from '@cucumber/cucumber';
import type { LineKind, Ride } from './domain/itinerary';
import { type FindRouteWorld, routed } from './find-route.steps';
import type { LineStation, ServiceWorld } from './find-route-service.steps';

type Access = NonNullable<Ride['entrance']>;

const accessOf = (given: string): Access | undefined => {
  const [code = '', name] = given.split(' · ');
  return given === '' ? undefined : { code, ...(name === undefined ? {} : { name }) };
};

const stationOf = ({ line = '', entrance = '', exit = '', car = '', cars = '' }: Record<string, string>): LineStation => {
  const [enter, leave] = [accessOf(entrance), accessOf(exit)];
  return {
    line,
    ...(enter === undefined ? {} : { entrance: enter }),
    ...(leave === undefined ? {} : { exit: leave }),
    ...(car === '' ? {} : { board: { car: Number(car), cars: Number(cars) } })
  };
};

Given('the service gives these stations:', function theServiceGivesStations(this: ServiceWorld, table: DataTable) {
  this.stations = table.hashes().map(stationOf);
});

const PREFIXES: Readonly<Record<LineKind, string>> = { subway: 'M', rail: 'RER', tram: 'T', bus: 'Bus' };

const accessText = (access: Access | undefined): string =>
  access === undefined ? '' : [access.code, access.name].filter((part) => part !== undefined).join(' · ');

const toldOf = ({ line, entrance, exit, board, stays }: Ride): Record<string, string> => ({
  line: [PREFIXES[line.kind], line.name].join(' '),
  entrance: accessText(entrance),
  exit: accessText(exit),
  car: board === undefined ? '' : [board.car, 'of', board.cars].join(' '),
  stays: stays === true ? 'yes' : 'no'
});

Then('the rides tell their stations:', function theRidesTellTheirStations(this: FindRouteWorld, table: DataTable) {
  assert.deepEqual(
    (routed(this).routes.transit?.legs ?? []).flatMap(({ ride }) => (ride === undefined ? [] : [toldOf(ride)])),
    table.hashes()
  );
});
