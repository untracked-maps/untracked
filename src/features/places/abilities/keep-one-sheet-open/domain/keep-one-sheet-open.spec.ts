import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { anySheetOpen, sheetsAlone } from './keep-one-sheet-open';

type Sheet = 'place' | 'district' | 'spot';

const stepsOf = (act: (sheets: ReturnType<typeof sheetsAlone>, steps: Sheet[]) => void): readonly Sheet[] => {
  const steps: Sheet[] = [];
  act(
    sheetsAlone({
      place: () => {
        steps.push('place');
      },
      district: () => {
        steps.push('district');
      },
      spot: () => {
        steps.push('spot');
      }
    }),
    steps
  );
  return steps;
};

describe('sheets kept alone', () => {
  it('close the spot, then the district, before a place opens', () => {
    expect(
      stepsOf((sheets, steps) =>
        sheets.opening('place', () => {
          steps.push('place');
        })(undefined)
      )
    ).toEqual(['spot', 'district', 'place']);
  });

  it('close the place, then the district, before a spot opens', () => {
    expect(
      stepsOf((sheets, steps) =>
        sheets.opening('spot', () => {
          steps.push('spot');
        })(undefined)
      )
    ).toEqual(['place', 'district', 'spot']);
  });

  it('close the place, then the spot, before a district opens', () => {
    expect(
      stepsOf((sheets, steps) =>
        sheets.opening('district', () => {
          steps.push('district');
        })(undefined)
      )
    ).toEqual(['place', 'spot', 'district']);
  });

  it('open the sheet with what it was given', () => {
    expect(
      stepsOf((sheets, steps) =>
        sheets.opening('place', (id: Sheet) => {
          steps.push(id);
        })('district')
      ).at(-1)
    ).toBe('district');
  });

  it('all close, the place first and the spot last', () => {
    expect(stepsOf((sheets) => sheets.closeAll())).toEqual(['place', 'district', 'spot']);
  });
});

describe('a sheet open', () => {
  it('is none while all three are closed', async () => {
    expect(
      await firstValueFrom(
        anySheetOpen({ place: of({ status: 'closed' }), spot: of({ kind: 'none' }), district: of({ status: 'closed' }) })
      )
    ).toBe(false);
  });

  it('is the sheet of a place not closed', async () => {
    expect(
      await firstValueFrom(
        anySheetOpen({ place: of({ status: 'loading' }), spot: of({ kind: 'none' }), district: of({ status: 'closed' }) })
      )
    ).toBe(true);
  });

  it('is the card of a spot shown', async () => {
    expect(
      await firstValueFrom(
        anySheetOpen({ place: of({ status: 'closed' }), spot: of({ kind: 'looking' }), district: of({ status: 'closed' }) })
      )
    ).toBe(true);
  });

  it('is the sheet of a district not closed', async () => {
    expect(
      await firstValueFrom(
        anySheetOpen({ place: of({ status: 'closed' }), spot: of({ kind: 'none' }), district: of({ status: 'open' }) })
      )
    ).toBe(true);
  });
});
