import {
  BehaviorSubject,
  concatMap,
  defaultIfEmpty,
  EMPTY,
  filter,
  map,
  merge,
  type Observable,
  of,
  Subject,
  startWith,
  tap
} from 'rxjs';
import type { ColourScheme } from '#features/appearance/abilities/choose-theme/domain/choose-theme';
import { BIKES, type Bike } from '#features/directions/domain/bike';
import { MODES, type Mode } from '#features/directions/domain/mode';
import { BASEMAPS, type Basemap, chooseBasemap } from '#features/map/abilities/choose-basemap/domain/choose-basemap';
import { ignOrthophotos } from '#features/map/abilities/choose-basemap/implementation/ign/ign-orthophotos';
import { linkInUrl, linkKept, placesLinked, pointsLinked } from '#features/map/abilities/keep-view-in-url/domain/followed-link';
import { type Linked, type LinkTarget, linkTo } from '#features/map/abilities/keep-view-in-url/domain/link-fragment';
import { locationFragment } from '#features/map/abilities/keep-view-in-url/implementation/browser/url-fragment';
import type { OpeningNotice } from '#features/map/abilities/locate-me/domain/locate-at-opening';
import type { Located } from '#features/map/abilities/locate-me/domain/locate-me';
import { type BikeLanesShown, showBikeLanes } from '#features/map/abilities/show-bike-lanes/domain/show-bike-lanes';
import { idfmBikeLanes } from '#features/map/abilities/show-bike-lanes/implementation/idfm/idfm-bike-lanes';
import { type BikeStationsShown, showBikeStations } from '#features/map/abilities/show-bike-stations/domain/show-bike-stations';
import {
  FAKE_BIKE_AREA,
  fakeBikeNetwork
} from '#features/map/abilities/show-bike-stations/implementation/fake/fake-bike-network';
import type { MapMove } from '#features/map/abilities/show-map/domain/visitor-stops';
import type { BasemapImagery } from '#features/map/abilities/show-map/implementation/openfreemap/basemap-style';
import { showTransitLines, type TransitLine } from '#features/map/abilities/show-transit-lines/domain/show-transit-lines';
import { idfmTransitLines } from '#features/map/abilities/show-transit-lines/implementation/idfm/idfm-transit-lines';
import { type KeptOnDevice, keptOnDevice } from '#features/map/implementation/browser/kept-on-device';
import { type Notices, noticeBoard } from '#features/notices/abilities/show-notice/ui/components/notice-board';
import {
  type InspectedSpot,
  inspectPoint,
  type LocatedSpot,
  type ReverseGeocode,
  type SharedSpot,
  type Coordinates as SpotCoordinates
} from '#features/places/abilities/inspect-point/domain/inspect-point';
import { nearestAddress } from '#features/places/abilities/inspect-point/implementation/prerendered/nearest-address';
import { prerenderedAddresses } from '#features/places/abilities/inspect-point/implementation/prerendered/prerendered-addresses';
import {
  anySheetOpen,
  type SheetsAlone,
  sheetsAlone
} from '#features/places/abilities/keep-one-sheet-open/domain/keep-one-sheet-open';
import {
  type LoadPlaces as LoadSheetPlaces,
  type Opening,
  openedPlaceOf,
  openPlace,
  type PlaceSheet
} from '#features/places/abilities/open-place/domain/open-place';
import { clipboardCopy } from '#features/places/abilities/open-place/implementation/browser/clipboard';
import {
  listedPlaces,
  prerenderedPlaces as prerenderedPlacesOfSheet
} from '#features/places/abilities/open-place/implementation/prerendered/prerendered-places';
import { addressCopying } from '#features/places/abilities/open-place/ui/components/address-copying.presenter';
import { shareSheet } from '#features/places/abilities/share-link/implementation/browser/share-sheet';
import { linkSharing } from '#features/places/abilities/share-link/ui/components/link-sharing.presenter';
import { hoursPlaceOf, type Zone } from '#features/places/abilities/show-opening-hours/domain/hours-place';
import {
  type ListedHours,
  type ListedStatuses,
  openingsOf,
  showListedHours
} from '#features/places/abilities/show-opening-hours/domain/listed-hours';
import {
  type HoursPlace,
  type HoursView,
  showOpeningHours
} from '#features/places/abilities/show-opening-hours/domain/show-opening-hours';
import { clockFaceOf } from '#features/places/abilities/show-opening-hours/domain/wall-clock';
import {
  lazyOpeningHours,
  preloadedOpeningHours
} from '#features/places/abilities/show-opening-hours/implementation/lazy/lazy-opening-hours';
import { type PlaceDot, showPlaces } from '#features/places/abilities/show-places/domain/show-places';
import { prerenderedPlaces as prerenderedPlacesOnMap } from '#features/places/abilities/show-places/implementation/prerendered/prerendered-places';
import { openedStationOf } from '#features/places/abilities/show-station/domain/opened-station';
import { type Station, type StationView, showStation } from '#features/places/abilities/show-station/domain/show-station';
import type { Coordinates } from '#features/places/abilities/show-station/domain/station-exits';
import { clock } from '#features/places/abilities/show-station/implementation/browser/clock';
import { pageShown } from '#features/places/abilities/show-station/implementation/browser/page-shown';
import { fakeDepartures } from '#features/places/abilities/show-station/implementation/in-memory/fake-departures';
import { prerenderedStation } from '#features/places/abilities/show-station/implementation/prerendered/prerendered-station';
import { linesServed } from '#features/places/abilities/show-station/ui/components/station.presenter';
import { type StreetView, showStreetView } from '#features/places/abilities/show-street-view/domain/show-street-view';
import { prerenderedPicture } from '#features/places/abilities/show-street-view/implementation/prerendered/prerendered-picture';
import { type Area, coveredOnly, isCovered } from '#features/places/domain/coverage';
import { findAddress } from '#features/search/abilities/find-address/domain/find-address';
import { lazyAddressBook } from '#features/search/abilities/find-address/implementation/lazy/lazy-address-book';
import { prerenderedAddressBook } from '#features/search/abilities/find-address/implementation/prerendered/prerendered-address-book';
import type { LoadWhereFinder } from '#features/search/abilities/name-zone/domain/name-zone';
import { lazyWhereFinder } from '#features/search/abilities/name-zone/implementation/lazy/lazy-where-finder';
import {
  type District,
  type DistrictSheet,
  districtsFramedAt,
  districtsOutlined,
  type FramedDistrict,
  openDistrict
} from '#features/search/abilities/open-district/domain/open-district';
import type { RecentPlace } from '#features/search/abilities/recent-searches/domain/recent-searches';
import { laterOf, type WallClock, type When } from '#features/search/abilities/search-by-type/domain/moments';
import type { LoadPlacesIn } from '#features/search/abilities/search-by-type/domain/places-in-area';
import type { KindSearch, OpeningsAt } from '#features/search/abilities/search-by-type/domain/search-by-type';
import { prerenderedPlaceTags } from '#features/search/abilities/search-by-type/implementation/prerendered/prerendered-place-tags';
import { prerenderedPlacesIn } from '#features/search/abilities/search-by-type/implementation/prerendered/prerendered-places-in-area';
import { type ChoiceOrigin, chosenOpened } from '#features/search/abilities/search-places/domain/chosen-place';
import type { IndexPlaces, LoadBearing, LoadOnline } from '#features/search/abilities/search-places/domain/search-places';
import type { IndexMine } from '#features/search/abilities/search-places/domain/search-state';
import { lazyBearing } from '#features/search/abilities/search-places/implementation/lazy/lazy-bearing';
import { lazyMine } from '#features/search/abilities/search-places/implementation/lazy/lazy-mine';
import { lazyOnline } from '#features/search/abilities/search-places/implementation/lazy/lazy-online';
import { miniSearchIndex } from '#features/search/abilities/search-places/implementation/minisearch/minisearch-index';
import type { KnownOutline } from '#features/search/domain/outline';
import type { LoadPlaces, Place } from '#features/search/domain/place';
import { prerenderedOutlines } from '#features/search/implementation/prerendered/prerendered-outlines';
import { prerenderedPlaces } from '#features/search/implementation/prerendered/prerendered-places';
import { getLocale } from '#i18n/runtime';
import { type TallestSheet, tallestSheet } from '#libraries/design/tallest-sheet';
import type { DeviceStorage } from '#libraries/device-storage/device-storage';
import { fetchedOnce } from '#libraries/fetched-once/fetched-once';
import { quietlyWhenOnline } from '#libraries/network/when-online';
import { browser } from '$app/env';
import { resolve } from '$app/paths';
import type { PageLoad } from './$types';

