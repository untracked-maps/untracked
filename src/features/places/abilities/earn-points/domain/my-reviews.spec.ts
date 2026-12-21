import { firstValueFrom, lastValueFrom, type Observable, of, Subject, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type KeptRating, myReviews, type RatedPlace } from './my-reviews';
import type { NearbyPlace } from './to-do-nearby';

const placeOf = (id: string): NearbyPlace => ({ id, name: `Café ${id}`, coordinates: { latitude: 48.85, longitude: 2.35 } });

const reviewsOf = (
  kept: readonly KeptRating[]
): ((inputs: { readonly changes: Observable<unknown> }) => Observable<readonly RatedPlace[]>) =>
  myReviews({ places: () => of([placeOf('a'), placeOf('b')]), keptRatings: () => of(kept) });

describe('the map of the visitor’s reviews', () => {
  it('shows each place reviewed with its rating', async () => {
    expect(await firstValueFrom(reviewsOf([{ place: 'b', rating: 4 }])({ changes: of() }))).toStrictEqual([
      { place: placeOf('b'), rating: 4 }
    ]);
  });

  it('leaves out a review of a place no longer known', async () => {
    expect(await firstValueFrom(reviewsOf([{ place: 'gone', rating: 4 }])({ changes: of() }))).toStrictEqual([]);
  });

  it('is shown again after each change', async () => {
    const changes = new Subject<string>();
    const shown = lastValueFrom(reviewsOf([])({ changes }).pipe(toArray()));
    changes.next('removed');
    changes.complete();
    expect(await shown).toHaveLength(2);
  });
});
