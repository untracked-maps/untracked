import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, from, map, of, ReplaySubject } from 'rxjs';
import { type LoadBikeLanesIn, showBikeLanes } from './domain/show-bike-lanes';

type BikeLanesWorld = World & {
  shown: BehaviorSubject<boolean>;
  palette: BehaviorSubject<string>;
  drawn: string | undefined;
  views: ReplaySubject<View>;
  asked: Area[];
};

type Area = Parameters<LoadBikeLanesIn>[0];

type View = { readonly zoom: number; readonly bounds: Area };

const areaIn = (row: Readonly<Record<string, string>>): Area => ({
  west: Number(row['west']),
  south: Number(row['south']),
  east: Number(row['east']),
  north: Number(row['north'])
});

Given('a visitor who never showed the bike lanes', function aVisitorWhoNeverShowed(this: BikeLanesWorld) {
  this.shown = new BehaviorSubject(false);
});

Given('a visitor who showed the bike lanes on an earlier visit', function aVisitorWhoShowed(this: BikeLanesWorld) {
  this.shown = new BehaviorSubject(true);
});

When('the map is shown in the {string} palette', function theMapIsShownIn(this: BikeLanesWorld, palette: string) {
  this.palette = new BehaviorSubject(palette);
  this.views = new ReplaySubject(1);
  this.asked = [];
  const { palette: drawnIn, lanes } = showBikeLanes({
    shownBikeLanes: () => this.shown.asObservable(),
    loadBikeLanesIn: (area) => {
      this.asked.push(area);
      return of([]);
    }
  })({ palette: this.palette.asObservable(), views: this.views });
  drawnIn.subscribe((drawn) => {
    this.drawn = drawn;
  });
  lanes.subscribe();
});

When('the visitor looks at this area', function theVisitorLooksAt(this: BikeLanesWorld, areas: DataTable) {
  from(areas.hashes())
    .pipe(map((row) => ({ zoom: Number(row['zoom']), bounds: areaIn(row) })))
    .subscribe((view) => this.views.next(view));
});

When('the map turns to the {string} palette', function theMapTurnsTo(this: BikeLanesWorld, palette: string) {
  this.palette.next(palette);
});

When('the visitor shows the bike lanes', function theVisitorShows(this: BikeLanesWorld) {
  this.shown.next(true);
});

When('the visitor hides the bike lanes', function theVisitorHides(this: BikeLanesWorld) {
  this.shown.next(false);
});

Then('no square has been asked for', function noSquareAskedFor(this: BikeLanesWorld) {
  assert.deepEqual(this.asked, []);
});

Then('these squares have been asked for', function theseSquaresAskedFor(this: BikeLanesWorld, squares: DataTable) {
  assert.deepEqual(this.asked, squares.hashes().map(areaIn));
});

Then('the map draws no bike lanes', function theMapDrawsNoLanes(this: BikeLanesWorld) {
  assert.equal(this.drawn, undefined);
});

Then(
  'the map draws the bike lanes in the {string} palette',
  function theMapDrawsTheLanes(this: BikeLanesWorld, palette: string) {
    assert.equal(this.drawn, palette);
  }
);