type MapLayers = {
  readonly basemap: KeptOnDevice<Basemap>;
  readonly basemapShown: Observable<Basemap>;
  readonly followBikeRoute: (followed: boolean) => void;
  readonly bikeLegend: KeptOnDevice<boolean>;
  readonly myPlaces: KeptOnDevice<boolean>;
  readonly myPlacesShown: Observable<boolean>;
  readonly satelliteImagery: Observable<BasemapImagery | undefined>;
  readonly transitLinesOnMap: Observable<readonly TransitLine[] | undefined>;
  readonly bikeLanesIn: (views: Observable<MapMove>) => BikeLanesShown<ColourScheme>;
  readonly bikeStationsIn: (views: Observable<MapMove>, touched: Observable<string>) => BikeStationsShown;
};

type CoveredPlaces = {
  readonly fetchPlaces: () => Promise<Response>;
  readonly areas: readonly Area[];
};

type SearchSources = {
  readonly loadPlaces: LoadPlaces;
  readonly loadPlacesIn: LoadPlacesIn;
  readonly indexPlaces: IndexPlaces;
  readonly loadBearing: LoadBearing;
  readonly loadOnline: LoadOnline;
  readonly loadWhereFinder: LoadWhereFinder;
  readonly indexMine: IndexMine;
};

