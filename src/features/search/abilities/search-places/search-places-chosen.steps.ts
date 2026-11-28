import assert from 'node:assert/strict';
import { Then, When, type World } from '@cucumber/cucumber';
import { type ChoiceOrigin, chosenOpened } from './domain/chosen-place';

type ChosenWorld = World & {
  opened: string;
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
    district: ({ name, postalCode, addressLocality }) => {
      world.opened = `district ${name} ${postalCode} ${addressLocality}`;
    },
    place: ({ id, from: origin }) => {
      world.opened = `place ${id} ${origin}`;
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
