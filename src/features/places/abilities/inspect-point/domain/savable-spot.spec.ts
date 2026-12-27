import { describe, expect, it } from 'vitest';
import type { Coordinates, PostalAddress } from './inspect-point';
import { type SavableSpot, savableSpotOf, savedOpened } from './savable-spot';

const SPOT: Coordinates = { longitude: 2.360_011, latitude: 48.83 };

const STREET: PostalAddress = {
  street: 'Rue de Tolbiac',
  postalCode: '75013',
  addressLocality: 'Paris',
  addressCountry: 'FR'
};

const HOUSE: PostalAddress = { ...STREET, houseNumber: '12' };

const ID = 'spot:48.83,2.36001';

const streetOf = ({ houseNumber = 'no number', street = '' }: PostalAddress): string => `${houseNumber} ${street}`;

const openedBy = (saved: SavableSpot): readonly unknown[] => {
  const opened: unknown[] = [];
  const opening =
    (as: string) =>
    (value: unknown): void => {
      opened.push([as, value]);
    };
  savedOpened({
    inspect: opening('inspect'),
    locate: opening('locate'),
    share: opening('share'),
    place: opening('place')
  })(saved);
  return opened;
};

describe('the spot the visitor can save', () => {
  it('is a house with its address', () => {
    expect(savableSpotOf({ kind: 'address', spot: SPOT, address: HOUSE }, streetOf)).toEqual({
      id: ID,
      name: '12 Rue de Tolbiac',
      coordinates: SPOT,
      kind: 'address',
      address: HOUSE
    });
  });

  it('is a street without a house number', () => {
    expect(savableSpotOf({ kind: 'address', spot: SPOT, address: STREET }, streetOf)).toEqual({
      id: ID,
      name: 'no number Rue de Tolbiac',
      coordinates: SPOT,
      kind: 'street',
      address: STREET
    });
  });

  it('waits for the words of its address', () => {
    expect(savableSpotOf({ kind: 'address', spot: SPOT, address: HOUSE }, () => undefined)).toBeUndefined();
  });

  it('is a position without an address', () => {
    expect(savableSpotOf({ kind: 'no-address', spot: SPOT }, streetOf)).toEqual({
      id: ID,
      name: '48.83, 2.36001',
      coordinates: SPOT,
      kind: 'spot'
    });
  });

  it('is a shared position under the name it came with, with its address', () => {
    expect(
      savableSpotOf(
        { kind: 'address', spot: SPOT, address: HOUSE, shared: { name: 'Chez Gladines', outside: false } },
        streetOf
      )
    ).toEqual({ id: ID, name: 'Chez Gladines', coordinates: SPOT, kind: 'shared-spot', address: HOUSE });
  });

  it('is a shared position under the name it came with, without an address', () => {
    expect(
      savableSpotOf({ kind: 'no-address', spot: SPOT, shared: { name: 'Place Bellecour', outside: true } }, streetOf)
    ).toEqual({ id: ID, name: 'Place Bellecour', coordinates: SPOT, kind: 'shared-spot' });
  });

  it('is a shared position under its position, out of the cities covered and without a name', () => {
    expect(savableSpotOf({ kind: 'no-address', spot: SPOT, shared: { outside: true } }, streetOf)).toEqual({
      id: ID,
      name: '48.83, 2.36001',
      coordinates: SPOT,
      kind: 'shared-spot'
    });
  });

  it('is an address, for a shared position without a name in the cities covered', () => {
    expect(savableSpotOf({ kind: 'address', spot: SPOT, address: HOUSE, shared: { outside: false } }, streetOf)?.kind).toBe(
      'address'
    );
  });

  it('is none while the address of a shared position is looked for', () => {
    expect(
      savableSpotOf({ kind: 'looking', spot: SPOT, shared: { name: 'Chez Gladines', outside: false } }, streetOf)
    ).toBeUndefined();
  });

  it('is none without a spot', () => {
    expect(savableSpotOf({ kind: 'none' }, streetOf)).toBeUndefined();
  });
});

describe('a saved place opened', () => {
  it('inspects a position again', () => {
    expect(openedBy({ id: ID, name: '48.83, 2.36001', coordinates: SPOT, kind: 'spot' })).toEqual([['inspect', SPOT]]);
  });

  it('shows a shared position with its name', () => {
    expect(openedBy({ id: ID, name: 'Chez Gladines', coordinates: SPOT, kind: 'shared-spot' })).toEqual([
      ['share', { spot: SPOT, name: 'Chez Gladines' }]
    ]);
  });

  it('shows the card of an address', () => {
    expect(openedBy({ id: ID, name: '12 Rue de Tolbiac', coordinates: SPOT, kind: 'address', address: HOUSE })).toEqual([
      ['locate', { spot: SPOT, address: HOUSE }]
    ]);
  });

  it('shows the card of a street', () => {
    expect(openedBy({ id: ID, name: 'Rue de Tolbiac', coordinates: SPOT, kind: 'street', address: STREET })).toEqual([
      ['locate', { spot: SPOT, address: STREET }]
    ]);
  });

  it('opens the sheet of an address kept without its lines', () => {
    const kept: SavableSpot = { id: ID, name: '12 Rue de Tolbiac', coordinates: SPOT, kind: 'address' };
    expect(openedBy(kept)).toEqual([['place', kept]]);
  });

  it('opens the sheet of a place, even with an address', () => {
    const cafe: SavableSpot = { id: 'paris-0001', name: 'Café', coordinates: SPOT, kind: 'cafe', address: HOUSE };
    expect(openedBy(cafe)).toEqual([['place', cafe]]);
  });
});
