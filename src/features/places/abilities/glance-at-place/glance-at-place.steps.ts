import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { from, lastValueFrom, of } from 'rxjs';
import { type Glance, type GlanceColumn, type GlancePlace, glanceAtPlace } from './domain/glance-at-place';

type GlanceWorld = World & {
  place: GlancePlace;
  hoursShown?: boolean;
  rated?: { readonly average: number; readonly count: number };
  position?: GlancePlace['coordinates'];
  moment: string;
  glance: Glance;
};

const PLACE_AT = { longitude: 2.35, latitude: 48.85 };

const METRES_PER_DEGREE_OF_LATITUDE = 111_195;

const columnOf = (column: GlanceColumn): string => {
  switch (column.kind) {
    case 'wheelchair':
      return `wheelchair ${column.access}`;
    case 'entrance':
      return `entrance ${column.fee}`;
    case 'rating':
      return `rating ${column.average} out of ${column.count}`;
    default:
      return column.kind;
  }
};

const positionAt = (metres: number): GlancePlace['coordinates'] => ({
  longitude: PLACE_AT.longitude,
  latitude: PLACE_AT.latitude + metres / METRES_PER_DEGREE_OF_LATITUDE
});

const glanceFrom = (world: GlanceWorld, positions: readonly (GlancePlace['coordinates'] | undefined)[]): Promise<Glance> =>
  lastValueFrom(
    glanceAtPlace({
      opened: of(world.place),
      position: from(positions),
      hoursShown: of(world.hoursShown ?? false),
      time: of(Date.parse(world.moment)),
      rated: of(world.rated)
    })
  );

Given('a glanced place tagged', function aGlancedPlaceTagged(this: GlanceWorld, table: DataTable) {
  this.place = { id: 'place', coordinates: PLACE_AT, tags: Object.fromEntries(table.raw()) };
});

Given('its opening hours are shown', function itsOpeningHoursAreShown(this: GlanceWorld) {
  this.hoursShown = true;
});

Given(
  'its reviews average {float} out of {int}',
  function itsReviewsAverage(this: GlanceWorld, average: number, count: number) {
    this.rated = { average, count };
  }
);

Given('the visitor stands {int} metres from it', function theVisitorStands(this: GlanceWorld, metres: number) {
  this.position = positionAt(metres);
});

When('the visitor glances at it on {string}', async function theVisitorGlances(this: GlanceWorld, moment: string) {
  this.moment = moment;
  this.glance = await glanceFrom(this, [this.position]);
});

When(
  'the visitor is then located {int} metres from it',
  async function theVisitorIsThenLocated(this: GlanceWorld, metres: number) {
    this.glance = await glanceFrom(this, [this.position, positionAt(metres)]);
  }
);

Then('the strip shows', function theStripShows(this: GlanceWorld, table: DataTable) {
  assert.deepEqual(this.glance.columns.map(columnOf), table.raw().flat());
});

Then('the strip shows nothing', function theStripShowsNothing(this: GlanceWorld) {
  assert.deepEqual(this.glance.columns, []);
});

Then(
  'its information was verified in month {string} of {string}',
  function itsInformationWasVerified(this: GlanceWorld, month: string, year: string) {
    assert.deepEqual(this.glance.freshness, { state: 'verified', checked: { year: Number(year), month: Number(month) } });
  }
);

Then(
  'its information has not been verified since month {string} of {string}',
  function itsInformationHasNotBeenVerified(this: GlanceWorld, month: string, year: string) {
    assert.deepEqual(this.glance.freshness, { state: 'not verified', checked: { year: Number(year), month: Number(month) } });
  }
);

Then('nothing is said of its freshness', function nothingIsSaidOfItsFreshness(this: GlanceWorld) {
  assert.equal(this.glance.freshness, undefined);
});
