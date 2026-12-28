import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { firstValueFrom, of, throwError } from 'rxjs';
import type { ListIcon, PlaceList, SavedPlace, SharedList } from '../../domain/place-lists';
import { type ListLink, type ReadLink, type Received, receiveLink, shareList } from './domain/share-list';

type ShareWorld = World & {
  known: readonly SavedPlace[];
  list: SharedList | undefined;
  sent: ListLink | undefined;
  received: Received | undefined;
  kept: readonly PlaceList[] | undefined;
};

const ORIGIN = { longitude: 2.3376, latitude: 48.8606 };

const ONLINE = 'Musée Rodin';

const placeNamed = (name: string): SavedPlace =>
  name === ONLINE
    ? { id: 'N42', name, coordinates: { longitude: 2.3158, latitude: 48.8553 }, kind: 'museum' }
    : { id: name.toLowerCase(), name, coordinates: ORIGIN };

const placesIn = (names: string): readonly SavedPlace[] => names.split(', ').map(placeNamed);

const opened = async (world: ShareWorld, link: ReadLink): Promise<void> => {
  world.received = await firstValueFrom(
    receiveLink({ knownPlaces: () => of(world.known), readLink: link, readTransfer: () => of(undefined) })()
  );
};

const linkOf = (world: ShareWorld): ListLink => {
  assert.ok(world.sent, 'No link was shared');
  return world.sent;
};

const receivedList = (world: ShareWorld): SharedList => {
  assert.equal(world.received?.kind, 'received');
  assert.ok(world.received?.kind === 'received');
  return world.received.list;
};

Given('the app knows {string}', function theAppKnows(this: ShareWorld, names: string) {
  this.known = placesIn(names);
});

Given('their list {string} holds {string}', function theListHolds(this: ShareWorld, name: string, names: string) {
  this.list = { name, icon: 'star', colour: '#E0862F', places: placesIn(names) };
  this.kept = [...(this.kept ?? []), { ...this.list, id: `list-${this.kept?.length ?? 0}` }];
});

Given(
  'their list {string} holds {string}, each noted {string}',
  function theListHoldsNoted(this: ShareWorld, name: string, names: string, note: string) {
    this.list = {
      name,
      icon: 'star',
      colour: '#E0862F',
      places: placesIn(names).map((place) => Object.assign(place, { note }))
    };
    this.kept = [{ ...this.list, id: 'list-0' }];
  }
);

Given('their list {string} holds no place', function theListHoldsNoPlace(this: ShareWorld, name: string) {
  this.list = { name, icon: 'star', colour: '#E0862F', places: [] };
});

Given(
  /^their list "(?<name>[^"]+)" looks like "(?<icon>[a-z]+)" in "(?<colour>[^"]+)"$/u,
  function theListLooks(this: ShareWorld, name: string, icon: ListIcon, colour: string) {
    this.list = { name, icon, colour, places: placesIn('Louvre') };
  }
);

When('the visitor shares the list {string}', async function theVisitorShares(this: ShareWorld, name: string) {
  assert.equal(this.list?.name, name);
  await firstValueFrom(
    shareList({
      knownPlaces: () => of(this.known),
      writeLink: (link) => {
        this.sent = link;
        return of('https://example.org/#list=…');
      }
    })(of(this.list))
  );
});

When('someone opens its link', async function someoneOpens(this: ShareWorld) {
  await opened(this, () => of(linkOf(this)));
});

When('someone opens a link without a list', async function someoneOpensNoList(this: ShareWorld) {
  await opened(this, () => of(undefined));
});

When('someone opens a link of a list cut on the way', async function someoneOpensCut(this: ShareWorld) {
  await opened(this, () => throwError(() => new Error('The link ends too soon.')));
});

When(
  'someone opens a link of the list {string} that sends {string} by its identifier',
  async function someoneOpensUnknown(this: ShareWorld, name: string, place: string) {
    await opened(this, () => of({ name, icon: 'star', colour: '#E0862F', places: [{ id: placeNamed(place).id }] }));
  }
);

Then('they receive the list {string} with {string}', function theyReceive(this: ShareWorld, name: string, names: string) {
  const list = receivedList(this);
  assert.deepEqual([list.name, list.places], [name, placesIn(names)]);
});

Then(
  'someone who opens its link receives the list {string} with {string}',
  async function someoneReceives(this: ShareWorld, name: string, names: string) {
    await opened(this, () => of(linkOf(this)));
    assert.deepEqual([receivedList(this).name, receivedList(this).places], [name, placesIn(names)]);
  }
);

Then('they receive the list {string} with no place', function theyReceiveEmpty(this: ShareWorld, name: string) {
  assert.deepEqual([receivedList(this).name, receivedList(this).places], [name, []]);
});

Then(
  /^they receive the list "(?<name>[^"]+)" as "(?<icon>[a-z]+)" in "(?<colour>[^"]+)"$/u,
  function theyReceiveTheLook(this: ShareWorld, name: string, icon: string, colour: string) {
    const list = receivedList(this);
    assert.deepEqual([list.name, list.icon, list.colour], [name, icon, colour]);
  }
);

Then('they receive nothing', function theyReceiveNothing(this: ShareWorld) {
  assert.equal(this.received?.kind, 'none');
});

Then('they are told the link is incomplete', function theyAreToldIncomplete(this: ShareWorld) {
  assert.deepEqual(this.received, { kind: 'incomplete', link: 'list' });
});

Then('its link sends {string} by its identifier alone', function itsLinkSendsId(this: ShareWorld, name: string) {
  assert.ok(linkOf(this).places.some((place) => JSON.stringify(place) === JSON.stringify({ id: placeNamed(name).id })));
});

Then('its link sends {string} whole', function itsLinkSendsWhole(this: ShareWorld, name: string) {
  assert.ok(linkOf(this).places.some((place) => JSON.stringify(place) === JSON.stringify(placeNamed(name))));
});
