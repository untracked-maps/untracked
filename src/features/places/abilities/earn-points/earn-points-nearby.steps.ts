import assert from 'node:assert/strict';
import { type DataTable, Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, lastValueFrom, type Observable, of, take } from 'rxjs';
import { type KeptRating, myReviews } from './domain/my-reviews';
import { type NearbyPlace, type ToDo, toDoNearby } from './domain/to-do-nearby';

type Row = Readonly<Partial<Record<string, string>>>;

type NearbyWorld = World & {
  told?: readonly { readonly expected: string; readonly read: string }[];
  hoursGiven?: string;
  toDo?: readonly ToDo[] | undefined;
  ratings?: BehaviorSubject<readonly KeptRating[]>;
};

const DOT = { latitude: 48.8566, longitude: 2.3522 };

const METRES_PER_DEGREE = 111_195;

const placeOf = (row: Row): NearbyPlace => ({
  id: row['place'] ?? '',
  name: row['place'] ?? '',
  kind: row['kind'] ?? '',
  coordinates: { latitude: DOT.latitude + Number(row['metres'] ?? '0') / METRES_PER_DEGREE, longitude: DOT.longitude },
  ...(row['opening hours'] === 'known' ? { openingHours: 'Mo-Su 08:00-20:00' } : {})
});

const toDoText = (toDo: ToDo | undefined): string =>
  toDo === undefined ? 'nothing' : `${toDo.missing} +${String(toDo.points)}`;

const toDoFrom = (
  places: readonly NearbyPlace[],
  reviewed: ReadonlySet<string>,
  position: typeof DOT | undefined,
  hoursGiven?: string
): Promise<readonly ToDo[] | undefined> =>
  lastValueFrom(
    toDoNearby({
      places: () => of(places),
      reviewed: (place): Observable<boolean> => of(reviewed.has(place.id)),
      hoursGiven: (place): Observable<boolean> => of(place.id === hoursGiven)
    })({
      positions: of(position),
      changes: of()
    }).pipe(take(1))
  );

Given('the visitor gave the opening hours of {word}', function gaveHours(this: NearbyWorld, place: string) {
  this.hoursGiven = place;
});

When('these places are around the position dot', async function around(this: NearbyWorld, table: DataTable) {
  const rows: readonly Row[] = table.hashes();
  const reviewed = new Set(rows.filter((row) => Number(row['reviews'] ?? '0') > 0).map((row) => row['place'] ?? ''));
  const toDo = await toDoFrom(rows.map(placeOf), reviewed, DOT, this.hoursGiven);
  this.told = rows.map((row) => ({
    expected: row['to do'] ?? '',
    read: toDoText(toDo?.find(({ place }) => place.id === row['place']))
  }));
});

When('no position dot is shown', async function noDot(this: NearbyWorld) {
  this.toDo = await toDoFrom([placeOf({ place: 'A', metres: '10', kind: 'cafe' })], new Set(), undefined);
});

Then('each place is to do as written', function eachPlace(this: NearbyWorld) {
  assert.deepEqual(
    this.told?.map(({ read }) => read),
    this.told?.map(({ expected }) => expected)
  );
});

Then('nothing is to do nearby', function nothingToDo(this: NearbyWorld) {
  assert.equal(this.toDo, undefined);
});

Given('the visitor reviewed these places', function reviewedThese(this: NearbyWorld, table: DataTable) {
  const rows: readonly Row[] = table.hashes();
  this.ratings = new BehaviorSubject<readonly KeptRating[]>(
    rows.map((row) => ({ place: row['place'] ?? '', rating: Number(row['rating'] ?? '0') }))
  );
});

When('the visitor removes the review of {word}', function removes(this: NearbyWorld, place: string) {
  this.ratings?.next((this.ratings.value ?? []).filter((kept) => kept.place !== place));
});

Then("the visitor's reviews are {word} rated {int}", async function shows(this: NearbyWorld, place: string, rating: number) {
  const ratings = this.ratings ?? new BehaviorSubject<readonly KeptRating[]>([]);
  const rated = await lastValueFrom(
    myReviews({
      places: () => of(['A', 'B'].map((id) => placeOf({ place: id, metres: '10' }))),
      keptRatings: () => of(ratings.value)
    })({ changes: of() }).pipe(take(1))
  );
  assert.deepEqual(
    rated.map((one) => `${one.place.id} ${String(one.rating)}`),
    [`${place} ${String(rating)}`]
  );
});
