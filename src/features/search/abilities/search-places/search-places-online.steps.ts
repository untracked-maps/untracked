import assert from 'node:assert/strict';
import { type DataTable, Given, Then, type World } from '@cucumber/cucumber';
import { delay, type Observable, of, throwError } from 'rxjs';
import type { Found } from '../../domain/found';
import { PLACE_KINDS, type PlaceKind } from '../../domain/place';
import type { SearchOnline } from './domain/online-answers';
import type { SearchState } from './domain/search-state';

type OnlineWorld = World & {
  searchOnline?: SearchOnline;
  covered?: boolean;
  onlinePlaces?: readonly Found[];
  onlineDelay?: number;
  refused?: string;
  state: SearchState;
  told: readonly SearchState[];
};

const MILLISECONDS_PER_SECOND = 1000;

const EVERY_SEARCH = '';

const PLACE_KIND_NAMES: ReadonlySet<string> = new Set(PLACE_KINDS);

const isPlaceKind = (kind: string): kind is PlaceKind => PLACE_KIND_NAMES.has(kind);

const onlinePlaceFrom = (row: Readonly<Partial<Record<string, string>>>, index: number): Found => {
  const kind = row['kind'] ?? '';
  assert.ok(isPlaceKind(kind));
  return {
    id: `online-${index}`,
    name: row['name'] ?? '',
    kind,
    address: { postalCode: '75002', addressLocality: 'Paris', addressCountry: 'FR' },
    coordinates: { longitude: Number(row['longitude'] ?? '2.35'), latitude: Number(row['latitude'] ?? '48.86') },
    fame: 0
  };
};

const answerOf = (world: OnlineWorld, query: string): Observable<readonly Found[]> => {
  const { onlinePlaces = [], onlineDelay = 0, refused } = world;
  return refused === EVERY_SEARCH || refused === query
    ? throwError(() => new Error('The online search answered 503.'))
    : of(onlinePlaces).pipe(delay(onlineDelay));
};

const online = (world: OnlineWorld, change: Partial<OnlineWorld>): void => {
  Object.assign(world, change);
  world.searchOnline = (query: string): Observable<readonly Found[]> => answerOf(world, query);
};

const namesOf = (state: SearchState | undefined): string =>
  state?.kind === 'found' ? state.places.map(({ name }) => name).join(', ') : '';

Given('the online search knows these places', function theOnlineSearchKnows(this: OnlineWorld, table: DataTable) {
  online(this, { onlinePlaces: table.hashes().map(onlinePlaceFrom) });
});

Given(
  'the online search knows {int} places named {string}',
  function theOnlineSearchKnowsNamed(this: OnlineWorld, count: number, name: string) {
    online(this, {
      onlinePlaces: Array.from({ length: count }, (_, index) => onlinePlaceFrom({ name, kind: 'pharmacy' }, index))
    });
  }
);

Given('the online search answers in {int} seconds', function theOnlineSearchAnswersIn(this: OnlineWorld, seconds: number) {
  online(this, { onlineDelay: seconds * MILLISECONDS_PER_SECOND });
});

Given('the online search refuses every search', function theOnlineSearchRefusesAll(this: OnlineWorld) {
  online(this, { refused: EVERY_SEARCH });
});

Given('the online search refuses {string}', function theOnlineSearchRefuses(this: OnlineWorld, query: string) {
  online(this, { refused: query });
});

Given('the app has no data around the centre of the map', function theAppHasNoDataThere(this: OnlineWorld) {
  this.covered = false;
});

Then('the places found are {string}', function thePlacesFoundAre(this: OnlineWorld, names: string) {
  assert.equal(namesOf(this.state), names);
});

Then(
  'until the online answer, the places found are {string}',
  function untilTheOnlineAnswerThePlacesFoundAre(this: OnlineWorld, names: string) {
    assert.equal(namesOf(this.told.at(-2)), names);
  }
);

Then(
  'until the online answer, the visitor is told that the search is on its way',
  function untilTheOnlineAnswerTheSearchIsOnItsWay(this: OnlineWorld) {
    assert.equal(this.told.at(-2)?.kind, 'searching');
  }
);

Then('the visitor is told that the online search is unavailable', function theOnlineSearchIsUnavailable(this: OnlineWorld) {
  assert.equal(this.state.kind !== 'idle' && 'online' in this.state && this.state.online, 'failed');
});

Then(
  'the visitor is told that no place is named {string}, and that the online search is unavailable',
  function noPlaceAndTheOnlineSearchIsUnavailable(this: OnlineWorld, query: string) {
    assert.deepEqual(this.state, { kind: 'not-found', query, online: 'failed' });
  }
);
