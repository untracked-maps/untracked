import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, type Observable, of, throwError } from 'rxjs';
import type { PlaceList, SavedPlace } from '../../domain/place-lists';
import type { Shortcuts } from '../../domain/shortcuts';
import type { SentCategory, Transfer } from '../../domain/transfer';
import { type Received, receiveLink } from './domain/share-list';
import { type TransferLink, transferPlaces } from './domain/transfer-places';

type TransferWorld = World & {
  known: readonly SavedPlace[];
  kept: readonly PlaceList[] | undefined;
  shortcuts: Shortcuts | undefined;
  categories: readonly SentCategory[] | undefined;
  transferSent: TransferLink | undefined;
  transferLink: string | undefined;
  received: Received | undefined;
};

const PLACES: ReadonlyMap<string, SavedPlace> = new Map([
  ['Musée Rodin', { id: 'N42', name: 'Musée Rodin', coordinates: { longitude: 2.3158, latitude: 48.8553 }, kind: 'museum' }]
]);

const placeNamed = (name: string): SavedPlace =>
  PLACES.get(name) ?? { id: name.toLowerCase(), name, coordinates: { longitude: 2.3376, latitude: 48.8606 } };

const favouritesHolding = (places: readonly SavedPlace[]): PlaceList => ({
  id: 'favourites',
  icon: 'heart',
  colour: '#D63A7A',
  places
});

const openedOn = async (world: TransferWorld, readTransfer: () => Observable<TransferLink | undefined>): Promise<void> => {
  world.received = await firstValueFrom(
    receiveLink({ knownPlaces: () => of(world.known), readLink: () => of(undefined), readTransfer })()
  );
};

const transferOf = (world: TransferWorld): Transfer => {
  assert.equal(world.received?.kind, 'transferred');
  assert.ok(world.received?.kind === 'transferred');
  return world.received.transfer;
};

const namesIn = (places: readonly SavedPlace[]): string => places.map(({ name }) => name).join(', ');

Given('their Favoris hold {string}', function theirFavourites(this: TransferWorld, names: string) {
  this.kept = [favouritesHolding(names.split(', ').map(placeNamed))];
});

Given('their Favoris hold no place', function theirFavouritesEmpty(this: TransferWorld) {
  this.kept = [favouritesHolding([])];
});

Given('their home is {string}', function theirHome(this: TransferWorld, name: string) {
  this.shortcuts = { ...(this.shortcuts ?? { own: [] }), home: placeNamed(name) };
});

Given('their shortcut {string} leads to {string}', function theirShortcut(this: TransferWorld, name: string, place: string) {
  const shortcuts = this.shortcuts ?? { own: [] };
  this.shortcuts = {
    ...shortcuts,
    own: [...shortcuts.own, { id: 'shortcut-1', name, icon: 'sport', place: placeNamed(place) }]
  };
});

Given('they added the categories {string}', function theyAdded(this: TransferWorld, categories: string) {
  this.categories = categories.split(', ').map((category) => ({ category }));
});

When('the visitor transfers their places', async function theVisitorTransfers(this: TransferWorld) {
  this.transferLink = await firstValueFrom(
    transferPlaces({
      knownPlaces: () => of(this.known),
      writeTransfer: (link) => {
        this.transferSent = link;
        return of('https://example.org/#transfer=…');
      },
      favouritesName: 'Favoris'
    })(of({ lists: this.kept ?? [], shortcuts: this.shortcuts ?? { own: [] }, categories: this.categories ?? [] }))
  );
});

When('they open its link on another device', async function theyOpenIt(this: TransferWorld) {
  await openedOn(this, () => of(this.transferSent));
});

When('someone opens a link of a transfer cut on the way', async function someoneOpensCutTransfer(this: TransferWorld) {
  await openedOn(this, () => throwError(() => new Error('The link ends too soon.')));
});

Then('they receive the lists {string}', function theyReceiveLists(this: TransferWorld, names: string) {
  assert.equal(
    transferOf(this)
      .lists.map(({ name }) => name)
      .join(', '),
    names
  );
});

Then(
  'the list {string} they receive holds {string}',
  function theListTheyReceive(this: TransferWorld, name: string, names: string) {
    assert.equal(namesIn(transferOf(this).lists.find((list) => list.name === name)?.places ?? []), names);
  }
);

Then('they receive Favoris with {string}', function theyReceiveFavourites(this: TransferWorld, names: string) {
  const [favourites] = transferOf(this).lists;
  assert.deepEqual([favourites?.favourites, namesIn(favourites?.places ?? [])], [true, names]);
});

Then(
  'they receive the home {string} and the shortcut {string} to {string}',
  function theyReceiveShortcuts(this: TransferWorld, home: string, name: string, place: string) {
    const { shortcuts } = transferOf(this);
    assert.deepEqual(shortcuts, { home: placeNamed(home), own: [{ name, icon: 'sport', place: placeNamed(place) }] });
  }
);

Then('they receive the categories {string}', function theyReceiveCategories(this: TransferWorld, categories: string) {
  assert.equal(
    transferOf(this)
      .categories?.map(({ category }) => category)
      .join(', '),
    categories
  );
});

Then('there is no link to transfer', function thereIsNoLink(this: TransferWorld) {
  assert.deepEqual([this.transferLink, this.transferSent], [undefined, undefined]);
});

Then('they are told the transfer link is incomplete', function theyAreToldTransferIncomplete(this: TransferWorld) {
  assert.deepEqual(this.received, { kind: 'incomplete', link: 'transfer' });
});

Then('every place they receive bears the note {string}', function everyPlaceNoted(this: TransferWorld, note: string) {
  const places = transferOf(this).lists.flatMap((list) => list.places);
  assert.deepEqual(
    places.map((place) => place.note),
    places.map(() => note)
  );
});
