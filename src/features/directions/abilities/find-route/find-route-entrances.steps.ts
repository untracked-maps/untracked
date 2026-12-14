import { type DataTable, Given } from '@cucumber/cucumber';
import type { Coordinates, Endpoint } from './domain/trip';

type EntrancesWorld = { entrances?: ReadonlyMap<string, readonly Coordinates[]> };

const pointNamed = (world: EntrancesWorld, name: string, at: Coordinates): Endpoint => {
  const entrances = world.entrances?.get(name);
  return entrances === undefined ? { kind: 'point', name, at } : { kind: 'point', name, at, entrances };
};

Given(
  'the place {string} has these entrances:',
  function thePlaceHasEntrances(this: EntrancesWorld, name: string, table: DataTable) {
    const entrances = table
      .hashes()
      .map(({ longitude, latitude }) => ({ longitude: Number(longitude), latitude: Number(latitude) }));
    this.entrances = new Map([...(this.entrances ?? []), [name, entrances]]);
  }
);

export { type EntrancesWorld, pointNamed };
