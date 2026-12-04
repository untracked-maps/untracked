import { describe, expect, it } from 'vitest';
import { listsHolding, type PlaceList, type SavedPlace } from './place-lists';

const NORTH_PER_METRE = 1 / 110_540;

const FIFTY_METRES_IN_DEGREES = 0.000_449_660_802_959_365_34;

const placeAt = (id: string, name: string, metresNorth = 0): SavedPlace => ({
  id,
  name,
  coordinates: { longitude: 2.3125, latitude: 48.8661 + metresNorth * NORTH_PER_METRE }
});

const PALAIS = placeAt('palais', 'Grand Palais');
const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [PALAIS] };
const MUSEUMS: PlaceList = { id: 'list-1', name: 'Musées', icon: 'star', colour: '#E0862F', places: [] };

const holding = (place: SavedPlace): readonly string[] => listsHolding([FAVOURITES, MUSEUMS], place).map(({ id }) => id);

describe('the lists holding a place', () => {
  it('hold it under the same identifier, whatever its name and spot', () => {
    expect(holding(placeAt('palais', 'Palais', 900))).toStrictEqual(['favourites']);
  });

  it('hold it under the same name less than 50 m away', () => {
    expect(holding(placeAt('other', 'Grand Palais', 49))).toStrictEqual(['favourites']);
  });

  it('do not hold it under the same name 50 m away', () => {
    expect(holding(placeAt('other', 'Grand Palais', 50))).toStrictEqual([]);
  });

  it('read the name without accents, case or spaces around', () => {
    expect(holding(placeAt('other', ' GRÂND palais ', 10))).toStrictEqual(['favourites']);
  });

  it('read the name without its article', () => {
    expect(holding(placeAt('other', 'Le Grand Palais', 10))).toStrictEqual(['favourites']);
  });

  it('read an elided article with a typographic apostrophe', () => {
    expect(listsHolding([{ ...FAVOURITES, places: [placeAt('a', "l'Opéra")] }], placeAt('b', 'L’Opera', 10)).length).toBe(1);
  });

  it('keep the article inside a name', () => {
    expect(holding(placeAt('other', 'Grand le Palais', 10))).toStrictEqual([]);
  });

  it('hold nothing different', () => {
    expect(holding(placeAt('other', 'Petit Palais'))).toStrictEqual([]);
  });
});

describe('the distance between two places of the same name', () => {
  it('read the distance across the longitude too', () => {
    expect(
      listsHolding([FAVOURITES], { ...PALAIS, id: 'other', coordinates: { ...PALAIS.coordinates, longitude: 2.3135 } })
    ).toStrictEqual([]);
  });

  it('hold it under the same name 45 m east', () => {
    expect(
      listsHolding([FAVOURITES], { ...PALAIS, id: 'other', coordinates: { ...PALAIS.coordinates, longitude: 2.313_12 } })
    ).toHaveLength(1);
  });

  it('do not hold it under the same name exactly 50 m away', () => {
    const atNullIsland = { ...PALAIS, coordinates: { longitude: 0, latitude: 0 } };
    const fiftyMetresNorth = { ...PALAIS, id: 'other', coordinates: { longitude: 0, latitude: FIFTY_METRES_IN_DEGREES } };
    expect(listsHolding([{ ...FAVOURITES, places: [atNullIsland] }], fiftyMetresNorth)).toStrictEqual([]);
  });
});