type PlaceSheets = {
  readonly sheet: Observable<PlaceSheet>;
  readonly known: LoadSheetPlaces;
  readonly open: (opening: Opening) => void;
  readonly close: () => void;
  readonly copy: (text: string) => void;
  readonly vibrate: (milliseconds: number) => void;
};

const placeSheets = ({ fetchPlaces, areas }: CoveredPlaces, notices: Notices, alone: SheetsAlone): PlaceSheets => {
  const opened = new Subject<Opening>();
  const closed = new Subject<void>();
  const known = prerenderedPlacesOfSheet({
    places: fetchPlaces,
    details: async () => fetchFile(resolve('/data/place-details.json'))
  });
  return {
    sheet: openPlace({ loadPlaces: known, loadListed: listedPlaces(fetchPlaces), areas })({ opened, closed }),
    known,
    open: alone.opening('place', (opening: Opening) => opened.next(opening)),
    close: () => closed.next(),
    copy: addressCopying({ copyText: clipboardCopy(browser ? navigator.clipboard : undefined) }, notices.tell),
    vibrate: (milliseconds) => navigator.vibrate?.(milliseconds)
  };
};

type Districts = {
  readonly sheet: Observable<DistrictSheet>;
  readonly outlined: Observable<KnownOutline['outline'] | undefined>;
  readonly framed: Observable<FramedDistrict>;
  readonly open: (district: District) => void;
  readonly close: () => void;
};

const districtSheets = (districtsUrl: string): Districts => {
  const opened = new Subject<District>();
  const closed = new Subject<void>();
  const sheet = openDistrict({ loadOutlines: prerenderedOutlines(fetchFile, districtsUrl) })({ opened, closed });
  return {
    sheet,
    outlined: districtsOutlined(sheet),
    framed: districtsFramedAt(sheet),
    open: (district): void => opened.next(district),
    close: (): void => closed.next()
  };
};

type Spots = {
  readonly spot: Observable<InspectedSpot>;
  readonly sheetOpen: Observable<boolean>;
  readonly inspect: (spot: SpotCoordinates) => void;
  readonly locate: (located: LocatedSpot) => void;
  readonly share: (shared: SharedSpot) => void;
  readonly dismiss: () => void;
  readonly closeSheets: () => void;
  readonly addressAt: ReverseGeocode;
};

type Sheets = {
  readonly places: PlaceSheets;
  readonly districts: Districts;
  readonly dismissed: Subject<void>;
  readonly alone: SheetsAlone;
};

const spotsInspected = (
  { places, districts, dismissed, alone }: Sheets,
  addressesUrl: string,
  areas: readonly Area[]
): Spots => {
  const inspected = new Subject<SpotCoordinates>();
  const located = new Subject<LocatedSpot>();
  const shared = new Subject<SharedSpot>();
  const reverseGeocode = nearestAddress(prerenderedAddresses(fetchFile, addressesUrl));
  const spot = inspectPoint({ reverseGeocode, areas })({ inspected, located, shared, dismissed });
  return {
    spot,
    sheetOpen: anySheetOpen({ place: places.sheet, spot, district: districts.sheet }),
    inspect: alone.opening('spot', (at: SpotCoordinates) => inspected.next(at)),
    locate: alone.opening('spot', (at: LocatedSpot) => located.next(at)),
    share: alone.opening('spot', (at: SharedSpot) => shared.next(at)),
    dismiss: () => dismissed.next(),
    closeSheets: alone.closeAll,
    addressAt: reverseGeocode
  };
};

