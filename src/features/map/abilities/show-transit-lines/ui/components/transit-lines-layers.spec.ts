import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { describe, expect, it } from 'vitest';
import { badgePictures } from '../../../../ui/components/badge-pictures';
import type { TransitLine } from '../../domain/show-transit-lines';
import { transitLinesLayers } from './transit-lines-layers';
import { loadTransitLinesLayers } from './transit-lines-overlay';

const PATH = [
  [2.2389, 48.8918],
  [2.4485, 48.8445]
] as const;

const METRO_1: TransitLine = { mode: 'metro', number: '1', colour: '#ffcd00', path: PATH };

const TER: TransitLine = { mode: 'train', number: undefined, colour: undefined, path: PATH };

const sourcesOf = (lines: readonly TransitLine[]): unknown => transitLinesLayers(lines).sources;

describe('transit lines layers', () => {
  it('draw each line along its path', () => {
    expect(sourcesOf([METRO_1])).toHaveProperty(['idfm-transit-lines', 'data', 'features', 0, 'geometry'], {
      type: 'LineString',
      coordinates: [
        [2.2389, 48.8918],
        [2.4485, 48.8445]
      ]
    });
  });

  it('tell the mode, the official colour and the number of each line, with a legible ink', () => {
    expect(sourcesOf([METRO_1])).toHaveProperty(['idfm-transit-lines', 'data', 'features', 0, 'properties'], {
      mode: 'metro',
      colour: '#ffcd00',
      number: '1',
      ink: '#000000'
    });
  });

  it('draw a line without an official colour nor a number in grey, without a badge', () => {
    expect(sourcesOf([TER])).toHaveProperty(['idfm-transit-lines', 'data', 'features', 0, 'properties'], {
      mode: 'train',
      colour: '#8c9096'
    });
  });

  it('count the badges of the RER D, whose tracks other lines share, from the other end', () => {
    expect(sourcesOf([{ ...METRO_1, mode: 'rer', number: 'D' }])).toHaveProperty(
      ['idfm-transit-lines', 'data', 'features', 0, 'geometry', 'coordinates'],
      METRO_1.path.toReversed()
    );
  });

  it('write the number in white on a dark colour', () => {
    expect(sourcesOf([{ ...METRO_1, colour: '#00643c' }])).toHaveProperty(
      ['idfm-transit-lines', 'data', 'features', 0, 'properties', 'ink'],
      '#ffffff'
    );
  });

  it('come with the pictures of the badges', () => {
    expect(transitLinesLayers([]).pictures).toStrictEqual(badgePictures());
  });

  it('make a GeoJSON feature collection', () => {
    expect(sourcesOf([METRO_1])).toHaveProperty(['idfm-transit-lines', 'data', 'type'], 'FeatureCollection');
  });

  it('make a GeoJSON feature of each line', () => {
    expect(sourcesOf([METRO_1])).toHaveProperty(['idfm-transit-lines', 'data', 'features', 0, 'type'], 'Feature');
  });

  it('make a valid MapLibre style', () => {
    const { sources, layers } = transitLinesLayers([METRO_1, TER]);

    expect(validateStyleMin({ version: 8, sources: { ...sources }, layers: [...layers] })).toStrictEqual([]);
  });

  it('are loaded when the lines are first shown', async () => {
    expect(await loadTransitLinesLayers([METRO_1])).toStrictEqual(transitLinesLayers([METRO_1]));
  });
});
