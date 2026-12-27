import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import { type Observable, of } from 'rxjs';
import { ADDRESS_KINDS, type Found } from '../../domain/found';
import { type Coordinates, PLACE_KINDS } from '../../domain/place';
import { addressesChosenAt, type ChoiceOrigin, chosenOpened } from './domain/chosen-place';

type ChosenWorld = World & {
  opened: string;
  known: string;
  addressesShown: readonly Coordinates[];
};

const KINDS: ReadonlySet<string> = new Set([...PLACE_KINDS, ...ADDRESS_KINDS, 'shared-spot']);

const isKind = (kind: string): kind is Found['kind'] => KINDS.has(kind);

const kindOf = (kind: string): Found['kind'] => {
  assert.ok(isKind(kind));
  return kind;
};

const CHOSEN_RESULT = {
  id: 'chosen',
  name: 'Saint-Germain',
  address: { postalCode: '75007', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.3262, latitude: 48.8585 }
};

const pick = (world: ChosenWorld, kind: string, from: ChoiceOrigin): void => {
  chosenOpened({
    spot: ({ spot, address }) => {
      world.opened = `spot ${spot.latitude}, ${spot.longitude} ${address.postalCode} ${address.addressLocality}`;
    },
    shared: ({ spot, name }) => {
      world.opened = `shared ${name} ${spot.latitude}, ${spot.longitude}`;
    },
    district: ({ name, postalCode, addressLocality }) => {
      world.opened = `district ${name} ${postalCode} ${addressLocality}`;
    },
    place: ({ id, from: origin, known }) => {
      world.opened = `place ${id} ${origin}`;
      world.known = `${known.name} ${known.kind}`;
    }
  })({ ...CHOSEN_RESULT, kind }, from);
};

When(
  'the visitor picks the result of kind {string} from the search',
  function theVisitorPicksFromTheSearch(this: ChosenWorld, kind: string) {
    pick(this, kind, 'search');
  }
);

When(
  'the visitor picks the result of kind {string} from the kind list',
  function theVisitorPicksFromTheKindList(this: ChosenWorld, kind: string) {
    pick(this, kind, 'kind list');
  }
);

Then(
  'the card of the spot at {float}, {float} opens, at {string}',
  function theCardOfTheSpotOpens(this: ChosenWorld, latitude: number, longitude: number, place: string) {
    assert.equal(this.opened, `spot ${latitude}, ${longitude} ${place}`);
  }
);

Then(
  'the card of the shared position {string} opens at {float}, {float}',
  function theCardOfTheSharedPositionOpens(this: ChosenWorld, name: string, latitude: number, longitude: number) {
    assert.equal(this.opened, `shared ${name} ${latitude}, ${longitude}`);
  }
);

Then(
  'the sheet of the district {string} opens, in {string}',
  function theSheetOfTheDistrictOpens(this: ChosenWorld, name: string, place: string) {
    assert.equal(this.opened, `district ${name} ${place}`);
  }
);

Then(
  'the sheet of the place {string} opens, chosen from the {string}',
  function theSheetOfThePlaceOpens(this: ChosenWorld, id: string, from: string) {
    assert.equal(this.opened, `place ${id} ${from}`);
  }
);

When(
  /^the visitor chooses an? (?<kind>\w+) at (?<latitude>[\d.]+), (?<longitude>[\d.]+)$/u,
  function theVisitorChoosesAt(this: ChosenWorld, kind: string, latitude: string, longitude: string) {
    const chosen = of({ kind: kindOf(kind), coordinates: { longitude: Number(longitude), latitude: Number(latitude) } });
    const shown = (told: Observable<Coordinates>): readonly Coordinates[] => {
      const all: Coordinates[] = [];
      told.subscribe((at) => {
        all.push(at);
      });
      return all;
    };
    this.addressesShown = shown(addressesChosenAt(chosen));
  }
);

Then(
  'the map is told to show an address at {float}, {float}',
  function theMapIsToldToShowTheAddress(this: ChosenWorld, latitude: number, longitude: number) {
    assert.deepEqual(this.addressesShown, [{ longitude, latitude }]);
  }
);

Then('the map is told nothing by the search', function theMapIsToldNothing(this: ChosenWorld) {
  assert.deepEqual(this.addressesShown, []);
});

Then(
  'the sheet is told the place is {string}, of kind {string}',
  function theSheetIsToldThePlace(this: ChosenWorld, name: string, kind: string) {
    assert.equal(this.known, `${name} ${kind}`);
  }
);
