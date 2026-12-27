import { describe, expect, it } from 'vitest';
import type { Coordinates, InspectedSpot, PostalAddress } from '../../domain/inspect-point';
import { savableIn, spotCardOf } from './spot-card.presenter';

const LOUVRE: Coordinates = { longitude: 2.337_641, latitude: 48.860_609 };

const RIVOLI: PostalAddress = {
  houseNumber: '1',
  street: 'Rue de Rivoli',
  postalCode: '75001',
  addressLocality: 'Paris',
  addressCountry: 'FR'
};

const lineOf = (): string => '1 Rue de Rivoli, 75001 Paris';

describe('the name of the spot of a card, for the directions', () => {
  it('is the name a shared position came with', () => {
    const shared: InspectedSpot = { kind: 'no-address', spot: LOUVRE, shared: { name: 'Chez Gladines', outside: false } };
    expect(spotCardOf(shared, () => undefined)?.name).toBe('Chez Gladines');
  });

  it('is the title of the card without such a name', () => {
    expect(spotCardOf({ kind: 'address', spot: LOUVRE, address: RIVOLI }, () => lineOf)?.name).toBe('1 Rue de Rivoli');
  });
});

describe('the spot of the card the visitor can save', () => {
  it('is named by the street of its address', () => {
    expect(savableIn({ kind: 'address', spot: LOUVRE, address: RIVOLI }, () => lineOf)?.name).toBe('1 Rue de Rivoli');
  });

  it('does not ask for the line of an address without a spot', () => {
    const asked: string[] = [];
    savableIn({ kind: 'none' }, () => {
      asked.push('line');
      return lineOf;
    });
    expect(asked).toEqual([]);
  });

  it('waits for the line of its address', () => {
    expect(savableIn({ kind: 'address', spot: LOUVRE, address: RIVOLI }, () => undefined)).toBeUndefined();
  });
});
