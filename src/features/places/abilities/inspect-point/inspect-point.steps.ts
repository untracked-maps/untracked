import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { NEVER, type Observable, of, Subject, throwError } from 'rxjs';
import type { Area } from '../../domain/coverage';
import { type Coordinates, type InspectedSpot, inspectPoint, type LocatedSpot, type SharedSpot } from './domain/inspect-point';
import { nearestAddress } from './implementation/prerendered/nearest-address';
import type { KnownAddress } from './implementation/prerendered/prerendered-addresses';

type InspectPointWorld = World & {
  addresses: Observable<readonly KnownAddress[]>;
  inspected: Subject<Coordinates>;
  located: Subject<LocatedSpot>;
  shared: Subject<SharedSpot>;
  areas?: readonly Area[];
  dismissed: Subject<void>;
  spot: InspectedSpot;
};

const inspectionStarted = (world: InspectPointWorld): void => {
  if (world.inspected !== undefined) {
    return;
  }
  world.inspected = new Subject<Coordinates>();
  world.located = new Subject<LocatedSpot>();
  world.shared = new Subject<SharedSpot>();
  world.dismissed = new Subject<void>();
  inspectPoint({ reverseGeocode: nearestAddress(() => world.addresses), areas: world.areas ?? [] })({
    inspected: world.inspected,
    located: world.located,
    shared: world.shared,
    dismissed: world.dismissed
  }).subscribe((spot) => {
    world.spot = spot;
  });
};

Given('these addresses on the map', function theseAddressesOnTheMap(this: InspectPointWorld, table: DataTable) {
  this.addresses = of(
    table.hashes().map(
      ({ number = '', street = '', postcode = '', city = '', longitude, latitude }): KnownAddress => ({
        address: {
          ...(number === '' ? {} : { houseNumber: number }),
          street,
          postalCode: postcode,
          addressLocality: city,
          addressCountry: 'FR'
        },
        coordinates: { longitude: Number(longitude), latitude: Number(latitude) }
      })
    )
  );
});

Given('the addresses on the map are on their way', function theAddressesAreOnTheirWay(this: InspectPointWorld) {
  this.addresses = NEVER;
});

Given('the addresses on the map cannot be loaded', function theAddressesCannotBeLoaded(this: InspectPointWorld) {
  this.addresses = throwError(() => new Error('The addresses file answered 500.'));
});

When(
  'the visitor inspects the spot at longitude {float} and latitude {float}',
  function theVisitorInspects(this: InspectPointWorld, longitude: number, latitude: number) {
    inspectionStarted(this);
    this.inspected.next({ longitude, latitude });
  }
);

const HOUSE_NUMBER = /^(?<number>\d+) (?<street>.+)$/u;

const chosenAddressOf = (chosen: string, postcode: string): LocatedSpot['address'] => {
  const { number, street } = HOUSE_NUMBER.exec(chosen)?.groups ?? {};
  return {
    ...(number === undefined ? {} : { houseNumber: number }),
    street: street ?? chosen,
    postalCode: postcode,
    addressLocality: 'Paris',
    addressCountry: 'FR'
  };
};

When(
  'the visitor chooses {string} in {string} in the search',
  function theVisitorChooses(this: InspectPointWorld, chosen: string, postcode: string) {
    inspectionStarted(this);
    this.located.next({ spot: { longitude: 2.3274, latitude: 48.8478 }, address: chosenAddressOf(chosen, postcode) });
  }
);

When('the visitor dismisses the spot', function theVisitorDismisses(this: InspectPointWorld) {
  this.dismissed.next();
});

Then(
  'the visitor reads the address {string} in {string}',
  function theVisitorReadsTheAddress(this: InspectPointWorld, street: string, postcode: string) {
    assert.deepEqual(this.spot.kind === 'address' && [this.spot.address.street, this.spot.address.postalCode], [
      street,
      postcode
    ]);
  }
);

Then(
  'the visitor is told that there is no address at longitude {float} and latitude {float}',
  function theVisitorIsToldThereIsNoAddress(this: InspectPointWorld, longitude: number, latitude: number) {
    assert.deepEqual(this.spot, { kind: 'no-address', spot: { longitude, latitude } });
  }
);

Then('the visitor is told that the address is being looked for', function theAddressIsBeingLookedFor(this: InspectPointWorld) {
  assert.equal(this.spot.kind, 'looking');
});

Then('the visitor is told that the address is unavailable', function theAddressIsUnavailable(this: InspectPointWorld) {
  assert.equal(this.spot.kind, 'unavailable');
});

Then('no spot is inspected', function noSpotIsInspected(this: InspectPointWorld) {
  assert.equal(this.spot.kind, 'none');
});

When(
  'the visitor opens the shared position {string} at longitude {float} and latitude {float}',
  function theVisitorOpensNamedSharedPosition(this: InspectPointWorld, name: string, longitude: number, latitude: number) {
    inspectionStarted(this);
    this.shared.next({ spot: { longitude, latitude }, name });
  }
);

When(
  'the visitor opens a shared position at longitude {float} and latitude {float}',
  function theVisitorOpensSharedPosition(this: InspectPointWorld, longitude: number, latitude: number) {
    inspectionStarted(this);
    this.shared.next({ spot: { longitude, latitude } });
  }
);

Then(
  'the spot is the shared position {string}, in the cities covered',
  function theSpotIsSharedInside(this: InspectPointWorld, name: string) {
    assert.deepEqual(this.spot.kind === 'none' ? undefined : this.spot.shared, { name, outside: false });
  }
);

Then(
  'the spot is the shared position {string}, out of the cities covered',
  function theSpotIsSharedOutside(this: InspectPointWorld, name: string) {
    assert.deepEqual(this.spot.kind === 'none' ? undefined : this.spot.shared, { name, outside: true });
  }
);

Then('the spot is a shared position with no name', function theSpotIsSharedWithNoName(this: InspectPointWorld) {
  assert.deepEqual(this.spot.kind === 'none' ? undefined : this.spot.shared, { outside: false });
});

Then('the spot is not a shared position', function theSpotIsNotShared(this: InspectPointWorld) {
  assert.equal(this.spot.kind === 'none' ? 'none' : this.spot.shared, undefined);
});
