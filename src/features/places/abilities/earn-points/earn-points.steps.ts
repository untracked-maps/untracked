import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { lastValueFrom, type Observable, of, toArray } from 'rxjs';
import { COLOURS, type Colour } from './domain/colour';
import { type Counted, KINDS, type Kind } from './domain/counted';
import { type Contribution, earnPoints, type Gain } from './domain/earn-points';
import { positionColour } from './domain/position-colour';

type Read = { readonly expected: string; readonly read: string };

type PointsWorld = World & {
  kept?: readonly Counted[];
  gain?: Gain;
  reads?: readonly Read[];
};

const TODAY = '2026-12-20';

const YESTERDAY = '2026-12-19';

const PLACE = { latitude: 48.8566, longitude: 2.3522 };

const METRES_PER_DEGREE_OF_LATITUDE = 111_195;

const kindOf = (written: string): Kind => KINDS.find((kind) => kind === written) ?? 'review';

const colourOf = (written: string): Colour => COLOURS.find((colour) => colour === written) ?? 'classic';

const contributionOf = (kind: Kind): Contribution => ({ kind, place: 'cafe-des-lilas', coordinates: PLACE });

const keptWith = (points: number, day = TODAY): readonly Counted[] =>
  points === 0 ? [] : [{ kind: 'correction', place: 'boulangerie-des-pins', day, points }];

const positionAt = (metres: string): { latitude: number; longitude: number } | undefined =>
  metres === 'unknown'
    ? undefined
    : { latitude: PLACE.latitude + Number(metres) / METRES_PER_DEGREE_OF_LATITUDE, longitude: PLACE.longitude };

const earned = async (
  kept: readonly Counted[],
  kind: Kind,
  position?: { latitude: number; longitude: number }
): Promise<Gain> => {
  const gains = await lastValueFrom(
    earnPoints({
      keptContributions: (): Observable<readonly Counted[]> => of(kept),
      keepContribution: (counted: Counted): Observable<unknown> => of(counted),
      today: (): string => TODAY
    })({ contributions: of(contributionOf(kind)), positions: of(position) }).pipe(toArray())
  );
  const [gain] = gains;
  assert.ok(gain);
  return gain;
};

const pointsOf = (gain: Gain): string => (gain.status === 'earned' ? String(gain.points) : '0');

const readRows = (table: DataTable, read: (row: Readonly<Partial<Record<string, string>>>) => Promise<Read>): Promise<Read[]> =>
  Promise.all(table.hashes().map(read));

When(
  'the visitor makes these contributions away from the place',
  async function contributionsAway(this: PointsWorld, table: DataTable) {
    this.reads = await readRows(table, async (row) => ({
      expected: row['points'] ?? '',
      read: pointsOf(await earned([], kindOf(row['kind'] ?? '')))
    }));
  }
);

When(
  'the visitor gives opening hours at these distances from the place',
  async function hoursAtDistances(this: PointsWorld, table: DataTable) {
    this.reads = await readRows(table, async (row) => ({
      expected: row['points'] ?? '',
      read: pointsOf(await earned([], 'hours', positionAt(row['metres'] ?? '')))
    }));
  }
);

Then('each contribution earns its points', function eachEarns(this: PointsWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

Given('the visitor made {int} contributions today', function madeToday(this: PointsWorld, count: number) {
  this.kept = Array.from({ length: count }, () => keptWith(1)).flat();
});

Given('the visitor made {int} contributions yesterday', function madeYesterday(this: PointsWorld, count: number) {
  this.kept = Array.from({ length: count }, () => keptWith(1, YESTERDAY)).flat();
});

When('the visitor reviews a place', async function reviews(this: PointsWorld) {
  this.gain = await earned(this.kept ?? [], 'review');
});

Then('the review earns no points', function earnsNothing(this: PointsWorld) {
  assert.equal(this.gain?.status, 'uncounted');
});

Then('the review earns {int} point', function earnsPoint(this: PointsWorld, points: number) {
  assert.equal(this.gain === undefined ? '' : pointsOf(this.gain), String(points));
});

When(
  'the visitor makes these contributions after these points',
  async function contributionsAfterPoints(this: PointsWorld, table: DataTable) {
    this.reads = await readRows(table, async (row) => {
      const gain = await earned(keptWith(Number(row['before'] ?? '')), kindOf(row['kind'] ?? ''));
      return { expected: row['reached'] ?? '', read: gain.status === 'earned' ? (gain.reached ?? 'nothing') : '' };
    });
  }
);

Then('each contribution reaches its level', function eachReaches(this: PointsWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

When('the visitor reviews a place after these points', async function reviewsAfterPoints(this: PointsWorld, table: DataTable) {
  this.reads = await readRows(table, async (row) => {
    const gain = await earned(keptWith(Number(row['before'] ?? '')), 'review');
    const progress = gain.status === 'earned' ? gain.progress : undefined;
    return {
      expected: `${row['next'] ?? ''} ${row['missing'] ?? ''}`,
      read: progress === undefined ? 'nothing 0' : `${progress.level} ${progress.missing}`
    };
  });
});

Then('each contribution tells the points missing', function eachTellsMissing(this: PointsWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

Given('the visitor has {int} points', function hasPoints(this: PointsWorld, points: number) {
  this.kept = keptWith(points);
});

When('the visitor chooses these colours', async function choosesColours(this: PointsWorld, table: DataTable) {
  const kept = this.kept ?? [];
  const rows: readonly Readonly<Partial<Record<string, string>>>[] = table.hashes();
  const keptAfter = (count: number): Promise<Colour> =>
    lastValueFrom(
      positionColour({
        keptColour: (): Observable<Colour> => of('classic'),
        keepColour: (colour: Colour): Observable<unknown> => of(colour),
        keptContributions: (): Observable<readonly Counted[]> => of(kept)
      })({ choices: of(...rows.slice(0, count).map((row) => colourOf(row['colour'] ?? ''))) })
    );
  this.reads = await Promise.all(
    rows.map(async (row, index) => ({ expected: row['kept'] ?? '', read: await keptAfter(index + 1) }))
  );
});

Then('the colour kept after each choice is as written', function eachColourKept(this: PointsWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});