type Chosen = (place: RecentPlace, from: ChoiceOrigin) => void;

const SHOWN_FIRST = [true, false] as const;

const NOT_TOLD_YET = [false, true] as const;

const fetchFile = (url: string): Promise<Response> => quietlyWhenOnline(() => fetch(url));

const now = (): number => Date.now();

type HomeStation = {
  readonly view: Observable<StationView>;
  readonly rowViewOf: (id: string) => Observable<StationView>;
  readonly rowStationOf: (id: string) => Observable<Station>;
  readonly lines: Observable<string | undefined>;
  readonly touched: Observable<Coordinates>;
  readonly touch: (at: Coordinates) => void;
};

const stationUrlOf = (id: string): string => resolve('/data/stations/[id].json', { id });

const homeStation = (sheet: Observable<PlaceSheet>): HomeStation => {
  const touched = new Subject<Coordinates>();
  const loadStation = prerenderedStation(fetchFile, stationUrlOf);
  const stationShown = showStation({
    loadStation,
    loadDepartures: fakeDepartures({ fetchFile, urlOf: stationUrlOf, now, failingAt: [] })
  });
  const shownFrom = (opened: Observable<string | undefined>): Observable<StationView> =>
    browser ? stationShown({ opened, time: clock(now), shown: pageShown(document) }) : of({ status: 'none' });
  const view = shownFrom(sheet.pipe(map(openedPlaceOf), map(openedStationOf)));
  return {
    view,
    rowViewOf: (id): Observable<StationView> => shownFrom(of(id)),
    rowStationOf: loadStation,
    lines: view.pipe(map(linesServed)),
    touched,
    touch: (at): void => touched.next(at)
  };
};

type ListHours = {
  readonly openingsAt: OpeningsAt;
  readonly clock: Observable<WallClock>;
  readonly statuses: (search: Observable<KindSearch>) => Observable<ListedStatuses>;
};

type PlaceHours = {
  readonly view: Observable<HoursView>;
  readonly of: (sheet: Observable<PlaceSheet>) => Observable<HoursView>;
  readonly preloaded: (shown: Observable<unknown>) => Observable<never>;
  readonly list: ListHours;
};

const hoursPlacesOf = (zone: Zone, places: readonly Place[]): readonly HoursPlace[] =>
  places.flatMap((place) => hoursPlaceOf(zone)(place) ?? []);

const listedAt = (zone: Zone, places: readonly Place[], when: When | undefined): ListedHours => {
  const later = laterOf(when);
  return { places: hoursPlacesOf(zone, places), ...(later === undefined ? {} : { later }) };
};

const listedOf =
  (zone: Zone) =>
  (search: KindSearch): ListedHours =>
    search.status === 'found'
      ? listedAt(zone, [...search.places, ...(search.filters?.apart ?? [])], search.filters?.when)
      : { places: [] };

const NO_STATUSES: ListedStatuses = new Map();

const listHours = (zone: Zone): ListHours => {
  const listed = showListedHours({ loadHoursReader: lazyOpeningHours });
  const time = clock(now);
  return {
    openingsAt: (places, when) => listed({ listed: of(listedAt(zone, places, when)), time }).pipe(map(openingsOf)),
    clock: time.pipe(map((at) => clockFaceOf(at, zone.timeZone))),
    statuses: (search) => listed({ listed: search.pipe(map(listedOf(zone))), time }).pipe(startWith(NO_STATUSES))
  };
};

const sheetHours =
  (zone: Zone) =>
  (sheet: Observable<PlaceSheet>): Observable<HoursView> =>
    browser
      ? showOpeningHours({ loadHoursReader: lazyOpeningHours })({
          opened: sheet.pipe(map(openedPlaceOf), map(hoursPlaceOf(zone))),
          time: clock(now)
        })
      : of({ status: 'none' });

