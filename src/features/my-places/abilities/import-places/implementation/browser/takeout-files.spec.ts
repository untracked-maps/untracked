import { csvParseRows } from 'd3-dsv';
import { describe, expect, it } from 'vitest';
import type { Takeout } from '../../domain/import-places';
import { takeoutOf } from './takeout-files';

const HEADER = 'Titre,Note,URL,Tags,Commentaire\n\n';

const BAUX = { latitude: 43.7442, longitude: 4.7953 };

const listed = (text: string, name = 'Takeout/Enregistré/Provence.csv'): Takeout => takeoutOf([{ name, text }], csvParseRows);

describe('reading the lists of an export', () => {
  it('keeps the name of a place whose link holds no position', () => {
    const text = `${HEADER}Les Baux,,https://www.google.com/maps/place/Les+Baux/data=!4m2!3m1!1s0x1:0x2,,\n`;
    expect(listed(text).lists).toStrictEqual([{ name: 'Provence', places: [{ name: 'Les Baux' }] }]);
  });

  it('keeps a place whose title is written with spaces around it', () => {
    expect(listed(`${HEADER}  Les Baux  ,,,,\n`).lists).toStrictEqual([{ name: 'Provence', places: [{ name: 'Les Baux' }] }]);
  });

  it('leaves out a line without title nor position', () => {
    expect(listed(`${HEADER} ,,,,\n`).lists).toStrictEqual([{ name: 'Provence', places: [] }]);
  });

  it('keeps a pin without title at its position', () => {
    const text = `${HEADER},,"https://www.google.com/maps/search/43.7442,4.7953",,\n`;
    expect(listed(text).lists).toStrictEqual([{ name: 'Provence', places: [{ coordinates: BAUX }] }]);
  });

  it('keeps the note of a place', () => {
    const text = `${HEADER}Les Baux,"Au coucher, avec\nun pull",,,\n`;
    expect(listed(text).lists).toStrictEqual([
      { name: 'Provence', places: [{ name: 'Les Baux', note: 'Au coucher, avec\nun pull' }] }
    ]);
  });
});

describe('reading the tables of an export', () => {
  it('reads a line without its last columns', () => {
    expect(listed(`${HEADER}Les Baux\n`).lists).toStrictEqual([{ name: 'Provence', places: [{ name: 'Les Baux' }] }]);
  });

  it('reads a header in English', () => {
    expect(listed('Title,Note,URL\nLes Baux,,\n').lists).toStrictEqual([{ name: 'Provence', places: [{ name: 'Les Baux' }] }]);
  });

  it('leaves out another table of the export', () => {
    expect(listed('Date,Commentaire\n2026-10-31,Bien\n')).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('leaves out the tables of the folder Maps, which hold no list', () => {
    expect(listed('Place,Address,URL\nLes Baux,13520,\n', 'Takeout/Maps/Suivis/Suivis.csv')).toStrictEqual({
      lists: [],
      starred: [],
      labelled: []
    });
  });

  it('reads the lists of a folder whose name holds Maps', () => {
    expect(listed(HEADER, 'Takeout/Maps (vos adresses)/Provence.csv').lists).toStrictEqual([{ name: 'Provence', places: [] }]);
  });

  it('leaves out an empty table', () => {
    expect(listed('')).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('names a list chosen alone after its file', () => {
    expect(listed(HEADER, 'Provence.csv').lists).toStrictEqual([{ name: 'Provence', places: [] }]);
  });
});
