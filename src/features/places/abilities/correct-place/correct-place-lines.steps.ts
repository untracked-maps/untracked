import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import type { Place } from './domain/correct-place';
import { correctedPlace } from './domain/corrected-place';
import { type Checked, checkedAddress, checkedChoice, checkedWebsite, TERRACES } from './domain/typed-lines';
import { checkedPhone } from './domain/typed-phone';

type Read = { readonly kept: string; readonly read: string };

type LinesWorld = World & {
  checked?: string;
  reads?: readonly Read[];
  correctedName?: string;
};

const NOW = new Date('2026-12-18T12:00:00Z');

const HOUR_IN_MILLISECONDS = 3_600_000;

const PLACE: Place = { id: 'cafe-des-lilas', name: 'Café des Lilas' };

const readOf = <Value>(checked: Checked<Value>, line: (value: Value) => string): string =>
  checked.status === 'checked' ? line(checked.value) : `refused as ${checked.why}`;

type Row = Readonly<Partial<Record<string, string>>>;

const readsOf = (table: DataTable, read: (row: Row) => string, kept = 'kept'): readonly Read[] =>
  table.hashes().map((row: Row) => ({ kept: row[kept] ?? '', read: read(row) }));

When('the visitor types these websites', function theVisitorTypesTheseWebsites(this: LinesWorld, table: DataTable) {
  this.reads = readsOf(table, ({ typed }) => readOf(checkedWebsite(typed ?? ''), (website) => website));
});

When('the visitor types these phone numbers', function theVisitorTypesThesePhones(this: LinesWorld, table: DataTable) {
  this.reads = readsOf(table, ({ typed }) => readOf(checkedPhone(typed ?? ''), (phone) => phone));
});

When('the visitor types these addresses', function theVisitorTypesTheseAddresses(this: LinesWorld, table: DataTable) {
  this.reads = readsOf(table, ({ number, street }) =>
    readOf(checkedAddress(number ?? '', street ?? ''), (address) =>
      [address.houseNumber, address.street].filter((part) => part !== undefined).join(' ')
    )
  );
});

Then('each line reads as kept', function eachLineReadsAsKept(this: LinesWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ kept }) => kept)
  );
});

When('the visitor chooses no answer for the terrace', function theVisitorChoosesNoAnswer(this: LinesWorld) {
  this.checked = readOf(checkedChoice(TERRACES, undefined), (choice) => choice);
});

Then(
  /^the (?:website|phone|address|terrace) line reads "(?<kept>[^"]*)"$/u,
  function theLineReads(this: LinesWorld, kept: string) {
    assert.equal(this.checked, kept);
  }
);

Given('the visitor corrected the name to {string}', function theVisitorCorrectedTheNameTo(this: LinesWorld, name: string) {
  this.correctedName = name;
});

When(
  'the visitor opens the place these hours later',
  function theVisitorOpensThePlaceLater(this: LinesWorld, table: DataTable) {
    this.reads = readsOf(
      table,
      ({ hours }) =>
        correctedPlace(
          PLACE,
          {
            dateModified: new Date(NOW.getTime() - Number(hours) * HOUR_IN_MILLISECONDS).toISOString(),
            changes: { name: this.correctedName ?? '' }
          },
          NOW
        ).name,
      'name'
    );
  }
);
