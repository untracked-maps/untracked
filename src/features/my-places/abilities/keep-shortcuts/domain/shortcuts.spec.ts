import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../domain/place-lists';
import type { Shortcuts } from '../../../domain/shortcuts';
import { iconFor, shortcutsHolding } from './shortcuts';

const PALAIS: SavedPlace = { name: 'Grand Palais', id: 'palais', coordinates: { latitude: 48.8661, longitude: 2.3125 } };
const PANTHEON: SavedPlace = { name: 'Panthéon', id: 'pantheon', coordinates: { latitude: 48.8462, longitude: 2.3464 } };
const LOUVRE: SavedPlace = { name: 'Louvre', id: 'louvre', coordinates: { latitude: 48.8606, longitude: 2.3376 } };

const SHORTCUTS: Shortcuts = {
  home: PALAIS,
  work: PANTHEON,
  own: [
    { id: 'shortcut-1', name: 'Expos', icon: 'leisure', place: PALAIS },
    { id: 'shortcut-2', name: 'Foot', icon: 'sport', place: PANTHEON }
  ]
};

describe('the shortcuts holding a place', () => {
  it('are Maison first, then those of their own', () => {
    expect(shortcutsHolding(SHORTCUTS, PALAIS)).toStrictEqual(['home', { name: 'Expos' }]);
  });

  it('are Travail for the place of Travail', () => {
    expect(shortcutsHolding({ work: PANTHEON, own: [] }, PANTHEON)).toStrictEqual(['work']);
  });

  it('are none for another place', () => {
    expect(shortcutsHolding(SHORTCUTS, LOUVRE)).toStrictEqual([]);
  });

  it('find the same place under another identifier close by', () => {
    expect(shortcutsHolding({ own: [], home: PALAIS }, { ...PALAIS, id: 'way/2' })).toStrictEqual(['home']);
  });
});

describe('the icon proposed for a place', () => {
  it('follows its type', () => {
    expect(['stadium', 'restaurant', 'pharmacy', 'townhall', 'station'].map(iconFor)).toStrictEqual([
      'sport',
      'food',
      'health',
      'paperwork',
      'transport'
    ]);
  });

  it('is Autre for another type', () => {
    expect(iconFor('museum')).toBe('other');
  });

  it('is Autre without a type', () => {
    expect(iconFor(undefined)).toBe('other');
  });
});
