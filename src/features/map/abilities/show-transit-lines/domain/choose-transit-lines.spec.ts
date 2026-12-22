import { TestScheduler } from 'rxjs/testing';
import { describe, expect, it } from 'vitest';
import { chooseTransitLines } from './choose-transit-lines';
import type { TransitLine } from './show-transit-lines';

const scheduler = (): TestScheduler => new TestScheduler((actual, expected) => expect(actual).toEqual(expected));

const PARIS = { longitude: 2.5, latitude: 48.5 };

const AROUND_PARIS = { west: 2.25, south: 48.25, east: 2.75, north: 48.75 };

type Path = TransitLine['path'];

type Case = { readonly where: string; readonly zoom: number; readonly from: Path[number]; readonly to: Path[number] };

const lineAlong = (...path: Path): TransitLine => ({ mode: 'metro', number: '1', colour: undefined, path });

const EITHER = { y: true, n: false };

type View = { readonly center: typeof PARIS; readonly zoom: number; readonly bounds: typeof AROUND_PARIS };

const viewAt = (zoom: number): { readonly v: View } => ({ v: { center: PARIS, zoom, bounds: AROUND_PARIS } });

describe('the transit map, once chosen', () => {
  it('steps back from closer than zoom 14.5, around the centre of the map', () => {
    scheduler().run(({ hot, expectObservable }) => {
      const { overviews } = chooseTransitLines({ linesOnMap: () => hot('-') })({
        chosen: hot('-y', EITHER),
        view: hot('v', viewAt(14.6))
      });

      expectObservable(overviews).toBe('-o', { o: { at: PARIS, zoom: 13.5 } });
    });
  });

  it.each([
    ['from zoom 14.5', '-y', 14.5],
    ['when another map is chosen', '-n', 16]
  ])('does not step back %s', (_, chosen, zoom) => {
    scheduler().run(({ hot, expectObservable }) => {
      const { overviews } = chooseTransitLines({ linesOnMap: () => hot('-') })({
        chosen: hot(chosen, EITHER),
        view: hot('v', viewAt(zoom))
      });

      expectObservable(overviews).toBe('-');
    });
  });
});

describe('the transit map, when it has no lines here', () => {
  it.each<Case>([
    { where: 'east of the map', zoom: 14.5, from: [2.8, 48.5], to: [2.9, 48.5] },
    { where: 'west of the map', zoom: 14.5, from: [2.2, 48.5], to: [2.1, 48.5] },
    { where: 'north of the map', zoom: 14.5, from: [2.5, 48.8], to: [2.5, 48.9] },
    { where: 'south of the map', zoom: 14.5, from: [2.5, 48.2], to: [2.5, 48.1] },
    { where: 'east of the map once it stepped back', zoom: 15.5, from: [3.6, 48.5], to: [3.7, 48.5] },
    { where: 'west of the map once it stepped back', zoom: 15.5, from: [1.4, 48.5], to: [1.3, 48.5] },
    { where: 'north of the map once it stepped back', zoom: 15.5, from: [2.5, 49.6], to: [2.5, 49.7] },
    { where: 'south of the map once it stepped back', zoom: 15.5, from: [2.5, 47.4], to: [2.5, 47.3] }
  ])('tells it with a line only $where', ({ zoom, from, to }) => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const { noLinesHere } = chooseTransitLines({ linesOnMap: () => cold('-l', { l: [lineAlong(from, to)] }) })({
        chosen: hot('-y', EITHER),
        view: hot('v', viewAt(zoom))
      });

      expectObservable(noLinesHere).toBe('--c', { c: PARIS });
    });
  });

  it('tells it with a line that only goes around the map', () => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const { noLinesHere } = chooseTransitLines({
        linesOnMap: () => cold('l', { l: [lineAlong([2, 48], [2, 49], [3, 49])] })
      })({ chosen: hot('-y', EITHER), view: hot('v', viewAt(13)) });

      expectObservable(noLinesHere).toBe('-c', { c: PARIS });
    });
  });

  it.each<Case>([
    { where: 'up to its south-west corner', zoom: 14.5, from: [2.2, 48.2], to: [2.25, 48.25] },
    { where: 'up to its north-east corner', zoom: 14.5, from: [2.75, 48.75], to: [2.8, 48.8] },
    { where: 'up to its south-west corner once it stepped back', zoom: 15.5, from: [1.4, 47.4], to: [1.5, 47.5] },
    { where: 'up to its north-east corner once it stepped back', zoom: 15.5, from: [3.5, 49.5], to: [3.6, 49.6] },
    { where: 'from west to east, with no point on it', zoom: 13, from: [2, 48.4], to: [3, 48.6] },
    { where: 'from south to north, with no point on it', zoom: 13, from: [2.4, 48], to: [2.6, 49] }
  ])('tells nothing with a line $where, whatever the other lines', ({ zoom, from, to }) => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const { noLinesHere } = chooseTransitLines({
        linesOnMap: () => cold('l', { l: [lineAlong([5, 45], [5, 46]), lineAlong(from, to)] })
      })({ chosen: hot('-y', EITHER), view: hot('v', viewAt(zoom)) });

      expectObservable(noLinesHere).toBe('-');
    });
  });

  it('waits for the lines, and tells it once', () => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const { noLinesHere } = chooseTransitLines({
        linesOnMap: () => cold('u-ee', { u: undefined, e: [] })
      })({ chosen: hot('-y', EITHER), view: hot('v', viewAt(13)) });

      expectObservable(noLinesHere).toBe('---c', { c: PARIS });
    });
  });

  it('tells nothing once another map is chosen', () => {
    scheduler().run(({ hot, cold, expectObservable }) => {
      const { noLinesHere } = chooseTransitLines({ linesOnMap: () => cold('--e', { e: [] }) })({
        chosen: hot('-yn', EITHER),
        view: hot('v', viewAt(13))
      });

      expectObservable(noLinesHere).toBe('-');
    });
  });
});
