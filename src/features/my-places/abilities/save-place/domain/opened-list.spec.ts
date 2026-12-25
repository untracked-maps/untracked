import { describe, expect, it } from 'vitest';
import type { Coordinates, PlaceList, SavedPlace } from '../../../domain/place-lists';
import { type OpenedList, openedList } from './opened-list';

const NORTH_PER_METRE = 1 / 110_540;

const ORIGIN: Coordinates = { longitude: 2.3125, latitude: 48.8661 };

const away = (metres: number): Coordinates => ({ ...ORIGIN, latitude: ORIGIN.latitude + metres * NORTH_PER_METRE });

const placeAway = (name: string, metres: number): SavedPlace => ({ id: name, name, coordinates: away(metres) });

const MUSEUMS: PlaceList = {
  id: 'list-1',
  name: 'Musées',
  icon: 'star',
  colour: '#E0862F',
  places: [placeAway('Louvre', 300), placeAway('Orsay', 100), placeAway('Panthéon', 200)]
};

const namesOf = ({ places }: OpenedList): readonly string[] => places.map(({ place }) => place.name);

describe('an opened list', () => {
  it('shows its places nearest to the visitor first', () => {
    expect(namesOf(openedList(MUSEUMS, { position: away(240), centre: ORIGIN }))).toStrictEqual([
      'Panthéon',
      'Louvre',
      'Orsay'
    ]);
  });

  it('says its places are nearest to the visitor first', () => {
    expect(openedList(MUSEUMS, { position: away(240), centre: ORIGIN }).nearest).toBe('visitor');
  });

  it('shows its places nearest to the centre of the map first without the position', () => {
    expect(namesOf(openedList(MUSEUMS, { centre: ORIGIN }))).toStrictEqual(['Orsay', 'Panthéon', 'Louvre']);
  });

  it('tells how far its places are', () => {
    expect(openedList(MUSEUMS, { centre: ORIGIN }).places[0]?.metres).toBeCloseTo(100.6, 1);
  });

  it('says its places are by distance without the position', () => {
    expect(openedList(MUSEUMS, { centre: ORIGIN }).nearest).toBe('centre');
  });

  it('shows the name and the look of its list', () => {
    expect(openedList(MUSEUMS, { centre: ORIGIN }).list).toBe(MUSEUMS);
  });
});