const placeHours = (sheet: Observable<PlaceSheet>, zone: Zone): PlaceHours => ({
  view: sheetHours(zone)(sheet),
  of: sheetHours(zone),
  preloaded: preloadedOpeningHours,
  list: listHours(zone)
});

const panoramaxUrlOf = (id: string): string => resolve('/data/panoramax/[id].json', { id });

const placeStreetView = (sheet: Observable<PlaceSheet>): Observable<StreetView> =>
  browser
    ? showStreetView({ loadPicture: prerenderedPicture(fetchFile, panoramaxUrlOf) })({ opened: sheet.pipe(map(openedPlaceOf)) })
    : of({ status: 'none' });

type SheetSections = {
  readonly hours: PlaceHours;
  readonly streetView: Observable<StreetView>;
  readonly station: HomeStation;
};

const sheetSections = (sheet: Observable<PlaceSheet>, zone: Zone): SheetSections => ({
  station: homeStation(sheet),
  hours: placeHours(sheet, zone),
  streetView: placeStreetView(sheet)
});

type Links = {
  readonly followed: Observable<unknown>;
  readonly follow: (link: Linked | undefined) => void;
  readonly kept: Observable<boolean>;
  readonly share: (shared: LinkTarget & { readonly title: string }) => void;
  readonly shareList: (shared: { readonly title: string; readonly url: string }, copied: string) => void;
};

const openedIdOf = (sheet: PlaceSheet): readonly string[] => (sheet.status === 'open' ? [sheet.place.id] : []);

const sharedLinks = (places: PlaceSheets, spots: Spots, notices: Notices): Links => {
  const follows = new Subject<Linked | undefined>();
  const atStart$ = browser ? linkInUrl({ readFragment: locationFragment(location) })() : EMPTY;
  const link$ = merge(atStart$, follows.pipe(filter((link) => link !== undefined)));
  const copyText = clipboardCopy(browser ? navigator.clipboard : undefined);
  const share = linkSharing({ shareUrl: shareSheet(browser ? navigator : undefined), copyText }, notices.tell);
  return {
    followed: merge(placesLinked(link$).pipe(tap(places.open)), pointsLinked(link$).pipe(tap(spots.inspect))),
    follow: (link) => follows.next(link),
    kept: linkKept(merge(atStart$.pipe(defaultIfEmpty(undefined)), follows), {
      open: spots.sheetOpen,
      place: places.sheet.pipe(concatMap(openedIdOf))
    }),
    share: ({ title, ...target }) => share({ title, url: linkTo(location.href, target) }),
    shareList: share
  };
};

const searchSources = ({ fetchPlaces, areas }: CoveredPlaces): SearchSources => {
  const withAddresses = findAddress({
    loadAddresses: prerenderedAddressBook(fetchFile, resolve('/data/addresses.json')),
    indexAddresses: lazyAddressBook
  });
  const loadPlaces: LoadPlaces = () =>
    prerenderedPlaces(fetchPlaces, resolve('/data/places.json'))().pipe(map(coveredOnly(areas)));
  return {
    loadPlaces,
    loadPlacesIn: prerenderedPlacesIn(
      prerenderedPlaceTags(loadPlaces, async () => fetchFile(resolve('/data/place-details.json')))
    ),
    indexPlaces: (places) => withAddresses(miniSearchIndex(places)),
    loadBearing: lazyBearing,
    loadOnline: lazyOnline(loadPlaces, isCovered(areas), getLocale()),
    loadWhereFinder: lazyWhereFinder(loadPlaces, prerenderedOutlines(fetchFile, resolve('/data/districts.json'))),
    indexMine: lazyMine(miniSearchIndex)
  };
};

type Loaded = SheetSections & {
  readonly position: Located;
  readonly zone: Zone;
  readonly layers: MapLayers;
  readonly openingNotices: Readonly<Record<OpeningNotice, KeptOnDevice<boolean>>>;
  readonly directionsMode: KeptOnDevice<Mode | 'none'>;
  readonly directionsBike: KeptOnDevice<Bike | 'none'>;
  readonly guidanceVoice: KeptOnDevice<boolean>;
  readonly search: SearchSources;
  readonly notices: Notices;
  readonly sheetHeights: TallestSheet;
  readonly places: PlaceSheets;
  readonly spots: Spots;
  readonly districts: Districts;
  readonly openChosen: Chosen;
  readonly links: Links;
  readonly placesShown: (zoom$: Observable<number>, hidden$: Observable<boolean>) => Observable<readonly PlaceDot[]>;
};

