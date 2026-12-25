import { type Map as MapLibreMap, Marker } from 'maplibre-gl';
import { combineLatest, distinctUntilChanged, from, map, NEVER, Observable, switchMap } from 'rxjs';
import { m } from '#i18n/messages';
import { whenOnline } from '#libraries/network/when-online';
import DRAWINGS from '../../../../ui/components/place-dot-drawings.json' with { type: 'json' };
import COLOURS from '../../../../ui/components/place-name-colours.json' with { type: 'json' };
import PIN from '../../../../ui/components/red-pin.json' with { type: 'json' };
import { openedPlaceOf, type PlaceSheet, type SheetPlace } from '../../domain/open-place';
import DOT from './open-place-dot.json' with { type: 'json' };
import './open-place-overlay.css';

type Palette = 'light' | 'dark';

type Drawing = {
  readonly colour: string;
  readonly pictogram: string;
};

const SVG = 'http://www.w3.org/2000/svg';

const WITHOUT_FAMILY = 'none';

const FAMILY_OF_STATIONS = 'train';

const HALOS: Readonly<Record<Palette, string>> = { light: '#FFFFFF', dark: 'rgba(22,24,28,0.95)' };

const DRAWN: ReadonlyMap<string, Drawing> = new Map(Object.entries(DRAWINGS));

const NAME_COLOURS: Readonly<Record<Palette, ReadonlyMap<string, string>>> = {
  light: new Map(Object.entries(COLOURS.light.names)),
  dark: new Map(Object.entries(COLOURS.dark.names))
};

type MarkedPlace = Pick<SheetPlace, 'name' | 'kind' | 'family' | 'coordinates'>;

const familyOf = ({ kind, family }: MarkedPlace): string =>
  family ?? (kind === 'station' ? FAMILY_OF_STATIONS : WITHOUT_FAMILY);

const imageOf = (name: string, width: number, height: number, drawing: string): SVGSVGElement => {
  const image = document.createElementNS(SVG, 'svg');
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', name);
  image.setAttribute('width', String(width));
  image.setAttribute('height', String(height));
  image.setAttribute('viewBox', `0 0 ${width} ${height}`);
  image.innerHTML = drawing;
  return image;
};

type PictogramPath = (name: string) => string;

const signOf = (place: MarkedPlace, pictogram: string, pathOf: PictogramPath): string =>
  place.kind === 'station' ? DOT.station : DOT.pictogram.replace('{pictogram}', pathOf(pictogram));

const dotOf = (place: MarkedPlace, { colour, pictogram }: Drawing, pathOf: PictogramPath): SVGSVGElement =>
  imageOf(
    place.name,
    DOT.width,
    DOT.height,
    `${DOT.rim}${DOT.disc.replace('{colour}', colour)}${signOf(place, pictogram, pathOf)}`
  );

const nameOf = (place: MarkedPlace, palette: Palette): HTMLElement => {
  const label = document.createElement('span');
  label.className = 'open-place-name';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = place.name;
  label.style.cssText = `--name-colour: ${NAME_COLOURS[palette].get(familyOf(place))}; --name-halo: ${HALOS[palette]}`;
  return label;
};

type Marked = {
  readonly place: MarkedPlace;
  readonly drawing?: Drawing;
};

const markOf = ({ place, drawing }: Marked, palette: Palette, pathOf: PictogramPath): HTMLElement => {
  const mark = document.createElement('div');
  mark.className = drawing === undefined ? 'open-place-mark open-place-pin' : 'open-place-mark';
  mark.append(
    ...(drawing === undefined
      ? [imageOf(place.name, PIN.width, PIN.height, PIN.drawing)]
      : [dotOf(place, drawing, pathOf), nameOf(place, palette)])
  );
  return mark;
};

const marked =
  (mapLibre: MapLibreMap, pathOf: PictogramPath) =>
  ([shown, palette]: readonly [Marked | undefined, Palette]): Observable<never> =>
    shown === undefined
      ? NEVER
      : new Observable<never>(() => {
          const marker = new Marker({
            element: markOf(shown, palette, pathOf),
            anchor: shown.drawing === undefined ? 'bottom' : 'center'
          })
            .setLngLat([shown.place.coordinates.longitude, shown.place.coordinates.latitude])
            .addTo(mapLibre);
          return (): void => {
            marker.remove();
          };
        });

const markWith = (place: MarkedPlace, drawing: Drawing | undefined): Marked =>
  drawing === undefined ? { place } : { place, drawing };

const openedMarkOf = (place: SheetPlace | undefined): Marked | undefined =>
  place === undefined ? undefined : markWith(place, DRAWN.get(familyOf(place)));

const markedOf = (sheet: PlaceSheet): Marked | undefined =>
  (sheet.status === 'missing' || sheet.status === 'unread') && sheet.at !== undefined
    ? { place: { name: sheet.status === 'missing' ? m.place_missing() : m.place_unread(), coordinates: sheet.at } }
    : openedMarkOf(openedPlaceOf(sheet));

const isSameMark = (before: Marked | undefined, after: Marked | undefined): boolean =>
  before?.place.coordinates === after?.place.coordinates;

const openPlaceOverlay =
  (sheet$: Observable<PlaceSheet>, palette$: Observable<Palette>) =>
  (mapLibre: MapLibreMap): Observable<never> =>
    combineLatest([sheet$.pipe(map(markedOf), distinctUntilChanged(isSameMark)), palette$]).pipe(
      switchMap((shown) =>
        shown[0]?.drawing === undefined
          ? marked(mapLibre, String)(shown)
          : from(whenOnline(() => import('#libraries/place-dots/place-dot'))).pipe(
              switchMap(({ pictogramPath }) => marked(mapLibre, pictogramPath)(shown))
            )
      )
    );

export { openPlaceOverlay };
