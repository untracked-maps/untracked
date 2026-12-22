import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { map, merge, NEVER, type Observable, type ObservedValueOf, of, Subject, takeUntil, throwError, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { type BikeStation, type Bounds, type LoadBikeNetwork, showBikeStations, takeableAt } from './domain/show-bike-stations';

type BikeNetwork = ObservedValueOf<ReturnType<LoadBikeNetwork>>;

type Row = Readonly<Record<string, string>>;

type StationsWorld = World & {
  service?: readonly Row[];
  asked: number[];
  outages: number[];
  drawn: (readonly [number, boolean])[];
  told: string[];
};

const SECOND = 1000;

const stationNamed = (id: string): BikeStation => ({
  id,
  name: id,
  at: { longitude: 2.36, latitude: 48.855 },
  renting: true,
  vehicles: 5
});

const networkWith = (...ids: readonly string[]): BikeNetwork => ({
  name: 'Vélib’',
  url: 'https://www.velib-metropole.fr/',
  stations: ids.map(stationNamed)
});

const LYON: Bounds = { west: 4.8, south: 45.7, east: 4.9, north: 45.8 };

const PARIS: Bounds = { west: 2.2, south: 48.8, east: 2.5, north: 48.95 };

const secondsOf = (row: Row): number => Number(row['second']);

const over = <Value>(rows: readonly Row[], read: (row: Row) => Value): Observable<Value> =>
  merge(...rows.map((row) => timer(secondsOf(row) * SECOND).pipe(map(() => read(row)))));

const answersAt = (second: number, service: readonly Row[]): boolean =>
  service.findLast((row) => secondsOf(row) <= second)?.['answers'] !== 'no';

Given('the service answers from these seconds', function theServiceAnswers(this: StationsWorld, service: DataTable) {
  this.service = service.hashes();
});

const looksAsIn = (world: StationsWorld, rows: readonly Row[], now: () => number): void => {
  const { stations, outages } = showBikeStations({
    shownBikeStations: () => over(rows, (row) => row['map'] === 'cycling'),
    loadBikeNetwork: () => {
      world.asked.push(now());
      return answersAt(now(), world.service ?? []) ? of(networkWith('rivoli')) : throwError(() => new Error('down'));
    },
    area: PARIS
  })({
    views: over(rows, (row) => ({ zoom: Number(row['zoom']), bounds: row['area'] === 'Lyon' ? LYON : PARIS })),
    appShown: over(rows, (row) => row['app'] === 'shown'),
    touched: NEVER
  });
  const left = timer(Math.max(...rows.map(secondsOf)) * SECOND + 1);
  stations.pipe(takeUntil(left)).subscribe(({ length }) => {
    world.drawn.push([now(), length > 0]);
  });
  outages.pipe(takeUntil(left)).subscribe(() => {
    world.outages.push(now());
  });
};

When('the visitor uses the map as follows', function theVisitorUses(this: StationsWorld, uses: DataTable) {
  [this.asked, this.outages, this.drawn] = [[], [], []];
  const scheduler = new TestScheduler(assert.deepEqual);
  scheduler.run(() => looksAsIn(this, uses.hashes(), () => scheduler.now() / SECOND));
});

const listed = (seconds: string): readonly number[] => seconds.split(', ').map(Number);

Then('the bikes are counted at the seconds {string}', function countedAt(this: StationsWorld, seconds: string) {
  assert.deepEqual(this.asked, listed(seconds));
});

Then('the bikes are never counted', function neverCounted(this: StationsWorld) {
  assert.deepEqual(this.asked, []);
});

Then('the visitor is told of no outage', function toldOfNone(this: StationsWorld) {
  assert.deepEqual(this.outages, []);
});

Then('the visitor is told of the outage at the seconds {string}', function toldAt(this: StationsWorld, seconds: string) {
  assert.deepEqual(this.outages, listed(seconds));
});

Then(
  'the bikes are known, then unknown, in turn at the seconds {string}',
  function appearAt(this: StationsWorld, seconds: string) {
    const changes = this.drawn.filter(([, drawn], index) => drawn !== (this.drawn[index - 1]?.[1] ?? false));
    assert.deepEqual(
      changes.map(([second]) => second),
      listed(seconds)
    );
  }
);

Then('these bikes can be taken', function eachShows(this: StationsWorld, stations: DataTable) {
  const rows = stations.hashes();
  assert.deepEqual(
    rows.map((row) =>
      takeableAt({ ...stationNamed('rivoli'), renting: row['renting'] === 'yes', vehicles: Number(row['bikes']) })
    ),
    rows.map((row) => Number(row['can be taken']))
  );
});

When(
  'the visitor touches the station {string} of a network with {string} and {string}',
  function touchesTheStation(this: StationsWorld, touched: string, one: string, other: string) {
    this.told = [];
    new TestScheduler(assert.deepEqual).run(({ flush }) => {
      const touches = new Subject<string>();
      const shown = showBikeStations({
        shownBikeStations: () => of(true),
        loadBikeNetwork: () => of(networkWith(one, other)),
        area: PARIS
      })({ views: of({ zoom: 15, bounds: PARIS }), appShown: of(true), touched: touches });
      const telling = shown.touched.subscribe(({ station }) => {
        this.told.push(station.id);
      });
      timer(SECOND).subscribe(() => {
        touches.next(touched);
        telling.unsubscribe();
      });
      flush();
    });
  }
);

Then('the visitor is told about the station {string}', function toldAbout(this: StationsWorld, station: string) {
  assert.deepEqual(this.told, [station]);
});

Then('the visitor is told about no station', function toldAboutNone(this: StationsWorld) {
  assert.deepEqual(this.told, []);
});
