import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, lastValueFrom, type Observable, of, toArray } from 'rxjs';
import { type Badge, badgesOf, type Told } from './domain/badges';
import { type Counted, KINDS, type Kind } from './domain/counted';
import { type Contribution, earnPoints, type Gain } from './domain/earn-points';
import { type Contributions, myContributions } from './domain/my-contributions';

type Row = Readonly<Partial<Record<string, string>>>;

type Read = { readonly expected: string; readonly read: string };

type BadgesWorld = World & {
  store?: BehaviorSubject<readonly Counted[]>;
  seen?: number;
  opened?: boolean;
  reads?: readonly Read[];
};

const TODAY = '2026-12-21';

const PLACE = { latitude: 48.8566, longitude: 2.3522 };

const kindOf = (written: string): Kind => KINDS.find((kind) => kind === written) ?? 'review';

const badgeOf = (written: string): Badge => badgesOf([]).find(({ badge }) => badge === written)?.badge ?? 'guardian';

const countedOf = (kind: Kind, category: string, index: number, row: Row): Counted => ({
  kind,
  place: `place-${String(index % Number(row['places'] ?? '1'))}`,
  day: TODAY,
  points: 1,
  category,
  postalCode: `750${String((index % Number(row['districts'] ?? '1')) + 10)}`,
  addressLocality: index % Number(row['cities'] ?? '1') === 0 ? 'Paris' : `City ${String(index)}`
});

const madeOf = (row: Row): readonly Counted[] =>
  Array.from({ length: Number(row['times'] ?? '0') }, (_, index) =>
    countedOf(kindOf(row['kind'] ?? ''), row['category'] ?? '', index, row)
  );

const progressText = (count: number, goal: number, earned: boolean): string =>
  earned ? 'earned' : `${String(count)} / ${String(goal)}`;

When('the visitor has made these contributions', function hasMade(this: BadgesWorld, table: DataTable) {
  const rows: readonly Row[] = table.hashes();
  this.reads = rows.map((row) => {
    const progress = badgesOf(madeOf(row)).find(({ badge }) => badge === badgeOf(row['badge'] ?? ''));
    return {
      expected: row['told'] ?? '',
      read: progress === undefined ? '' : progressText(progress.count, progress.goal, progress.earned)
    };
  });
});

const keptFor = (kind: Kind, before: number): readonly Counted[] =>
  Array.from({ length: before }, (_, index) => countedOf(kind, 'cafe', index, { places: String(before) }));

const contributionOf = (kind: Kind, category = 'cafe'): Contribution => ({
  kind,
  place: 'place-new',
  coordinates: PLACE,
  category,
  address: { postalCode: '75011', addressLocality: 'Paris' }
});

const gainsAfter = (kept: BehaviorSubject<readonly Counted[]>, contribution: Contribution): Promise<readonly Gain[]> =>
  lastValueFrom(
    earnPoints({
      keptContributions: (): Observable<readonly Counted[]> => of(kept.getValue()),
      keepContribution: (counted: Counted): Observable<unknown> => {
        kept.next([...kept.getValue(), counted]);
        return of(counted);
      },
      today: (): string => TODAY
    })({ contributions: of(contribution), positions: of(undefined) }).pipe(toArray())
  );

const toldText = (told: Told | undefined): string =>
  told === undefined
    ? 'nothing'
    : `${told.progress.badge} ${told.status === 'earned' ? 'earned' : progressText(told.progress.count, told.progress.goal, false)}`;

When(
  'the visitor makes these contributions after these of the same kind',
  async function afterSameKind(this: BadgesWorld, table: DataTable) {
    const rows: readonly Row[] = table.hashes();
    this.reads = await Promise.all(
      rows.map(async (row) => {
        const kind = kindOf(row['kind'] ?? '');
        const [gain] = await gainsAfter(new BehaviorSubject(keptFor(kind, Number(row['before'] ?? '0'))), contributionOf(kind));
        return { expected: row['told'] ?? '', read: gain?.status === 'earned' ? toldText(gain.badge) : '' };
      })
    );
  }
);

Then('each badge is told as written', function eachBadge(this: BadgesWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

Then('each contribution tells its badge', function eachTells(this: BadgesWorld) {
  assert.deepEqual(
    this.reads?.map(({ read }) => read),
    this.reads?.map(({ expected }) => expected)
  );
});

Given('the visitor reviewed {int} restaurants', function reviewed(this: BadgesWorld, count: number) {
  this.store = new BehaviorSubject<readonly Counted[]>(
    Array.from({ length: count }, (_, index) => countedOf('review', 'restaurant', index, { places: String(count) }))
  );
});

Given('the visitor gave opening hours {int} times', function gaveHours(this: BadgesWorld, count: number) {
  this.store = new BehaviorSubject(keptFor('hours', count));
});

When('the visitor reviews a restaurant', async function reviewsRestaurant(this: BadgesWorld) {
  await gainsAfter(this.store ?? new BehaviorSubject<readonly Counted[]>([]), contributionOf('review', 'restaurant'));
});

When('the visitor gives opening hours', async function givesHours(this: BadgesWorld) {
  await gainsAfter(this.store ?? new BehaviorSubject<readonly Counted[]>([]), contributionOf('hours'));
});

When('the visitor opens « Mes contributions »', function opens(this: BadgesWorld) {
  this.opened = true;
});

const shownOf = (world: BadgesWorld): Promise<Contributions | undefined> => {
  const kept = world.store ?? new BehaviorSubject<readonly Counted[]>([]);
  const seen = new BehaviorSubject(0);
  const shown = lastValueFrom(
    myContributions({
      keptContributions: (): Observable<readonly Counted[]> => kept,
      keptSeen: (): Observable<number> => seen,
      keepSeen: (count: number): Observable<unknown> => {
        seen.next(count);
        return of(count);
      }
    })({ changes: of(), openings: world.opened === true ? of('opened') : of() }).pipe(toArray())
  );
  return shown.then((all) => all.at(-1));
};

Then('« Mes contributions » shows something new', async function somethingNew(this: BadgesWorld) {
  assert.equal((await shownOf(this))?.fresh, true);
});

Then('« Mes contributions » shows nothing new', async function nothingNew(this: BadgesWorld) {
  assert.equal((await shownOf(this))?.fresh, false);
});
