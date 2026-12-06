import { csvParseRows } from 'd3-dsv';
import { describe, expect, it } from 'vitest';
import type { GoogleLabel, GoogleList } from '../../domain/import-places';
import { takeoutOf } from './takeout-files';

const HEADER = 'Title,Note,URL\n';

const SHORTCUTS: readonly (readonly [string, GoogleLabel['shortcut']])[] = [
  ['Domicile', 'home'],
  ['Home', 'home'],
  ['Maison', 'home'],
  ['Travail', 'work'],
  ['Work', 'work'],
  ['Bureau', 'work']
];

const FAVOURITES: readonly string[] = ['Adresses favorites', 'Favorite places', 'Favourite Places'];

const listOf = (name: string): readonly GoogleList[] =>
  takeoutOf([{ name: `Takeout/Saved/${name}.csv`, text: HEADER }], csvParseRows).lists;

const labelledOf = (label: string): readonly GoogleLabel[] =>
  takeoutOf(
    [
      {
        name: 'Maps/Labelled.json',
        text: JSON.stringify({ type: 'FeatureCollection', features: [{ properties: { name: label } }] })
      }
    ],
    csvParseRows
  ).labelled;

describe('the names Google gives the favourites', () => {
  it.each(FAVOURITES)('reads the list « %s » as the favourites', (name) => {
    expect(listOf(name)).toStrictEqual([{ name, places: [], favourites: true }]);
  });

  it('reads another list as a list of its own', () => {
    expect(listOf('Provence')).toStrictEqual([{ name: 'Provence', places: [] }]);
  });
});

describe('the labels Google gives the home and the work', () => {
  it.each(SHORTCUTS)('reads the label « %s » as the %s', (label, shortcut) => {
    expect(labelledOf(label)).toStrictEqual([{ shortcut, place: { name: label } }]);
  });

  it('leaves out a place of another label', () => {
    expect(labelledOf('Gym')).toStrictEqual([]);
  });
});
