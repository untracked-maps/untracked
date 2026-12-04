import { from, lastValueFrom, NEVER, type Observable, of, Subject, throwError, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type CategoryChoice, type RowKey, rowOf } from '../../../domain/categories';
import { type CategoryEdit, customiseCategories, type StoreChoice, type StoredChoice } from './customise-categories';

const SILENT: StoreChoice = () => of(undefined);

const readBack = (storedChoice: StoredChoice): Promise<CategoryChoice> =>
  lastValueFrom(customiseCategories({ storedChoice, storeChoice: SILENT })({ edits: of() }));

const read = (stored: CategoryChoice): Promise<CategoryChoice> => readBack(() => of(stored));

const rowRead = async (stored: CategoryChoice): Promise<readonly RowKey[]> =>
  rowOf(await read(stored)).map(({ category }) => category);

const hiddenBut = (shown: readonly RowKey[]): CategoryChoice =>
  (['restaurants', 'cafes', 'metro', 'pharmacies', 'bakeries'] as const)
    .filter((category) => !shown.includes(category))
    .map((category) => ({ category, hidden: true }));

const KEPT_BY_A_LATER_VERSION: CategoryChoice = JSON.parse(
  JSON.stringify([{ category: 'pharmacies' }, { category: 'cinemas-drive-in' }, ...hiddenBut(['pharmacies'])])
);

const BAKERIES_SHOWN: CategoryEdit = { kind: 'shown', category: 'bakeries', shown: true };

const storing = (edits: readonly CategoryEdit[]): Promise<readonly CategoryChoice[]> => {
  const kept = new Subject<CategoryChoice>();
  const all = lastValueFrom(kept.pipe(toArray()));
  const storeChoice = (choice: CategoryChoice): Observable<void> => {
    kept.next(choice);
    return of(undefined);
  };
  return lastValueFrom(customiseCategories({ storedChoice: () => of([]), storeChoice })({ edits: from(edits) })).then(() => {
    kept.complete();
    return all;
  });
};

describe('the choice kept on the device', () => {
  it('is read back', async () => {
    expect(
      await rowRead([{ category: 'pharmacies' }, { category: 'bakeries' }, ...hiddenBut(['pharmacies', 'bakeries'])])
    ).toEqual(['my-places', 'pharmacies', 'bakeries']);
  });

  it('puts the row before the hidden ones', async () => {
    expect(
      (await read([{ category: 'cafes', hidden: true }, { category: 'bakeries' }, { category: 'my-places' }]))[0]
    ).toStrictEqual({
      category: 'bakeries'
    });
  });

  it('reads a category kept twice once', async () => {
    expect(await rowRead([{ category: 'pharmacies' }, { category: 'pharmacies' }, ...hiddenBut(['pharmacies'])])).toEqual([
      'my-places',
      'pharmacies'
    ]);
  });

  it('leaves out a category unknown to this version', async () => {
    expect(await rowRead(KEPT_BY_A_LATER_VERSION)).toEqual(['my-places', 'pharmacies']);
  });

  it('reads the Métro back', async () => {
    expect(await rowRead([{ category: 'metro' }, ...hiddenBut(['metro'])])).toEqual(['my-places', 'metro']);
  });

  it('adds at the end of the row a category of the row it did not know', async () => {
    expect(await rowRead([{ category: 'my-places' }, { category: 'bakeries' }])).toEqual([
      'my-places',
      'bakeries',
      'restaurants',
      'cafes',
      'metro',
      'pharmacies'
    ]);
  });

  it('adds among the hidden ones a hidden category it did not know', async () => {
    expect((await read([])).find(({ category }) => category === 'hotels')).toStrictEqual({ category: 'hotels', hidden: true });
  });

  it('keeps the first 20 characters of a name kept too long', async () => {
    expect(
      (await read([{ category: 'cafes', name: 'Les cafés de mon quartier' }])).find(({ category }) => category === 'cafes')
        ?.name
    ).toBe('Les cafés de mon qua');
  });

  it('drops a name kept empty', async () => {
    expect((await read([{ category: 'cafes', name: '  ' }])).find(({ category }) => category === 'cafes')).toStrictEqual({
      category: 'cafes'
    });
  });
});

describe('« Mes lieux » kept on the device', () => {
  it('puts Mes lieux first in a choice kept before it', async () => {
    expect((await rowRead([{ category: 'metro' }, ...hiddenBut(['metro'])]))[0]).toBe('my-places');
  });

  it('keeps Mes lieux where the visitor moved it', async () => {
    expect(await rowRead([{ category: 'metro' }, { category: 'my-places' }, ...hiddenBut(['metro'])])).toEqual([
      'metro',
      'my-places'
    ]);
  });

  it('shows Mes lieux kept hidden', async () => {
    expect(await rowRead([{ category: 'metro' }, { category: 'my-places', hidden: true }, ...hiddenBut(['metro'])])).toEqual([
      'metro',
      'my-places'
    ]);
  });
});

describe('the device that keeps the choice', () => {
  it('gives the original choice when it cannot be read', async () => {
    expect(await readBack(() => throwError(() => new Error('Denied.')))).toHaveLength(60);
  });

  it('is read once', async () => {
    expect(
      await lastValueFrom(
        customiseCategories({
          storedChoice: () => from<CategoryChoice[]>([[], [{ category: 'bakeries' }]]),
          storeChoice: SILENT
        })({
          edits: of()
        }).pipe(toArray())
      )
    ).toHaveLength(1);
  });

  it('keeps the choice after each change', async () => {
    expect(await storing([BAKERIES_SHOWN, { kind: 'shown', category: 'cafes', shown: false }])).toHaveLength(2);
  });

  it('keeps nothing before a change', async () => {
    expect(await storing([])).toHaveLength(0);
  });

  it('may refuse to keep it, and the visit goes on with it', async () => {
    expect(
      rowOf(
        await lastValueFrom(
          customiseCategories({
            storedChoice: () => of([]),
            storeChoice: () => throwError(() => new Error('The storage is full.'))
          })({ edits: of(BAKERIES_SHOWN) })
        )
      )
    ).toHaveLength(6);
  });

  it('is read again once nobody watches the choice any more', () => {
    const reads: number[] = [];
    const choice$ = customiseCategories({
      storedChoice: () => {
        reads.push(reads.length);
        return of([]);
      },
      storeChoice: SILENT
    })({ edits: NEVER });
    choice$.subscribe().unsubscribe();
    choice$.subscribe().unsubscribe();
    expect(reads).toHaveLength(2);
  });
});
