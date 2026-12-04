import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { apartFromMyPlaces, savedAs } from './apart-from-my-places';

const PALAIS = { id: 'palais', name: 'Grand Palais' };
const PETIT_PALAIS = { id: 'petit-palais', name: 'Petit Palais' };
const LOUVRE = { id: 'louvre', name: 'Louvre' };

describe('the other places of the map', () => {
  it('leave out my places', async () => {
    expect(await firstValueFrom(apartFromMyPlaces(of([LOUVRE, PALAIS]))(of([PALAIS, PETIT_PALAIS])))).toStrictEqual([
      PETIT_PALAIS
    ]);
  });
});

describe('one of my places touched', () => {
  it('opens as it was saved', () => {
    expect(savedAs([PALAIS, PETIT_PALAIS], 'petit-palais')).toStrictEqual({ known: PETIT_PALAIS });
  });

  it('is not one of my places when none has its identifier', () => {
    expect(savedAs([PALAIS], 'louvre')).toStrictEqual({});
  });
});
