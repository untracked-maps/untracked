import { describe, expect, it } from 'vitest';
import { BUSES, RAILS, STOPS, SUBWAYS, TRAMS } from './fake-lines';

const namesOf = (lines: typeof SUBWAYS): readonly string[] =>
  lines.map(({ kind, name, color, textColor, headsigns }) => `${kind} ${name} ${color} ${textColor} ${headsigns.join(' / ')}`);

describe('the fake network', () => {
  it('runs three metro lines of its own', () => {
    expect(namesOf(SUBWAYS)).toEqual([
      'subway 21 7B3FA0 FFFFFF Val-Fleuri / Bois-Joli',
      'subway 22 00796B FFFFFF Les Marronniers / Plaine Haute',
      'subway 23 B04A00 FFFFFF Coteaux Verts / Butte Saulnier'
    ]);
  });

  it('runs two trains of its own', () => {
    expect(namesOf(RAILS)).toEqual([
      'rail F 2D5F8B FFFFFF Vallée Haute / Grand Champ',
      'rail G A1124A FFFFFF Bois Clairet / Rives Basses'
    ]);
  });

  it('runs two buses of its own', () => {
    expect(namesOf(BUSES)).toEqual([
      'bus 990 3D4F5C FFFFFF Mail Aubert / Val Vernier',
      'bus 991 6B4E16 FFFFFF Pré Fleuri / Cour des Saules'
    ]);
  });

  it('runs a tram of its own', () => {
    expect(namesOf(TRAMS)).toEqual(['tram 21 4A6B1F FFFFFF Parc Joliot / Croix Verte']);
  });

  it('names its stops', () => {
    expect(STOPS).toEqual([
      'Les Tilleuls',
      'Allée des Ormes',
      'Square Aubépine',
      'Place des Merisiers',
      'Mail des Sorbiers',
      'Gare des Charmes',
      'Cité Lumière',
      'Porte des Glycines'
    ]);
  });
});
