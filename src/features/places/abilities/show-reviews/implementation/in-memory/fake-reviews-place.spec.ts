import { catchError, firstValueFrom, map, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fakeReviews } from './fake-reviews';

const load = fakeReviews({ now: () => Date.parse('2026-12-17T12:00:00Z'), failingAt: ['closed-cafe'] });

const FAMILIES = [
  'food',
  'cafe',
  'bar',
  'bakery',
  'shop',
  'culture',
  'sight',
  'nature',
  'health',
  'stay',
  'money',
  'fuel',
  'train'
] as const;

const PLACES = 300;

const photosOfFamily = async (family: string): Promise<readonly string[]> =>
  (
    await Promise.all(Array.from({ length: PLACES }, (_, index) => firstValueFrom(load({ id: `paris-${index}`, family }))))
  ).flatMap(({ review }) => review.flatMap(({ image = [] }) => image));

describe('the reviews of a place of the fake service', () => {
  it('are always the same for the same place', async () => {
    expect(await firstValueFrom(load({ id: 'paris-47', family: 'cafe' }))).toEqual({
      aggregateRating: { ratingValue: 3.5, reviewCount: 4 },
      review: [
        {
          reviewRating: { ratingValue: 4 },
          datePublished: '2026-12-07',
          reviewBody: 'Accueil chaleureux, on s’y sent tout de suite bien.',
          image: ['photos/cafe-01.svg']
        },
        { reviewRating: { ratingValue: 3 }, datePublished: '2026-04-25', author: { name: 'Renard de la butte' } },
        {
          reviewRating: { ratingValue: 4 },
          datePublished: '2025-01-22',
          reviewBody: 'Un endroit calme et lumineux, idéal en semaine.',
          author: { name: 'Merle des pavés' }
        },
        {
          reviewRating: { ratingValue: 3 },
          datePublished: '2025-07-30',
          reviewBody: 'Agréable, mais un peu loin du métro.',
          author: { name: 'Moineau de la butte' }
        }
      ]
    });
  });
  it('are none for a station, however reviewed its identifier would be', async () => {
    expect(await firstValueFrom(load({ id: 'paris-47', kind: 'station' }))).toEqual({
      aggregateRating: { ratingValue: 0, reviewCount: 0 },
      review: []
    });
  });
  it('fail for the places the service is told to fail for', async () => {
    expect(
      await firstValueFrom(
        load({ id: 'closed-cafe' }).pipe(
          map(() => 'answered'),
          catchError((error: unknown) => of(String(error)))
        )
      )
    ).toBe('Error: The fake review service fails for this place.');
  });
  it.each(FAMILIES)('show photos of the family %s', async (family) => {
    expect((await photosOfFamily(family)).every((path) => path.startsWith(`photos/${family}-`))).toBe(true);
  });
});
