import { csvParseRows } from 'd3-dsv';
import { describe, expect, it } from 'vitest';
import type { Takeout } from '../../domain/import-places';
import { takeoutOf } from './takeout-files';

const QUERY = 'http://maps.google.com/?q=';

const BAUX = { latitude: 43.7442, longitude: 4.7953 };

const collection = (...features: readonly unknown[]): string => JSON.stringify({ type: 'FeatureCollection', features });

const saved = (url: string, more: Readonly<Record<string, unknown>> = {}): Readonly<Record<string, unknown>> =>
  Object.fromEntries([['google_maps_url', url], ...Object.entries(more)]);

const json = (text: string): Takeout => takeoutOf([{ name: 'Maps/Adresses enregistrées.json', text }], csvParseRows);

describe('reading the starred places of an export', () => {
  it('reads the position of a link when the place has no geometry', () => {
    const text = collection({
      geometry: { coordinates: [0, 0] },
      properties: saved(`${QUERY}43.7442,4.7953`)
    });
    expect(json(text).starred).toStrictEqual([{ coordinates: BAUX }]);
  });

  it('names a place by the address its link searches', () => {
    const text = collection({ properties: saved(`${QUERY}23+Rue+de+Lyon`) });
    expect(json(text).starred).toStrictEqual([{ name: '23 Rue de Lyon' }]);
  });

  it('reads the name and the geometry of a place', () => {
    const text = collection({
      geometry: { coordinates: [4.7953, 43.7442] },
      properties: saved('http://maps.google.com/?cid=1', { location: { name: 'Les Baux', address: '13520' } })
    });
    expect(json(text).starred).toStrictEqual([{ name: 'Les Baux', coordinates: BAUX }]);
  });

  it('names a place by its address when it has no name', () => {
    const text = collection({
      properties: saved('http://maps.google.com/?cid=1', { location: { address: '13520' } })
    });
    expect(json(text).starred).toStrictEqual([{ name: '13520' }]);
  });

  it('reads a geometry with a latitude of zero', () => {
    const text = collection({
      geometry: { coordinates: [4.7953, 0] },
      properties: saved('https://maps.google.com/')
    });
    expect(json(text).starred).toStrictEqual([{ coordinates: { latitude: 0, longitude: 4.7953 } }]);
  });

  it('reads a geometry with a longitude of zero', () => {
    const text = collection({
      geometry: { coordinates: [0, 43.7442] },
      properties: saved('https://maps.google.com/')
    });
    expect(json(text).starred).toStrictEqual([{ coordinates: { latitude: 43.7442, longitude: 0 } }]);
  });

  it('leaves out a geometry that is no pair of numbers', () => {
    const text = collection({
      geometry: { coordinates: '4.7,43.7' },
      properties: saved('https://maps.google.com/')
    });
    expect(json(text).starred).toStrictEqual([]);
  });

  it('leaves out a geometry whose latitude is no number', () => {
    const text = collection({
      geometry: { coordinates: [4.7, '43.7'] },
      properties: saved('https://maps.google.com/')
    });
    expect(json(text).starred).toStrictEqual([]);
  });

  it('leaves out the reviews', () => {
    const review = {
      properties: saved('https://maps.google.com/?q=1,1', Object.fromEntries([['five_star_rating_published', 5]]))
    };
    expect(json(collection(review))).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('leaves out the reviews without a rating', () => {
    const review = {
      properties: saved('https://maps.google.com/?q=1,1', Object.fromEntries([['review_text_published', 'Bien']]))
    };
    expect(json(collection(review))).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });
});

describe('reading the other files of an export', () => {
  it('reads a labelled place by its address', () => {
    const text = collection({
      geometry: { coordinates: [4.7953, 43.7442] },
      properties: { name: 'Domicile', address: '13520' }
    });
    expect(json(text).labelled).toStrictEqual([{ shortcut: 'home', place: { name: '13520', coordinates: BAUX } }]);
  });

  it('names a labelled place without an address by its label', () => {
    expect(json(collection({ properties: { name: 'Domicile' } })).labelled).toStrictEqual([
      { shortcut: 'home', place: { name: 'Domicile' } }
    ]);
  });

  it('leaves out a feature that is neither saved nor labelled', () => {
    expect(json(collection({ properties: { date: '2026-10-31' } }))).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('leaves out a JSON file that is no collection of features', () => {
    expect(json('{"type":"Feature","features":[{"properties":{"name":"Domicile"}}]}')).toStrictEqual({
      lists: [],
      starred: [],
      labelled: []
    });
  });

  it('leaves out a collection without its features', () => {
    expect(json('{"type":"FeatureCollection","features":{}}')).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('leaves out a JSON file that does not parse, as Google writes some of one byte', () => {
    expect(json('\n')).toStrictEqual({ lists: [], starred: [], labelled: [] });
  });

  it('leaves out a file of another kind', () => {
    expect(takeoutOf([{ name: 'archive_browser.html', text: 'Titre,Note,URL\nA,,' }], csvParseRows)).toStrictEqual({
      lists: [],
      starred: [],
      labelled: []
    });
  });

  it('merges what every file of the export holds', () => {
    const entries = [
      { name: 'Provence.csv', text: 'Titre,Note,URL\nLes Baux,,' },
      { name: 'Norvège.csv', text: 'Titre,Note,URL\n' }
    ];
    expect(takeoutOf(entries, csvParseRows).lists).toStrictEqual([
      { name: 'Provence', places: [{ name: 'Les Baux' }] },
      { name: 'Norvège', places: [] }
    ]);
  });
});
