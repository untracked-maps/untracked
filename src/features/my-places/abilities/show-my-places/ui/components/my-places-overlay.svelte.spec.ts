import { type GeoJSONSource, Map as MapLibreMap, type StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { BehaviorSubject, type Observable, of } from 'rxjs';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import type { MyPlace } from '../../domain/show-my-places';
import { myPlacesOverlay } from './my-places-overlay';

const PALAIS: MyPlace = {
  id: 'palais',
  name: 'Grand Palais',
  coordinates: { longitude: 2.3125, latitude: 48.8661 },
  listId: 'favourites',
  icon: 'heart',
  colour: '#D63A7A'
};

const LOUVRE: MyPlace = {
  ...PALAIS,
  id: 'louvre',
  name: 'Louvre',
  coordinates: { longitude: 2.3376, latitude: 48.8606 },
  listId: 'list-1',
  icon: 'star',
  colour: '#E0862F'
};

const BARE: StyleSpecification = {
  version: 8,
  glyphs: 'https://example.org/{fontstack}/{range}.pbf',
  sources: {},
  layers: []
};

type Feature = {
  readonly properties: { readonly name: string };
};

type Options = {
  readonly open?: Observable<string | undefined>;
  readonly palette?: Observable<'light' | 'dark'>;
};

const mapShowing = async (places: Observable<readonly MyPlace[]>, options: Options = {}): Promise<MapLibreMap> => {
  setWorkerUrl(workerUrl);
  const frame = document.body.appendChild(document.createElement('article'));
  frame.setAttribute('style', 'inline-size: 360px; block-size: 480px');
  const shown = new MapLibreMap({ container: frame, style: BARE, center: [2.33, 48.86], zoom: 13 });
  await shown.once('load');
  const drawing = myPlacesOverlay({ places, open: options.open ?? of(undefined), palette: options.palette ?? of('light') })(
    shown
  ).subscribe();
  onTestFinished(() => {
    drawing.unsubscribe();
    shown.remove();
    frame.remove();
  });
  return shown;
};

const drawnNames = async (shown: MapLibreMap): Promise<readonly string[]> => {
  const collection = await shown.getSource<GeoJSONSource>('my-places')?.getData();
  return collection?.type === 'FeatureCollection' ? collection.features.map(({ properties }: Feature) => properties.name) : [];
};

const namesSoon = (shown: MapLibreMap): Promise<readonly string[]> =>
  vi.waitFor(
    async () => {
      const names = await drawnNames(shown);
      return names.length > 0 ? names : Promise.reject(new Error('Nothing of mine is drawn yet.'));
    },
    { timeout: 5000 }
  );

describe('my places on the map', () => {
  it('are drawn', async () => {
    expect(await namesSoon(await mapShowing(of([PALAIS, LOUVRE])))).toStrictEqual(['Grand Palais', 'Louvre']);
  });

  it('are drawn with the square of their list', async () => {
    const shown = await mapShowing(of([LOUVRE]));
    await namesSoon(shown);

    expect(shown.hasImage('my-place-star-E0862F')).toBe(true);
  });

  it.each(['heart', 'flag', 'star', 'utensils', 'cup', 'bed', 'tree', 'bag', 'ticket', 'book'] as const)(
    'have a square when the pictogram of their list is %s',
    async (icon) => {
      const shown = await mapShowing(of([{ ...LOUVRE, icon }]));
      await namesSoon(shown);

      expect(shown.hasImage(`my-place-${icon}-E0862F`)).toBe(true);
    }
  );

  it('draw nothing while there is none', async () => {
    const shown = await mapShowing(of([]));
    const idle = shown.once('idle');
    shown.triggerRepaint();
    await idle;

    expect(shown.getSource('my-places')).toBeUndefined();
  });

  it('leave out the place open', async () => {
    expect(await namesSoon(await mapShowing(of([PALAIS, LOUVRE]), { open: of('palais') }))).toStrictEqual(['Louvre']);
  });

  it('follow the places saved', async () => {
    const saved = new BehaviorSubject<readonly MyPlace[]>([PALAIS]);
    const shown = await mapShowing(saved);
    await namesSoon(shown);
    saved.next([LOUVRE]);

    await vi.waitFor(async () => expect(await drawnNames(shown)).toStrictEqual(['Louvre']), { timeout: 5000 });
  });

  it('take the halo of the theme chosen next', async () => {
    const theme = new BehaviorSubject<'light' | 'dark'>('light');
    const shown = await mapShowing(of([PALAIS]), { palette: theme });
    await namesSoon(shown);
    theme.next('dark');

    await vi.waitFor(() => expect(shown.getPaintProperty('my-place-names', 'text-halo-color')).toBe('rgba(22,24,28,0.9)'), {
      timeout: 5000
    });
  });

  it('are drawn again on another style of the map', async () => {
    const shown = await mapShowing(of([PALAIS]));
    await namesSoon(shown);
    const styled = shown.once('style.load');
    shown.setStyle({ ...BARE, layers: [{ id: 'sea', type: 'background' }] });
    await styled;

    expect(await namesSoon(shown)).toStrictEqual(['Grand Palais']);
  });

  it('go once the overlay stops', async () => {
    const shown = await mapShowing(of([]));
    const drawing = myPlacesOverlay({ places: of([PALAIS]), open: of(undefined), palette: of('light') })(shown).subscribe();
    await namesSoon(shown);
    drawing.unsubscribe();

    expect(shown.getSource('my-places')).toBeUndefined();
  });
});
