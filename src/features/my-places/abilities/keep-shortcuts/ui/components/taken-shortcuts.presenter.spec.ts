import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../../../domain/place-lists';
import { takenText } from './taken-shortcuts.presenter';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

describe('the shortcuts a transfer adds', () => {
  it('names Maison, Travail and counts the others', () => {
    expect(
      takenText(
        { own: [] },
        {
          home: PALAIS,
          work: PALAIS,
          own: [
            { name: 'Foot', icon: 'sport', place: PALAIS },
            { name: 'Salle', icon: 'sport', place: PALAIS }
          ]
        }
      )
    ).toBe('Home, Work, and 2 shortcuts');
  });

  it('counts one shortcut of their own', () => {
    expect(takenText({ own: [] }, { own: [{ name: 'Foot', icon: 'sport', place: PALAIS }] })).toBe('1 shortcut');
  });

  it('names Travail alone', () => {
    expect(takenText({ home: PALAIS, own: [] }, { home: PALAIS, work: PALAIS, own: [] })).toBe('Work');
  });

  it('says nothing when the transfer adds no shortcut', () => {
    expect(takenText({ home: PALAIS, own: [] }, { home: PALAIS, own: [] })).toBeUndefined();
  });
});
