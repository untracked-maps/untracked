import { type GeoJSONSource, Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, type Observable, of } from 'rxjs';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { Place } from '../../../../domain/place';
import type { KindSearch } from '../../domain/search-by-type';
import { kindPlacesOverlay } from './kind-places-overlay';

const GARCIA: Place = {
  id: 'boulangerie-garcia',
  name: 'Boulangerie Garcia',
  kind: 'bakery',
  address: { houseNumber: '97', street: 'Rue de Paris', postalCode: '75019', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.34, latitude: 48.85 },
  fame: 0
};

const NOEL: Place = {
  ...GARCIA,
  id: 'boulangerie-noel',
  name: 'Boulangerie Noel',
  coordinates: { longitude: 2.36, latitude: 48.87 }
};

const FOUND: KindSearch = { status: 'found', category: 'bakeries', places: [GARCIA, NOEL], framed: true };

const STYLE: StyleSpecification = {
  version: 8,
  glyphs: 'https://example.org/{fontstack}/{range}.pbf',
  sources: {},
  layers: [{ id: 'land', type: 'background' }]
};

type Pin = {
  readonly properties: { readonly name: string };
};

const loadedMap = async (): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const container = document.body.appendChild(document.createElement('div'));
  container.setAttribute('style', 'inline-size: 400px; block-size: 600px');
  const map = new MapLibreMap({ container, style: STYLE, center: [2.35, 48.86], zoom: 13 });
  onTestFinished(() => {
    map.remove();
    container.remove();
  });
  await map.once('load');
  return map;
};

type DrawnElsewhere = {
  readonly apart$?: Observable<readonly { readonly id: string }[]>;
  readonly open$?: Observable<string | undefined>;
};

const drawnOn = (
  map: MapLibreMap,
  search$: Observable<KindSearch>,
  palette$: Observable<'light' | 'dark'> = of('light'),
  { apart$ = of([]), open$ = of(undefined) }: DrawnElsewhere = {}
): void => {
  const subscription = kindPlacesOverlay(search$, palette$, apart$, open$)(map).subscribe();
  onTestFinished(() => subscription.unsubscribe());
};

const namesOn = async (map: MapLibreMap): Promise<readonly string[]> => {
  const data = await map.getSource<GeoJSONSource>('category-pins')?.getData();
  return data?.type === 'FeatureCollection' ? data.features.map((feature: Pin) => feature.properties.name) : [];
};

const pinned = (map: MapLibreMap): Promise<void> =>
  vi.waitFor(async () => {
    if ((await namesOn(map)).length === 0) {
      throw new Error('No place is pinned yet.');
    }
  });

describe('the places of a category on the map', () => {
  it('are pinned in the order of the list', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND));
    await pinned(map);

    expect(await namesOn(map)).toStrictEqual(['Boulangerie Garcia', 'Boulangerie Noel']);
  });

  it('are pinned with the dot of their category', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND));
    await pinned(map);

    expect(map.hasImage('category-pin-bakeries')).toBe(true);
  });

  it('are named in the colour of their category', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND), of('dark'));
    await pinned(map);

    expect(map.getPaintProperty('category-pin-names', 'text-color')).toBe('#f2b38d');
  });

  it('take the colours of the theme chosen next', async () => {
    const map = await loadedMap();
    const palette$ = new BehaviorSubject<'light' | 'dark'>('light');
    drawnOn(map, of(FOUND), palette$);
    await pinned(map);
    palette$.next('dark');

    await vi.waitFor(() => expect(map.getPaintProperty('category-pin-names', 'text-color')).toBe('#f2b38d'));
  });

  it('follow the list', async () => {
    const map = await loadedMap();
    const search$ = new BehaviorSubject<KindSearch>(FOUND);
    drawnOn(map, search$);
    await pinned(map);
    search$.next({ ...FOUND, places: [NOEL] });

    await vi.waitFor(async () => expect(await namesOn(map)).toStrictEqual(['Boulangerie Noel']));
  });

  it('draw the dot of another category once it is chosen', async () => {
    const map = await loadedMap();
    const search$ = new BehaviorSubject<KindSearch>(FOUND);
    drawnOn(map, search$);
    await pinned(map);
    search$.next({ ...FOUND, category: 'hairdressers' });

    await vi.waitFor(() => expect(map.getLayoutProperty('category-pins', 'icon-image')).toBe('category-pin-hairdressers'));
  });

  it('are pinned once a category is chosen after the map opened', async () => {
    const map = await loadedMap();
    const search$ = new BehaviorSubject<KindSearch>({ status: 'closed' });
    drawnOn(map, search$);
    search$.next(FOUND);
    await pinned(map);

    expect(await namesOn(map)).toHaveLength(2);
  });

  it('are unpinned once the list is closed', async () => {
    const map = await loadedMap();
    const search$ = new BehaviorSubject<KindSearch>(FOUND);
    drawnOn(map, search$);
    await pinned(map);
    search$.next({ status: 'closed' });

    await vi.waitFor(() => expect(map.getSource('category-pins')).toBeUndefined());
  });

  it('come back on a new style of the map', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND));
    await pinned(map);
    const restyled = map.once('style.load');
    map.setStyle({ ...STYLE, layers: [{ id: 'water', type: 'background' }] });
    await restyled;

    await vi.waitFor(async () => expect(await namesOn(map)).toHaveLength(2));
  });

  it('leave the fit to the framing of the map', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND));
    await pinned(map);

    expect(map.isMoving()).toBe(false);
  });
});

describe('the places of a category drawn apart', () => {
  it('are not pinned', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND), of('light'), { apart$: of([{ id: 'boulangerie-garcia' }]) });
    await pinned(map);

    expect(await namesOn(map)).toStrictEqual(['Boulangerie Noel']);
  });

  it('leave the one opened to its own larger dot', async () => {
    const map = await loadedMap();
    drawnOn(map, of(FOUND), of('light'), { open$: of('boulangerie-garcia') });
    await pinned(map);

    expect(await namesOn(map)).toStrictEqual(['Boulangerie Noel']);
  });
});