const mapLayers = (local: DeviceStorage, colourScheme: Observable<ColourScheme>): MapLayers => {
  const basemap = keptOnDevice(local, 'untracked-maps.basemap', BASEMAPS);
  const myPlaces = keptOnDevice(local, 'untracked-maps.my-places-on-map', SHOWN_FIRST);
  const bikeRoute = new BehaviorSubject(false);
  const drawn = chooseBasemap({ chosenBasemap: basemap.kept, loadSatelliteImagery: ignOrthophotos })({ bikeRoute });
  return {
    basemap,
    basemapShown: drawn.shown,
    followBikeRoute: (followed): void => bikeRoute.next(followed),
    bikeLegend: keptOnDevice(local, 'untracked-maps.bike-legend-unfolded', SHOWN_FIRST),
    myPlaces,
    myPlacesShown: myPlaces.kept(),
    satelliteImagery: drawn.satelliteImagery,
    transitLinesOnMap: showTransitLines({
      shownTransitLines: () => drawn.transitLinesShown,
      loadTransitLines: idfmTransitLines(fetchFile)
    })(),
    bikeLanesIn: (views) =>
      showBikeLanes({
        shownBikeLanes: () => drawn.bikeLanesShown,
        loadBikeLanesIn: idfmBikeLanes(fetchFile)
      })({ palette: colourScheme, views }),
    bikeStationsIn: (views, touched) =>
      showBikeStations({
        shownBikeStations: () => drawn.bikeLanesShown,
        loadBikeNetwork: fakeBikeNetwork,
        area: FAKE_BIKE_AREA
      })({
        views,
        appShown: pageShown(browser ? document : undefined),
        touched
      })
  };
};

const openingNotices = (local: DeviceStorage): Loaded['openingNotices'] => ({
  'position-stays-on-device': keptOnDevice(local, 'untracked-maps.position-stays-on-device-told', NOT_TOLD_YET),
  'tap-to-locate': keptOnDevice(local, 'untracked-maps.tap-to-locate-told', NOT_TOLD_YET)
});

const placesShownBeside = ({ fetchPlaces, areas }: CoveredPlaces, places: PlaceSheets): Loaded['placesShown'] => {
  const openId = places.sheet.pipe(map((sheet) => (sheet.status === 'open' ? sheet.place.id : undefined)));
  const shownOnMap = showPlaces({
    loadPlaces: () => prerenderedPlacesOnMap(fetchPlaces, resolve('/data/places.json'))().pipe(map(coveredOnly(areas)))
  });
  return (zoom$, hidden$) => shownOnMap(zoom$, openId, hidden$);
};

export const load: PageLoad = async ({ data, parent }): Promise<Loaded> => {
  const { storages, theme } = await parent();
  const covered: CoveredPlaces = { fetchPlaces: fetchedOnce(fetchFile, resolve('/data/places.json')), areas: data.areas };
  const notices = noticeBoard();
  const dismissed = new Subject<void>();
  const districts = districtSheets(resolve('/data/districts.json'));
  const alone = sheetsAlone({
    place: () => places.close(),
    district: districts.close,
    spot: () => dismissed.next()
  });
  const places = placeSheets(covered, notices, alone);
  const spots = spotsInspected({ places, districts, dismissed, alone }, resolve('/data/addresses.json'), data.areas);
  return {
    ...data,
    search: searchSources(covered),
    notices,
    sheetHeights: tallestSheet(),
    places,
    ...sheetSections(places.sheet, data.zone),
    spots,
    districts,
    openChosen: chosenOpened({
      spot: spots.locate,
      shared: spots.share,
      district: alone.opening('district', districts.open),
      place: places.open
    }),
    links: sharedLinks(places, spots, notices),
    placesShown: placesShownBeside(covered, places),
    layers: mapLayers(storages.local, theme.colourScheme),
    openingNotices: openingNotices(storages.local),
    directionsMode: keptOnDevice(storages.local, 'untracked-maps.directions-mode', ['none', ...MODES]),
    directionsBike: keptOnDevice(storages.local, 'untracked-maps.directions-bike', ['none', ...BIKES]),
    guidanceVoice: keptOnDevice(storages.local, 'untracked-maps.guidance-voice', SHOWN_FIRST)
  };
};
