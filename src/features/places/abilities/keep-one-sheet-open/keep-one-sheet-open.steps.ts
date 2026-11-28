import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, of } from 'rxjs';
import { anySheetOpen, sheetsAlone } from './domain/keep-one-sheet-open';

type Sheet = 'place' | 'district' | 'spot';

type SheetsWorld = World & {
  steps: Sheet[];
  open: boolean;
};

const sheetsOf = (world: SheetsWorld): ReturnType<typeof sheetsAlone> =>
  sheetsAlone({
    place: () => {
      world.steps.push('place');
    },
    district: () => {
      world.steps.push('district');
    },
    spot: () => {
      world.steps.push('spot');
    }
  });

const opened = (world: SheetsWorld, sheet: Sheet) => (): void => {
  world.steps.push(sheet);
};

When('the visitor opens the sheet of a place', function theVisitorOpensThePlaceSheet(this: SheetsWorld) {
  this.steps = [];
  sheetsOf(this).opening('place', opened(this, 'place'))(undefined);
});

When('the visitor opens the card of a spot', function theVisitorOpensTheSpotCard(this: SheetsWorld) {
  this.steps = [];
  sheetsOf(this).opening('spot', opened(this, 'spot'))(undefined);
});

When('the visitor opens the sheet of a district', function theVisitorOpensTheDistrictSheet(this: SheetsWorld) {
  this.steps = [];
  sheetsOf(this).opening('district', opened(this, 'district'))(undefined);
});

When('the visitor closes the sheets', function theVisitorClosesTheSheets(this: SheetsWorld) {
  this.steps = [];
  sheetsOf(this).closeAll();
});

Then(
  'the sheets are closed, then opened, in this order',
  function theSheetsAreClosedThenOpened(this: SheetsWorld, table: DataTable) {
    assert.deepEqual(this.steps, table.raw().flat());
  }
);

Given(
  'the sheet of a place is {string}, the card of a spot {string} and the sheet of a district {string}',
  async function theSheetsAre(this: SheetsWorld, place: string, spot: string, district: string) {
    this.open = await firstValueFrom(
      anySheetOpen({ place: of({ status: place }), spot: of({ kind: spot }), district: of({ status: district }) })
    );
  }
);

Then('the map knows that a sheet is open', function theMapKnowsThatOneSheetIsOpen(this: SheetsWorld) {
  assert.equal(this.open, true);
});

Then('the map knows that no sheet is open', function theMapKnowsThatNoSheetIsOpen(this: SheetsWorld) {
  assert.equal(this.open, false);
});
