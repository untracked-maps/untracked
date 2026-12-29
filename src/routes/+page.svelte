<script lang="ts">
  import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
  import type { Map as MapLibreMap } from 'maplibre-gl';
  import {
    asapScheduler,
    BehaviorSubject,
    catchError,
    combineLatest,
    defer,
    delay,
    delayWhen,
    distinctUntilChanged,
    EMPTY,
    filter,
    first,
    fromEvent,
    map,
    merge,
    mergeMap,
    NEVER,
    type Observable,
    observeOn,
    of,
    pairwise,
    ReplaySubject,
    retry,
    Subject,
    share,
    shareReplay,
    skipWhile,
    startWith,
    switchMap,
    take,
    takeUntil,
    tap,
    withLatestFrom
  } from 'rxjs';
  import { untrack } from 'svelte';
  import { FAKE_CONFLICTS, FAKE_DATA_DATE } from '#configuration/fake-openstreetmap';
  import { WELCOME_STORAGE_KEY } from '#configuration/welcome';
  import ThemeSwitcher from '#features/appearance/abilities/choose-theme/ui/slots/theme-switcher.slot.svelte';
  import { awaitedTrips, tripAwaitEnds } from '#features/directions/abilities/find-route/domain/awaited-trip';
  import type { Directions, TripAsked } from '#features/directions/abilities/find-route/domain/find-route';
  import { givenUpTrips, turnedElsewhere } from '#features/directions/abilities/find-route/domain/given-up-trip';
  import type { LineKind } from '#features/directions/abilities/find-route/domain/itinerary';
  import type { NamedPoint } from '#features/directions/abilities/find-route/domain/named-points';
  import type {
    ChosenEnd,
    Endpoint,
    Field,
    Trip,
    Coordinates as TripPoint,
    TripTime
  } from '#features/directions/abilities/find-route/domain/trip';
  import { fragmentOfTrip, tripOfFragment } from '#features/directions/abilities/find-route/domain/trip-fragment';
  import { lazyPlan } from '#features/directions/abilities/find-route/implementation/lazy/lazy-plan';
  import { routePointsOf, tripOf } from '#features/directions/abilities/find-route/ui/components/directions.presenter';
  import type { FocusAsked } from '#features/directions/abilities/find-route/ui/components/focus-asked';
  import type { Follow } from '#features/directions/abilities/find-route/ui/components/guidance.presenter';
  import { OTHER_ROUTE_LAYER, routeClaims } from '#features/directions/abilities/find-route/ui/components/other-route-at';
  import { routeBubblesOverlay } from '#features/directions/abilities/find-route/ui/components/route-bubbles-overlay';
  import { loadRouteLayers } from '#features/directions/abilities/find-route/ui/components/route-overlay';
  import type { Voice } from '#features/directions/abilities/speak-guidance/domain/speak-guidance';
  import { unlockedVoice } from '#features/directions/abilities/speak-guidance/implementation/browser/voice-unlocked';
  import type { Suggestion } from '#features/directions/abilities/suggest-mode/domain/suggest-mode';
  import type { Bike } from '#features/directions/domain/bike';
  import type { Mode } from '#features/directions/domain/mode';
  import { isWayToInstall } from '#features/installation/abilities/install-app/domain/way';
  import LanguageSuggestion from '#features/languages/abilities/suggest-language/ui/slots/language-suggestion.slot.svelte';
  import type { Basemap } from '#features/map/abilities/choose-basemap/domain/choose-basemap';
  import BasemapSwitcher from '#features/map/abilities/choose-basemap/ui/slots/basemap-switcher.slot.svelte';
  import { creditMap } from '#features/map/abilities/credit-map/domain/credit-map';
  import MapCredit from '#features/map/abilities/credit-map/ui/slots/map-credit.slot.svelte';
  import { keepViewInUrl, viewInUrl } from '#features/map/abilities/keep-view-in-url/domain/keep-view-in-url';
  import { type Pasted, pastedInUrl } from '#features/map/abilities/keep-view-in-url/domain/pasted-link';
  import {
    locationFragment,
    pastedFragments,
    replacedFragment
  } from '#features/map/abilities/keep-view-in-url/implementation/browser/url-fragment';
  import { centreOnReturn } from '#features/map/abilities/locate-me/domain/centre-on-return';
  import { locateAtOpening, type Opening } from '#features/map/abilities/locate-me/domain/locate-at-opening';
  import { type LocateResult, locateMe, type OpeningView } from '#features/map/abilities/locate-me/domain/locate-me';
  import { locatedPosition } from '#features/map/abilities/locate-me/domain/located-position';
  import { allowedPermission } from '#features/map/abilities/locate-me/implementation/in-memory/allowed-permission';
  import { fakeHeading } from '#features/map/abilities/locate-me/implementation/in-memory/fake-heading';
  import { inMemoryLocate } from '#features/map/abilities/locate-me/implementation/in-memory/in-memory-locate';
  import { positionOverlay } from '#features/map/abilities/locate-me/ui/components/position-overlay';
  import LocateButton from '#features/map/abilities/locate-me/ui/slots/locate-button.slot.svelte';
  import { reportBasemapOutage } from '#features/map/abilities/report-basemap-outage/domain/report-basemap-outage';
  import { mapLibreBasemapEvents } from '#features/map/abilities/report-basemap-outage/implementation/maplibre/basemap-events';
  import BasemapOutage from '#features/map/abilities/report-basemap-outage/ui/slots/basemap-outage.slot.svelte';
  import { loadBikeLanesLayers } from '#features/map/abilities/show-bike-lanes/ui/components/bike-lanes-overlay';
  import type { TouchedStation } from '#features/map/abilities/show-bike-stations/domain/show-bike-stations';
  import {
    bikeStationAt,
    bikeStationsAboveAll,
    loadBikeStationsLayers
  } from '#features/map/abilities/show-bike-stations/ui/components/bike-stations-on-map';
  import { showCompass } from '#features/map/abilities/show-compass/domain/show-compass';
  import { mapLibreOrientation } from '#features/map/abilities/show-compass/implementation/maplibre/map-orientation';
  import type { FramedView } from '#features/map/abilities/show-map/domain/frame-map';
  import { type MapScene, type MapView, showMap } from '#features/map/abilities/show-map/domain/show-map';
  import { shownAgain } from '#features/map/abilities/show-map/domain/shown-again';
  import { type MapMove, stopsByVisitor } from '#features/map/abilities/show-map/domain/visitor-stops';
  import { openFreeMapBasemap } from '#features/map/abilities/show-map/implementation/openfreemap/load-basemap';
  import { basemapPalettes } from '#features/map/abilities/show-map/implementation/openfreemap/style/colours';
  import { STATION_LAYERS } from '#features/map/abilities/show-map/implementation/openfreemap/style/stations';
  import { openMapTilesId } from '#features/map/abilities/show-map/implementation/openfreemap/style/tiles';
  import { openFreeMapProtocol } from '#features/map/abilities/show-map/implementation/openfreemap/tile-description';
  import { dimmedLayersOverlay } from '#features/map/abilities/show-map/ui/components/dimmed-layers-overlay';
  import { framingOverlay } from '#features/map/abilities/show-map/ui/components/framing-overlay';
  import { hiddenLayersOverlay } from '#features/map/abilities/show-map/ui/components/hidden-layers-overlay';
  import { jumpOverlay } from '#features/map/abilities/show-map/ui/components/jump-overlay';
  import { missedTilesOverlay } from '#features/map/abilities/show-map/ui/components/missed-tiles-overlay';
  import { trackpadOverlay } from '#features/map/abilities/show-map/ui/components/trackpad-moves';
  import { type ZoomStep, zoomOverlay } from '#features/map/abilities/show-map/ui/components/zoom-overlay';
  import MapCanvas from '#features/map/abilities/show-map/ui/slots/map-canvas.slot.svelte';
  import ZoomButtons from '#features/map/abilities/show-map/ui/slots/zoom-buttons.slot.svelte';
  import { chooseTransitLines } from '#features/map/abilities/show-transit-lines/domain/choose-transit-lines';
  import { loadTransitLinesLayers } from '#features/map/abilities/show-transit-lines/ui/components/transit-lines-overlay';
  import { layersOverlay } from '#features/map/ui/components/layers-on-map';
  import MapPage from '#features/map/ui/pages/map.svelte';
  import LayersMenu from '#features/map/ui/slots/layers-menu.slot.svelte';
  import type { Imported } from '#features/my-places/abilities/import-places/domain/import-places';
  import type { ShortcutEdit } from '#features/my-places/abilities/keep-shortcuts/domain/keep-shortcuts';
  import type {
    ShownShortcuts,
    WindowMode
  } from '#features/my-places/abilities/keep-shortcuts/ui/components/shortcuts.presenter';
  import ShortcutChoices from '#features/my-places/abilities/keep-shortcuts/ui/slots/shortcut-choices.slot.svelte';
  import ShortcutRow from '#features/my-places/abilities/keep-shortcuts/ui/slots/shortcut-row.slot.svelte';
  import ShortcutWindow from '#features/my-places/abilities/keep-shortcuts/ui/slots/shortcut-window.slot.svelte';
  import type { ListInUse } from '#features/my-places/abilities/save-place/domain/lists-in-use';
  import type { ListEdit } from '#features/my-places/abilities/save-place/domain/save-place';
  import { listsKept } from '#features/my-places/abilities/save-place/implementation/browser/kept-lists';
  import type { ToldNotice } from '#features/my-places/abilities/save-place/ui/components/list-names.presenter';
  import type { ListShared } from '#features/my-places/abilities/save-place/ui/components/opened-list.presenter';
  import type { TransferSent, TransferShown } from '#features/my-places/abilities/save-place/ui/components/transfer.presenter';
  import ListMark from '#features/my-places/abilities/save-place/ui/slots/list-mark.slot.svelte';
  import MyPlaces from '#features/my-places/abilities/save-place/ui/slots/my-places.slot.svelte';
  import SavePlace from '#features/my-places/abilities/save-place/ui/slots/save-place.slot.svelte';
  import SaveWindow from '#features/my-places/abilities/save-place/ui/slots/save-window.slot.svelte';
  import type { BackupChosen, Restored } from '#features/my-places/abilities/share-list/domain/back-up-places';
  import type { Kept } from '#features/my-places/abilities/share-list/domain/transfer-places';
  import { holdsLink } from '#features/my-places/abilities/share-list/implementation/browser/list-in-fragment';
  import { apartFromMyPlaces, savedAs } from '#features/my-places/abilities/show-my-places/domain/apart-from-my-places';
  import type { MyPlace } from '#features/my-places/abilities/show-my-places/domain/show-my-places';
  import { myPlaceAt } from '#features/my-places/abilities/show-my-places/ui/components/my-place-at';
  import { myPlacesOverlay } from '#features/my-places/abilities/show-my-places/ui/components/my-places-overlay';
  import type { SearchedPlace } from '#features/my-places/abilities/show-my-places/ui/components/searched-places.presenter';
  import MyPlacesSwitch from '#features/my-places/abilities/show-my-places/ui/slots/my-places-switch.slot.svelte';
  import type { Coordinates, PlaceLists, SavedPlace, SharedList } from '#features/my-places/domain/place-lists';
  import type { Shortcuts } from '#features/my-places/domain/shortcuts';
  import type { SentCategory, Transfer } from '#features/my-places/domain/transfer';
  import { offerReload } from '#features/notices/abilities/offer-reload/domain/offer-reload';
  import NoticeCard from '#features/notices/abilities/show-notice/ui/slots/notice.slot.svelte';
  import { tellConnection } from '#features/notices/abilities/tell-connection/domain/tell-connection';
  import type {
    Place as AskedPlace,
    Destination,
    Question
  } from '#features/places/abilities/ask-how-it-was/domain/ask-how-it-was';
  import type {
    Account,
    Correcting,
    Ask as CorrectionAsk
  } from '#features/places/abilities/correct-place/domain/correct-place';
  import type { ParseHours } from '#features/places/abilities/correct-place/domain/read-week';
  import type { Lines } from '#features/places/abilities/correct-place/domain/typed-lines';
  import type { Colour } from '#features/places/abilities/earn-points/domain/colour';
  import type { Kind } from '#features/places/abilities/earn-points/domain/counted';
  import type { Contribution, Earned, Gain } from '#features/places/abilities/earn-points/domain/earn-points';
  import type { Contributions } from '#features/places/abilities/earn-points/domain/my-contributions';
  import type { RatedPlace } from '#features/places/abilities/earn-points/domain/my-reviews';
  import type { ToDo } from '#features/places/abilities/earn-points/domain/to-do-nearby';
  import { type Glance, glanceAtPlace } from '#features/places/abilities/glance-at-place/domain/glance-at-place';
  import { glancedPlaceOf, hoursShownIn } from '#features/places/abilities/glance-at-place/domain/glanced-place';
  import PlaceFreshness from '#features/places/abilities/glance-at-place/ui/slots/place-freshness.slot.svelte';
  import PlaceGlance from '#features/places/abilities/glance-at-place/ui/slots/place-glance.slot.svelte';
  import { savedOpened } from '#features/places/abilities/inspect-point/domain/savable-spot';
  import { spotsTouched } from '#features/places/abilities/inspect-point/domain/spots-touched';
  import { inspectedSpotOverlay } from '#features/places/abilities/inspect-point/ui/components/inspected-spot-overlay';
  import { savableIn, spotCardOf } from '#features/places/abilities/inspect-point/ui/components/spot-card.presenter';
  import SpotCard from '#features/places/abilities/inspect-point/ui/slots/spot-card.slot.svelte';
  import {
    isOutOfArea,
    openedPlaceOf,
    type PlaceSheet,
    placesOpenedAt,
    type SheetPlace
  } from '#features/places/abilities/open-place/domain/open-place';
  import { clipboardCopy } from '#features/places/abilities/open-place/implementation/browser/clipboard';
  import { openPlaceOverlay } from '#features/places/abilities/open-place/ui/components/open-place-overlay';
  import { knownTypeOf } from '#features/places/abilities/open-place/ui/components/place-type.presenter';
  import PlaceSheetCard from '#features/places/abilities/open-place/ui/slots/place-sheet.slot.svelte';
  import type { Reason, Ask as ReportAsk, Reporting } from '#features/places/abilities/report-place/domain/report-place';
  import type { Ask, Reviewing } from '#features/places/abilities/review-place/domain/review-place';
  import type { HoursView } from '#features/places/abilities/show-opening-hours/domain/show-opening-hours';
  import OpeningHours from '#features/places/abilities/show-opening-hours/ui/slots/opening-hours.slot.svelte';
  import OpeningLine from '#features/places/abilities/show-opening-hours/ui/slots/opening-line.slot.svelte';
  import OpeningStatus from '#features/places/abilities/show-opening-hours/ui/slots/opening-status.slot.svelte';
  import { type Photos, showPhotos } from '#features/places/abilities/show-photos/domain/show-photos';
  import PhotoStrip from '#features/places/abilities/show-photos/ui/slots/photo-strip.slot.svelte';
  import { placeDotAt } from '#features/places/abilities/show-places/ui/components/place-dot-at';
  import { placeDotsOverlay } from '#features/places/abilities/show-places/ui/components/place-dots-overlay';
  import { PLACE_DOTS_LAYERS } from '#features/places/abilities/show-places/ui/components/place-dots-style';
  import { photosIn, ratedIn } from '#features/places/abilities/show-reviews/domain/reviews-in';
  import type { ReviewsView } from '#features/places/abilities/show-reviews/domain/show-reviews';
  import { clock } from '#features/places/abilities/show-station/implementation/browser/clock';
  import { stationExitsOverlay } from '#features/places/abilities/show-station/ui/components/station-exits-overlay';
  import StationRow from '#features/places/abilities/show-station/ui/slots/station-row.slot.svelte';
  import StationSections from '#features/places/abilities/show-station/ui/slots/station-sections.slot.svelte';
  import StreetView from '#features/places/abilities/show-street-view/ui/slots/street-view.slot.svelte';
  import { touchedMapOverlay } from '#features/places/abilities/touch-the-map/ui/components/touched-map-overlay';
  import { welcomeVisitor } from '#features/privacy/abilities/welcome-visitor/domain/welcome-visitor';
  import { localAcknowledgement } from '#features/privacy/abilities/welcome-visitor/implementation/browser/local-acknowledgement';
  import WelcomeCard from '#features/privacy/abilities/welcome-visitor/ui/slots/welcome-card.slot.svelte';
  import { addedCategories } from '#features/search/abilities/customise-categories/domain/category-transfers';
  import {
    type CategoryEdit,
    customiseCategories,
    ORIGINAL_CHOICE
  } from '#features/search/abilities/customise-categories/domain/customise-categories';
  import { localCategoryChoice } from '#features/search/abilities/customise-categories/implementation/browser/local-category-choice';
  import CategoriesDoor from '#features/search/abilities/customise-categories/ui/slots/categories-door.slot.svelte';
  import CategoriesEditor from '#features/search/abilities/customise-categories/ui/slots/categories-editor.slot.svelte';
  import { nameZone } from '#features/search/abilities/name-zone/domain/name-zone';
  import { districtOutlineLayers } from '#features/search/abilities/open-district/ui/components/district-outline';
  import DistrictSheetCard from '#features/search/abilities/open-district/ui/slots/district-sheet.slot.svelte';
  import type { SharedLink } from '#features/search/abilities/read-map-link/domain/linked-place';
  import {
    type LinkEntered,
    type OpenedLink,
    readMapLink
  } from '#features/search/abilities/read-map-link/domain/read-map-link';
  import { lazyLinkFinder } from '#features/search/abilities/read-map-link/implementation/lazy/lazy-link-finder';
  import MapLink from '#features/search/abilities/read-map-link/ui/slots/map-link.slot.svelte';
  import { type RecentPlace, recentSearches } from '#features/search/abilities/recent-searches/domain/recent-searches';
  import { localRecents } from '#features/search/abilities/recent-searches/implementation/browser/local-recents';
  import RecentSearches from '#features/search/abilities/recent-searches/ui/slots/recent-searches.slot.svelte';
  import { otherPlacesHidden, placesKept, searchOnMap } from '#features/search/abilities/search-by-type/domain/category-on-map';
  import type { ListChoice } from '#features/search/abilities/search-by-type/domain/list-choice';
  import type { TableFilter } from '#features/search/abilities/search-by-type/domain/list-filters';
  import type { MomentChoice } from '#features/search/abilities/search-by-type/domain/moments';
  import { type Named, namedCategory } from '#features/search/abilities/search-by-type/domain/named-category';
  import { placesFoundAt, zoneFramedAt } from '#features/search/abilities/search-by-type/domain/places-found';
  import { searchByType } from '#features/search/abilities/search-by-type/domain/search-by-type';
  import { searchExamples } from '#features/search/abilities/search-by-type/domain/search-examples';
  import { lazyCategoryWords } from '#features/search/abilities/search-by-type/implementation/lazy/lazy-category-words';
  import { isAsked } from '#features/search/abilities/search-by-type/ui/components/asked.presenter';
  import { categoryPinAt } from '#features/search/abilities/search-by-type/ui/components/category-pin-at';
  import { kindPlacesOverlay } from '#features/search/abilities/search-by-type/ui/components/kind-places-overlay';
  import KindNamed from '#features/search/abilities/search-by-type/ui/slots/kind-named.slot.svelte';
  import KindSearch from '#features/search/abilities/search-by-type/ui/slots/kind-search.slot.svelte';
  import SearchExamples from '#features/search/abilities/search-by-type/ui/slots/search-examples.slot.svelte';
  import { addressesChosenAt } from '#features/search/abilities/search-places/domain/chosen-place';
  import type { Entered } from '#features/search/abilities/search-places/domain/entered-search';
  import { searchPlaces } from '#features/search/abilities/search-places/domain/search-places';
  import SearchPlaces from '#features/search/abilities/search-places/ui/slots/search-places.slot.svelte';
  import { type CategoryKey, MY_PLACES } from '#features/search/domain/categories';
  import { type Found, isPlace } from '#features/search/domain/found';
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import type { ComboboxPanel } from '#libraries/design/combobox.presenter';
  import FootLinks from '#libraries/design/foot-links.svelte';
  import IconButton from '#libraries/design/icon-button.svelte';
  import InstallIcon from '#libraries/design/install-icon.svelte';
  import LocateIcon from '#libraries/design/locate-icon.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import { onlineIn } from '#libraries/network/network';
  import { onceOnline, quietlyWhenOnline, whenOnline } from '#libraries/network/when-online';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import '#libraries/design/tokens.css';
  import { SHARED_FRAGMENT } from '#configuration/share';
  import { isInstalledApp } from '#features/installation/abilities/install-app/implementation/browser/is-installed-app';
  import { receiveShare } from '#features/installation/abilities/receive-share/domain/receive-share';
  import { sharedTextInBrowser } from '#features/installation/abilities/receive-share/implementation/browser/shared-text-in-browser';
  import { addressAtOpening } from '#features/map/abilities/keep-view-in-url/domain/address-at-opening';
  import { lastAddress } from '#features/map/abilities/keep-view-in-url/implementation/browser/last-address';
  import { lastDeparture } from '#features/map/abilities/locate-me/implementation/browser/last-departure';
  import { pageShown } from '#features/places/abilities/show-station/implementation/browser/page-shown';
  import { getLocale, localizeHref } from '#i18n/runtime';
  import { browser, version } from '$app/env';
  import { replaceState } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page, updated } from '$app/state';
  import type { PageProps } from './$types';

  const loadGuidance = onceOnline(() => import('#features/directions/abilities/find-route/ui/slots/guidance.slot.svelte'));

  const loadDirectionsFields = onceOnline(
    () => import('#features/directions/abilities/find-route/ui/slots/directions-fields.slot.svelte')
  );

  const loadContributionsLine = onceOnline(
    () => import('#features/places/abilities/earn-points/ui/slots/contributions-line.slot.svelte')
  );

  const loadMyReviews = onceOnline(() => import('#features/places/abilities/earn-points/ui/slots/my-reviews.slot.svelte'));

  const loadMyContributions = onceOnline(
    () => import('#features/places/abilities/earn-points/ui/slots/my-contributions.slot.svelte')
  );

  const loadHoursButton = onceOnline(
    () => import('#features/places/abilities/correct-place/ui/slots/hours-button.slot.svelte')
  );

  const loadReviewsLink = onceOnline(() => import('#features/places/abilities/show-reviews/ui/slots/reviews-link.slot.svelte'));

  const loadCorrectButton = onceOnline(
    () => import('#features/places/abilities/correct-place/ui/slots/correct-button.slot.svelte')
  );

  const loadCorrections = onceOnline(() =>
    Promise.all([
      import('#features/places/abilities/correct-place/ui/slots/correct-footer.slot.svelte'),
      import('#features/places/abilities/correct-place/ui/slots/correction-window.slot.svelte'),
      import('#features/places/abilities/report-place/ui/slots/report-window.slot.svelte')
    ])
  );

  const loadPointsGain = onceOnline(() => import('#features/places/abilities/earn-points/ui/slots/points-gain.slot.svelte'));

  const loadReportReminder = onceOnline(
    () => import('#features/places/abilities/report-place/ui/slots/report-reminder.slot.svelte')
  );

  const loadNearbyReview = onceOnline(
    () => import('#features/places/abilities/show-reviews/ui/slots/nearby-review.slot.svelte')
  );

  const loadReviewsSection = onceOnline(() =>
    Promise.all([
      import('#features/places/abilities/show-reviews/ui/slots/reviews.slot.svelte'),
      import('#features/places/abilities/review-place/ui/slots/review-window.slot.svelte')
    ])
  );

  const loadLevelWindow = onceOnline(() => import('#features/places/abilities/earn-points/ui/slots/level-window.slot.svelte'));

  const loadDirectionsButton = onceOnline(
    () => import('#features/directions/abilities/suggest-mode/ui/slots/directions-button.slot.svelte')
  );

  const loadUpdateBanner = onceOnline(
    () => import('#features/updates/abilities/update-app/ui/slots/update-banner.slot.svelte')
  );

  const loadInstallReminder = onceOnline(
    () => import('#features/installation/abilities/remind-to-install/ui/slots/install-reminder.slot.svelte')
  );

  const loadHowWasIt = onceOnline(() => import('#features/places/abilities/ask-how-it-was/ui/slots/how-was-it.slot.svelte'));

  const loadBikeLegend = onceOnline(() => import('#features/map/abilities/show-bike-lanes/ui/slots/bike-legend.slot.svelte'));

  const loadCompassIcon = onceOnline(() => import('#libraries/design/compass-icon.svelte'));

  const loadInstallSteps = onceOnline(() =>
    Promise.all([
      import('#features/installation/abilities/install-app/ui/slots/install-steps.slot.svelte'),
      import('#features/installation/abilities/install-app/implementation/browser/this-browser')
    ])
  );

  const { data }: PageProps = $props();

  const { local, session } = untrack(() => data.storages);

  const replaceUrl = (url: string): Promise<void> => Promise.resolve(replaceState(url, page.state));

  const layers = $derived(data.layers);

  const myPlacesShown = $derived(layers.myPlacesShown);

  const scene: Observable<MapScene<StyleSpecification>> = $derived(
    browser
      ? showMap({
          loadBasemap: openFreeMapBasemap(
            { origin: location.origin, basePath: resolve('/') },
            data.theme.colourScheme.pipe(map((scheme) => basemapPalettes[scheme])),
            layers.satelliteImagery
          )
        })(viewInUrl({ readFragment: locationFragment(location) })())
      : NEVER
  );

  const basemap = mapLibreBasemapEvents(openMapTilesId);

  const orientation = mapLibreOrientation();

  const compassPresses = new Subject<void>();

  const norths = new Subject<void>();

  const pressCompass = (): void => {
    norths.next();
    compassPresses.next();
  };

  const connection = browser ? tellConnection({ online: () => onlineIn(globalThis) })() : NEVER;

  const FOCUS_WAIT_MILLIS = 2000;

  const CONNECTION_TEXTS = { lost: m.connection_lost, restored: m.connection_restored } as const;

  $effect(() => {
    const subscription = connection.subscribe((told) => data.notices.tell({ text: CONNECTION_TEXTS[told]() }));
    return (): void => subscription.unsubscribe();
  });

  const now = (): number => Date.now();

  const locateRequests = new Subject<void>();

  const views = new ReplaySubject<MapMove>(1);

  const movesFromNow = new Subject<MapMove>();

  const openings = new ReplaySubject<OpeningView>(1);

  const sheetOpened = (): Observable<unknown> =>
    data.spots.sheetOpen.pipe(
      pairwise(),
      filter(([before, after]) => !before && after)
    );

  const pageLeft = (): Observable<unknown> =>
    browser ? fromEvent(document, 'visibilitychange').pipe(filter(() => document.hidden)) : NEVER;

  const located = locateMe({ locate: () => inMemoryLocate(data.position)(), heading: fakeHeading })({
    requests: locateRequests.pipe(
      withLatestFrom(
        views.pipe(
          map(({ zoom }) => zoom),
          startWith(0)
        )
      ),
      map(([, zoom]) => zoom)
    ),
    norths,
    interruptions: defer(() =>
      merge(stopsByVisitor(views), sheetOpened(), entries, kindChoices, pageLeft(), guidanceAsked.pipe(filter(Boolean)))
    ),
    openings
  });

  const locateMeNow = (): void => locateRequests.next();

  const openingNoticeTexts = {
    'position-stays-on-device': m.locate_me_position_stays_on_device,
    'tap-to-locate': m.locate_me_tap_to_locate
  } as const;

  const toldAtOpening = ({ notice }: Opening): void => {
    if (notice !== undefined) {
      data.notices.tell({ text: openingNoticeTexts[notice]() });
      data.openingNotices[notice].keep(true);
    }
  };

  const sharedText = sharedTextInBrowser(globalThis, SHARED_FRAGMENT);

  const textArrived = sharedText.sharedText() !== undefined;

  const installed = browser && isInstalledApp(globalThis);

  const addressWritten = lastAddress(local);

  const departure = lastDeparture(session, now);

  const findVisitor = {
    readPermission: allowedPermission,
    locate: (): Observable<LocateResult> => inMemoryLocate(data.position)()
  };

  const anythingOpen = defer(() => data.closing.anythingOpen);

  const mapTouches = new Subject<unknown>();

  const mapTaken = installed
    ? merge(stopsByVisitor(movesFromNow), mapTouches, anythingOpen.pipe(filter(Boolean)))
    : stopsByVisitor(views);

  const openingOnVisitor = browser
    ? locateAtOpening({
        ...findVisitor,
        toldBefore: (notice) => data.openingNotices[notice].kept(),
        absence: departure.absence
      })({
        address: addressAtOpening({ fragment: location.hash.slice(1), written: addressWritten.written() }),
        installed,
        moves: mapTaken
      }).pipe(
        tap(toldAtOpening),
        map(({ view }) => view),
        filter((view) => view !== undefined),
        tap((view) => openings.next(view))
      )
    : NEVER;

  const openingView = textArrived
    ? defer(() => mapLink.received).pipe(
        take(1),
        filter(({ kind }) => kind !== 'opened'),
        switchMap(() => openingOnVisitor)
      )
    : openingOnVisitor;

  const returnToVisitor = browser
    ? centreOnReturn({ ...findVisitor, now, keepDeparture: departure.keepDeparture })({
        installed,
        seen: pageShown(document),
        open: anythingOpen,
        moves: mapTaken
      }).pipe(tap((view) => openings.next(view)))
    : NEVER;

  const position = locatedPosition(located);

  const zooms = new Subject<ZoomStep>();

  const zoomBy = (step: ZoomStep): void => zooms.next(step);

  const searchWakes = new ReplaySubject<void>(1);

  const searchQueries = new ReplaySubject<string>(1);

  const chosenPlaces = new Subject<RecentPlace>();

  const clearedRecents = new Subject<void>();

  const restoredRecents = new Subject<void>();

  const searchInputs = { wake: searchWakes, query: searchQueries };

  const entries = new Subject<string>();

  const linkEntries = new Subject<string>();

  const textsReceived = new ReplaySubject<string>(1);

  const textsTyped = new Subject<string>();

  const spotsReached = new Subject<FramedView['at']>();

  const viewsShared = new Subject<FramedView>();

  const basemapChoices = new Subject<Basemap>();

  const chooseBasemap = (chosen: Basemap): void => {
    layers.basemap.keep(chosen);
    basemapChoices.next(chosen);
  };

  const bikeLanes = $derived(layers.bikeLanesIn(views));

  const bikeStationsDrawn = $derived(
    bikeLanes.palette.pipe(
      map((palette) => (palette === undefined ? undefined : 'drawn')),
      distinctUntilChanged()
    )
  );

  const bikeStationsTouched = new Subject<string>();

  const bikeStations = $derived(layers.bikeStationsIn(views, bikeStationsTouched));

  const tellBikeStation = async (touched: TouchedStation): Promise<void> => {
    const { bikeStationTold } = await whenOnline(
      () => import('#features/map/abilities/show-bike-stations/ui/components/bike-station-told.presenter')
    );
    const { text, open, url } = bikeStationTold(touched);
    data.notices.tell({ text, action: { label: open, run: (): unknown => window.open(url, '_blank', 'noopener') } });
  };

  const transitLinesChosen = $derived(
    chooseTransitLines({ linesOnMap: () => layers.transitLinesOnMap })({
      chosen: basemapChoices.pipe(map((chosen) => chosen === 'transit')),
      view: views
    })
  );

  const mapLink = readMapLink({ loadLinkFinder: lazyLinkFinder(() => data.search.loadPlaces()) })({
    query: searchQueries,
    entered: linkEntries,
    received: textsReceived
  });

  const kindChoices = new Subject<ListChoice | undefined>();

  const kindMoments = new Subject<MomentChoice | undefined>();

  const kindFilters = new Subject<TableFilter>();

  const kindApart = new Subject<boolean>();

  const kindSearch = $derived(
    searchByType({ ...data.search, openingsAt: data.hours.list.openingsAt })({
      chosen: kindChoices,
      mapView: views,
      stops: stopsByVisitor(views),
      position,
      moments: kindMoments,
      toggled: kindFilters,
      apartShown: kindApart,
      clock: data.hours.list.clock
    })
  );

  const listedStatuses = $derived(data.hours.list.statuses(kindSearch));

  const CATEGORIES_EDITOR = 'categories-editor';

  const categoryEdits = new Subject<CategoryEdit>();

  const categoryChoice = browser
    ? customiseCategories(localCategoryChoice(local))({ edits: categoryEdits })
    : of(ORIGINAL_CHOICE);

  const categoriesEditorOpen = new BehaviorSubject(false);

  const categoriesEditorClosing = $derived(data.closing.of('categories editor'));

  const categoriesEditor = $derived({
    onToggle: (open: boolean): void => {
      categoriesEditorClosing.onToggle(open);
      categoriesEditorOpen.next(open);
    },
    closings: categoriesEditorClosing.closings
  });

  const editCategories = (edit: CategoryEdit): void => categoryEdits.next(edit);

  const tellCategoriesChanged = (text: string): void =>
    data.notices.tell({ text, action: { label: m.notice_undo(), run: () => categoryEdits.next({ kind: 'undone' }) } });

  const addCategory = (category: CategoryKey, name: string): void => {
    categoryEdits.next({ kind: 'shown', category, shown: true });
    data.notices.tell({ text: m.customise_categories_added({ nom: name }) });
  };

  const SAVE_WINDOW = 'save-window';

  const REVIEW_WINDOW = 'review-window';

  const CORRECTION_WINDOW = 'correction-window';

  const REPORT_WINDOW = 'report-window';

  const LEVEL_WINDOW = 'level-window';

  const listEdits = new Subject<ListEdit>();

  type ShownLists = {
    readonly lists: PlaceLists;
    readonly inUse: readonly ListInUse[];
    readonly undoable?: true;
    readonly told?: ToldNotice;
  };

  const shownLists: Observable<ShownLists> = browser
    ? defer(async () => {
        const [{ savePlace }, { listsElsewhere, localLists }, { dayOf }, { favouritesName, sharedName, toldNotice }] =
          await Promise.all([
            whenOnline(() => import('#features/my-places/abilities/save-place/domain/save-place')),
            whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/local-lists')),
            whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/device-day')),
            whenOnline(() => import('#features/my-places/abilities/save-place/ui/components/list-names.presenter'))
          ]);
        const ports = {
          ...localLists(local),
          favouritesName: favouritesName(),
          sharedName,
          today: () => dayOf(new Date())
        };
        return savePlace(ports)({ edits: listEdits, elsewhere: listsElsewhere(globalThis) }).pipe(
          map(
            ({ lists, inUse, told, ...undoing }): ShownLists =>
              told === undefined ? { lists, inUse, ...undoing } : { lists, inUse, ...undoing, told: toldNotice(told) }
          )
        );
      }).pipe(
        switchMap((lists) => lists),
        shareReplay({ bufferSize: 1, refCount: true })
      )
    : of({ lists: [], inUse: [] });

  const placeLists: Observable<PlaceLists> = shownLists.pipe(map(({ lists }) => lists));

  const editLists = (edit: ListEdit): void => listEdits.next(edit);

  const listsFramed = new Subject<readonly [Coordinates, ...Coordinates[]]>();

  const SHORTCUT_WINDOW = 'shortcut-window';

  const shortcutEdits = new Subject<ShortcutEdit>();

  const shortcutWindows = new Subject<WindowMode>();

  const searchFocusings = new Subject<void>();

  const NO_SHORTCUTS: ShownShortcuts = { shortcuts: { own: [] }, waiting: false, named: () => [] };

  const shownShortcuts: Observable<ShownShortcuts> = browser
    ? defer(async () => {
        const [{ keepShortcuts }, { localShortcuts, shortcutsElsewhere }, { shownShortcuts: shownOf }] = await Promise.all([
          whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/domain/keep-shortcuts')),
          whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/implementation/browser/local-shortcuts')),
          whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/ui/components/shortcuts.presenter'))
        ]);
        return keepShortcuts(localShortcuts(local))({
          edits: shortcutEdits,
          elsewhere: shortcutsElsewhere(globalThis)
        }).pipe(map(shownOf));
      }).pipe(
        switchMap((shortcuts) => shortcuts),
        shareReplay({ bufferSize: 1, refCount: true })
      )
    : of(NO_SHORTCUTS);

  const keptShortcuts: Observable<Shortcuts> = shownShortcuts.pipe(map(({ shortcuts }) => shortcuts));

  const shortcutsNamedFor: Observable<(place: SavedPlace) => readonly string[]> = shownShortcuts.pipe(
    map(({ named }) => named)
  );

  const shortcutWaiting = new BehaviorSubject(false);

  const shortcutChosen = new Subject<void>();

  const editShortcuts = (edit: ShortcutEdit): void => {
    shortcutEdits.next(edit);
    if (edit.kind === 'asked') {
      closeMyPlaces();
      searchFocusings.next();
    }
  };

  const tellShortcuts = ({ waiting, told }: ShownShortcuts): void => {
    shortcutWaiting.next(waiting);
    tellUndoable(told, shortcutEdits, shownShortcuts);
  };

  const openSavedThen = (reached: (spot: TripPoint) => void): ((saved: SavedPlace) => void) =>
    savedOpened<SavedPlace>({
      inspect: (spot) => {
        data.spots.inspect(spot);
        reached(spot);
      },
      locate: (address) => {
        data.spots.locate(address);
        reached(address.spot);
      },
      share: (shared) => {
        data.spots.share(shared);
        reached(shared.spot);
      },
      place: (known) => data.places.open({ id: known.id, from: 'map', known })
    });

  const openSaved = openSavedThen((spot) => spotsReached.next(spot));

  const openOnMap = (id: string): void => {
    const { known } = savedAs($myPlacesOnMap, id);
    if (known === undefined) {
      data.places.open({ id, from: 'map' });
    } else {
      openSaved(known);
    }
  };

  const openWithoutFlying = openSavedThen(() => undefined);

  const openShortcut = (place: SavedPlace): void => {
    openWithoutFlying(place);
    goBySuggestion(place.name, place.coordinates);
  };

  const searchOpened = (open: boolean): void => {
    data.closing.of('search').onToggle(open);
    if (!open) {
      shortcutEdits.next({ kind: 'abandoned' });
    }
  };

  const searchFocused: Observable<void> = searchFocusings.pipe(delay(0));

  const windowRequests: Observable<WindowMode> = shortcutWindows.pipe(delay(0));

  const openShortcutWindow = (mode: WindowMode): void => shortcutWindows.next(mode);

  const openPlaceId: Observable<string | undefined> = $derived(
    data.places.sheet.pipe(map((sheet) => openedPlaceOf(sheet)?.id))
  );

  const listsAtStart = browser && listsKept(local);

  const fragmentAtStart = browser ? location.hash.slice(1) : '';

  const listLinked = holdsLink(fragmentAtStart);

  const pasted: Observable<Pasted> = browser
    ? pastedInUrl({
        readPasted: pastedFragments(globalThis, location),
        opensElsewhere: (fragment) => tripOfFragment(fragment) !== undefined
      })().pipe(share())
    : NEVER;

  const listsPasted: Observable<string> = pasted.pipe(
    map(({ fragment }) => fragment),
    filter(holdsLink)
  );

  const listsReceived = new BehaviorSubject<SharedList | undefined>(undefined);

  const transferReceived = new BehaviorSubject<TransferShown | undefined>(undefined);

  const linkFollowed = new BehaviorSubject(fragmentAtStart);

  const addressesPasted = new Subject<void>();

  const pastedViews = new Subject<MapView>();

  const listLinkKept = new BehaviorSubject(listLinked);

  const listOpenings = new Subject<string>();

  const myPlacesWanted: Observable<unknown> = listsAtStart || listLinked ? of(true) : merge(listEdits, listsPasted);

  const myPlacesOnMap: Observable<readonly MyPlace[]> = $derived(
    myPlacesWanted.pipe(
      take(1),
      switchMap(() => whenOnline(() => import('#features/my-places/abilities/show-my-places/domain/show-my-places'))),
      switchMap(({ showMyPlaces }) =>
        showMyPlaces({
          lists: placeLists,
          shown: combineLatest([layers.myPlacesShown, directing]).pipe(map(([shown, covered]) => shown && !covered)),
          listed: placesKept(kindSearch),
          received: listsReceived
        })
      ),
      startWith([]),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const myPlacesLoaded: Observable<readonly SearchedPlace[]> = myPlacesWanted.pipe(
    take(1),
    switchMap(() =>
      whenOnline(() => import('#features/my-places/abilities/show-my-places/ui/components/searched-places.presenter'))
    ),
    switchMap(({ searchedPlaces }) => searchedPlaces(placeLists)),
    catchError(() => of([]))
  );

  const myPlacesSearched: Observable<readonly SearchedPlace[]> = listsAtStart
    ? myPlacesLoaded
    : myPlacesLoaded.pipe(startWith([]));

  const myPlacesOpen = new BehaviorSubject(false);

  const myPlacesLists: Observable<readonly ListInUse[]> = myPlacesOpen.pipe(
    filter(Boolean),
    take(1),
    switchMap(() => shownLists),
    map(({ inUse }) => inUse)
  );

  const toggleMyPlaces = (): void => {
    kindChoices.next(undefined);
    myPlacesOpen.next(!myPlacesOpen.getValue());
  };

  const openMyPlaces = (): void => {
    kindChoices.next(undefined);
    myPlacesOpen.next(true);
  };

  const closeMyPlaces = (): void => myPlacesOpen.next(false);

  const listLeft = (): void => {
    listsReceived.next(undefined);
    transferReceived.next(undefined);
    listLinkKept.next(false);
  };

  const listLinks = defer(async () => {
    const [
      { shareList: listShared, receiveLink },
      { transferPlaces },
      { linkRead, writtenLink },
      { transferRead, writtenTransfer },
      { incompleteText, favouritesName },
      { takenText }
    ] = await Promise.all([
      whenOnline(() => import('#features/my-places/abilities/share-list/domain/share-list')),
      whenOnline(() => import('#features/my-places/abilities/share-list/domain/transfer-places')),
      whenOnline(() => import('#features/my-places/abilities/share-list/implementation/browser/list-link')),
      whenOnline(() => import('#features/my-places/abilities/share-list/implementation/browser/transfer-link')),
      whenOnline(() => import('#features/my-places/abilities/share-list/ui/components/list-link.presenter')),
      whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/ui/components/taken-shortcuts.presenter'))
    ]);
    return {
      sharedLink: (list: SharedList) =>
        listShared({ knownPlaces: data.search.loadPlaces, writeLink: writtenLink(location.href) })(of(list)),
      transferLink: (kept: Observable<Kept>) =>
        transferPlaces({
          knownPlaces: data.search.loadPlaces,
          writeTransfer: writtenTransfer(location.href),
          favouritesName: favouritesName()
        })(kept),
      received: (fragment: string) =>
        receiveLink({
          knownPlaces: data.search.loadPlaces,
          readLink: linkRead(fragment),
          readTransfer: transferRead(fragment)
        })(),
      incompleteText,
      takenText
    };
  });

  const shareList = ({ list, title, copied }: ListShared): void => {
    listLinks
      .pipe(switchMap(({ sharedLink }) => sharedLink(list)))
      .subscribe((url) => data.links.shareList({ title, url }, copied));
  };

  const keptNow: Observable<Kept> = combineLatest({
    lists: placeLists,
    shortcuts: keptShortcuts,
    categories: categoryChoice.pipe(map(addedCategories))
  }).pipe(take(1));

  const withCategories = (shown: TransferShown, sent: readonly SentCategory[]): Observable<TransferShown> =>
    combineLatest([
      categoryChoice.pipe(take(1)),
      whenOnline(() => import('#features/search/abilities/customise-categories/ui/components/received-categories.presenter'))
    ]).pipe(
      map(([choice, { receivedCategoriesText }]) => ({ ...shown, categories: receivedCategoriesText(choice, sent) })),
      catchError(() => EMPTY),
      startWith(shown)
    );

  const transferShown = transferReceived.pipe(
    switchMap((shown) =>
      shown?.transfer.categories === undefined ? of(shown) : withCategories(shown, shown.transfer.categories)
    ),
    shareReplay(1)
  );

  const transferLink = (): Observable<string | undefined> =>
    keptNow.pipe(switchMap((kept) => listLinks.pipe(switchMap(({ transferLink: linked }) => linked(of(kept))))));

  const sendTransfer = ({ title, url, copied }: TransferSent): void => data.links.shareList({ title, url }, copied);

  const backups = defer(async () => {
    const [{ backUpPlaces, holdsPlaces, restoreBackup }, adapters, { dayOf }, { favouritesName }, presenters, { takenText }] =
      await Promise.all([
        whenOnline(() => import('#features/my-places/abilities/share-list/domain/back-up-places')),
        whenOnline(() => import('#features/my-places/abilities/share-list/implementation/browser/backup-file')),
        whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/device-day')),
        whenOnline(() => import('#features/my-places/abilities/share-list/ui/components/list-link.presenter')),
        whenOnline(() => import('#features/my-places/abilities/save-place/ui/components/backup.presenter')),
        whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/ui/components/taken-shortcuts.presenter'))
      ]);
    return {
      ...adapters,
      ...presenters,
      holdsPlaces,
      takenText,
      today: (): string => dayOf(new Date()),
      backedUp: backUpPlaces({
        writeBackup: adapters.writtenBackup,
        lock: adapters.passwordLock,
        favouritesName: favouritesName()
      }),
      restored: restoreBackup({
        knownPlaces: data.search.loadPlaces,
        readBackup: adapters.backupRead,
        unlock: adapters.passwordUnlock
      })
    };
  }).pipe(shareReplay(1));

  const backupDays = new Subject<string | undefined>();

  const backup = {
    last: backups.pipe(
      switchMap(({ lastBackupRead, lastBackupText, today }) =>
        backupDays.pipe(
          startWith(lastBackupRead(local)),
          map((day) => lastBackupText(day, today()))
        )
      )
    ),
    holdsPlaces: (): Observable<boolean> =>
      keptNow.pipe(switchMap((kept) => backups.pipe(map(({ holdsPlaces }) => holdsPlaces(kept))))),
    backUp: (password: string | undefined): Observable<File | undefined> =>
      combineLatest([keptNow, backups]).pipe(
        switchMap(([kept, { backedUp, today, backupFileName }]) => {
          const date = today();
          return backedUp(of({ kept, date, password })).pipe(
            map((content) =>
              content === undefined ? undefined : new File([content], backupFileName(date), { type: 'application/json' })
            )
          );
        })
      ),
    share: (file: File): Observable<'shared' | 'cancelled' | 'refused'> =>
      backups.pipe(switchMap(({ fileSharing, backupTitle }) => fileSharing(navigator)(file, backupTitle()))),
    onSaved: (): void => {
      backups.subscribe(({ lastBackupKept, today, backupMadeText }) => {
        lastBackupKept(local, today());
        backupDays.next(today());
        data.notices.tell({ text: backupMadeText() });
      });
    },
    restore: (chosen: BackupChosen): Observable<Restored['kind']> =>
      combineLatest([backups, keptShortcuts.pipe(take(1))]).pipe(
        switchMap(([{ restored, restoredTold, takenText }, shortcuts]) =>
          restored(of(chosen)).pipe(
            tap((answer) => {
              if (answer.kind === 'restored') {
                shownReceived({
                  transfer: answer.transfer,
                  shortcuts: takenText(shortcuts, answer.transfer.shortcuts),
                  ...restoredTold(answer)
                });
              }
            })
          )
        ),
        map(({ kind }) => kind)
      )
  };

  const imports = defer(async () => {
    const [{ importPlaces }, { takeoutFiles, takeoutRead }, presenters, { takenText }] = await Promise.all([
      whenOnline(() => import('#features/my-places/abilities/import-places/domain/import-places')),
      whenOnline(() => import('#features/my-places/abilities/import-places/implementation/browser/takeout-archive')),
      whenOnline(() => import('#features/my-places/abilities/import-places/ui/components/google-import.presenter')),
      whenOnline(() => import('#features/my-places/abilities/keep-shortcuts/ui/components/taken-shortcuts.presenter'))
    ]);
    return {
      ...presenters,
      takenText,
      takeoutFiles,
      imported: importPlaces({
        knownPlaces: data.search.loadPlaces,
        readTakeout: takeoutRead,
        starredName: presenters.starredName()
      })
    };
  }).pipe(shareReplay(1));

  const importPlaces = (files: readonly File[]): Observable<Imported['kind']> =>
    combineLatest([imports, keptShortcuts.pipe(take(1))]).pipe(
      switchMap(([{ imported, importTold, importedFromText, takenText, takeoutFiles }, shortcuts]) =>
        imported(of({ size: files.reduce((total, { size }) => total + size, 0), files: () => takeoutFiles(files) })).pipe(
          tap((answer) => {
            if (answer.kind === 'imported') {
              shownReceived({
                transfer: answer.transfer,
                shortcuts: takenText(shortcuts, answer.transfer.shortcuts),
                from: importedFromText(),
                told: importTold(answer)
              });
            }
          })
        )
      ),
      map(({ kind }) => kind)
    );

  const shownReceived = (shown: SharedList | TransferShown): void => {
    if ('transfer' in shown) {
      transferReceived.next(shown);
    } else {
      listsReceived.next(shown);
    }
    openMyPlaces();
  };

  const closeEverything = (): void => {
    data.spots.closeSheets();
    closeDirections();
    data.closing.closeAll();
    kindChoices.next(undefined);
    closeMyPlaces();
  };

  const askForTrip = (trip: Trip | undefined): void => {
    if (trip !== undefined) {
      tripRequests.next({ trip, mode: undefined });
    }
  };

  const openPasted = ({ fragment, link }: Pasted): void => {
    linkFollowed.next(fragment);
    listLinkKept.next(false);
    data.links.follow(link);
    askForTrip(tripOfFragment(fragment));
  };

  const showPasted = (link: Pasted): void => {
    if (link.opens) {
      closeEverything();
    }
    if (link.view !== undefined) {
      pastedViews.next(link.view);
    }
    if (link.opens) {
      openPasted(link);
    }
  };

  const followPasted = (link: Pasted): void => {
    replaceUrl(`#${link.fragment}`);
    showPasted(link);
    if (!holdsLink(link.fragment)) {
      addressesPasted.next();
    }
  };

  type ListLinked = { readonly fragment: string; readonly makeRoom: () => void };

  const leaveForList = (): void => {
    closeEverything();
    data.links.follow(undefined);
  };

  const leaveRefusedList = (): void => {
    if (listsReceived.value === undefined && transferReceived.value === undefined) {
      listLinkKept.next(false);
    }
    addressesPasted.next();
  };

  const followList = (fragment: string, shown: SharedList | TransferShown): void => {
    linkFollowed.next(fragment);
    listLinkKept.next(true);
    addressesPasted.next();
    shownReceived(shown);
  };

  const listReceived = ({ fragment, makeRoom }: ListLinked): Observable<unknown> =>
    listLinks.pipe(
      switchMap(({ received, incompleteText, takenText }) =>
        received(fragment).pipe(
          switchMap((reception) =>
            keptShortcuts.pipe(
              take(1),
              map((shortcuts) => ({
                reception,
                incompleteText,
                taken: (sent: Transfer) => takenText(shortcuts, sent.shortcuts)
              }))
            )
          )
        )
      ),
      tap(({ reception, incompleteText, taken }) => {
        if (reception.kind === 'received' || reception.kind === 'transferred') {
          makeRoom();
          followList(
            fragment,
            reception.kind === 'received'
              ? reception.list
              : { transfer: reception.transfer, shortcuts: taken(reception.transfer) }
          );
          return;
        }
        leaveRefusedList();
        if (reception.kind === 'incomplete') {
          data.notices.tell({ text: incompleteText(reception.link) });
        }
      })
    );

  const listReceptions: Observable<unknown> = pasted.pipe(
    filter(({ opens, fragment }) => opens || holdsLink(fragment)),
    map(({ fragment }): ListLinked => ({ fragment, makeRoom: leaveForList })),
    startWith<ListLinked>({ fragment: fragmentAtStart, makeRoom: () => undefined }),
    switchMap((linked) => (holdsLink(linked.fragment) ? listReceived(linked) : EMPTY))
  );

  const tellUndoable = (
    told: ToldNotice | undefined,
    edits: { readonly next: (edit: { readonly kind: 'undone' }) => void },
    shown: Observable<{ readonly undoable?: true }>
  ): void => {
    if (told !== undefined) {
      data.notices.tell(
        told.undoable
          ? {
              text: told.text,
              action: {
                label: m.notice_undo(),
                run: () => edits.next({ kind: 'undone' }),
                outdated: shown.pipe(filter(({ undoable }) => undoable !== true))
              }
            }
          : { text: told.text }
      );
    }
  };

  const tellSaved = ({ told }: ShownLists): void => {
    tellUndoable(told, listEdits, shownLists);
    if (told?.opens !== undefined) {
      listLeft();
      listOpenings.next(told.opens);
    }
    if (told?.joined) {
      const sent = transferReceived.value?.transfer;
      shortcutEdits.next({ kind: 'transferred', shortcuts: sent?.shortcuts ?? { own: [] } });
      if (sent?.categories !== undefined) {
        categoryEdits.next({ kind: 'received', categories: sent.categories });
      }
      listLeft();
    }
  };

  const whereFinder = defer(() => data.search.loadWhereFinder()).pipe(shareReplay(1));

  const zoneNamed = nameZone({ loadWhereFinder: () => whereFinder })(searchInputs);

  const kindNamed = namedCategory({ loadCategoryFinder: lazyCategoryWords })({
    ...searchInputs,
    choice: categoryChoice,
    where: zoneNamed,
    clock: defer(() => data.hours.list.clock)
  });

  const categoryNamed = combineLatest([kindNamed, mapLink.link]).pipe(
    map(([named, link]) => named !== undefined || link !== undefined)
  );

  const placeSearch = $derived(
    searchPlaces(data.search)({
      ...searchInputs,
      mapView: views,
      entered: entries,
      category: kindNamed.pipe(map((named) => named?.category)),
      where: zoneNamed,
      saved: myPlacesSearched
    })
  );

  const enter = (text: string): void => linkEntries.next(text);

  const chooseKind = (category?: CategoryKey): void => kindChoices.next(category);

  const chooseNamed = (named: Named | undefined): void => {
    if (named?.category === MY_PLACES) {
      openMyPlaces();
      return;
    }
    if (named !== undefined && ('zone' in named || isAsked(named))) {
      kindChoices.next(named);
      return;
    }
    chooseKind(named?.category);
    if (named !== undefined && 'unknown' in named) {
      data.notices.tell({ text: m.search_by_type_not_found({ lieu: named.unknown }) });
    }
  };

  const wakeSearch = (): void => {
    searchWakes.next();
    chooseKind();
  };

  const searchFor = (query: string): void => searchQueries.next(query);

  const choosePlace =
    (from: 'search' | 'kind list') =>
    (place: RecentPlace): void => {
      if (from === 'search' && shortcutWaiting.getValue()) {
        shortcutEdits.next({ kind: 'chosen', place });
        shortcutChosen.next();
        return;
      }
      chosenPlaces.next(place);
      data.openChosen(place, from);
      if (from === 'search') {
        chooseKind();
      }
    };

  const openLink = (link: OpenedLink): void => {
    if (link.kind === 'place') {
      choosePlace('search')(link.place);
    } else if (link.kind === 'pin') {
      data.spots.share({ spot: link.at, ...(link.name === undefined ? {} : { name: link.name }) });
      spotsReached.next(link.at);
    } else {
      viewsShared.next(link);
    }
  };

  const chooseLink =
    ({ settle, type }: ComboboxPanel) =>
    (link: SharedLink): void => {
      if (link.kind === 'name') {
        type(link.name);
      } else if (link.kind !== 'short') {
        settle(link.kind === 'place' ? link.place.name : '');
        openLink(link);
      }
    };

  const actOnLink = (entered: LinkEntered): void => {
    if (entered.kind === 'searched') {
      entries.next(entered.text);
    } else if (entered.kind === 'opened') {
      openLink(entered.link);
    }
  };

  const actOnReceived = ([read, text]: readonly [LinkEntered, string]): void => {
    if (read.kind === 'opened') {
      openLink(read.link);
    } else {
      textsTyped.next(read.kind === 'short' ? text : read.text);
    }
  };

  const sharedToTheApp = receiveShare(sharedText);

  const linkEntered = mapLink.entered.pipe(share());

  const actOn = (entered: Entered): void => {
    if (entered.kind === 'category') {
      kindNamed.pipe(take(1)).subscribe(chooseNamed);
    } else if (entered.kind === 'opened') {
      choosePlace('search')(entered.found);
    } else {
      const { query: name, places, from } = entered;
      kindChoices.next({ name, places, ...(from === undefined ? {} : { from }) });
    }
  };

  const recents = browser
    ? recentSearches(localRecents(local))({ chosen: chosenPlaces, cleared: clearedRecents, restored: restoredRecents })
    : of([]);

  const chooseRecent =
    ({ settle }: ComboboxPanel) =>
    (recent: RecentPlace): void => {
      settle(recent.name);
      choosePlace('search')(recent);
    };

  const examples = searchExamples({ loadCategoryFinder: lazyCategoryWords, loadWhereFinder: () => whereFinder })([
    m.search_examples_restaurant(),
    m.search_examples_bakery(),
    m.search_examples_metro()
  ])({
    wake: searchWakes,
    choice: categoryChoice,
    recentsKept: recents.pipe(map((kept) => kept.length > 0))
  });

  const clearRecents =
    ({ focusField }: ComboboxPanel) =>
    (): void => {
      focusField();
      clearedRecents.next();
      data.notices.tell({
        text: m.recent_searches_cleared(),
        action: { label: m.notice_undo(), run: () => restoredRecents.next() }
      });
    };

  const tripInPage = tripOfFragment(fragmentAtStart);

  const tripRequests = new BehaviorSubject<TripAsked | undefined>(
    tripInPage === undefined ? undefined : { trip: tripInPage, mode: undefined }
  );

  const endChoices = new Subject<ChosenEnd>();

  const tripSwaps = new Subject<void>();

  const modeChoices = new Subject<Mode>();

  const bikeChoices = new Subject<Bike>();

  const lineKindChoices = new Subject<LineKind>();

  const routeRanks = new Subject<number>();

  const proposalDetails = new Subject<number | undefined>();

  const departureChoices = new Subject<number>();

  const stepFrames = new Subject<number | undefined>();

  const tripTimes = new Subject<TripTime | undefined>();

  const stopRemovals = new Subject<void>();

  const modeRetries = new Subject<Mode>();

  const guidanceAsked = new Subject<boolean>();

  const guidancePasses = new Subject<number>();

  const guidanceDeviations = new Subject<void>();

  const guidanceReroutes = new Subject<void>();

  const guidanceFollows = new Subject<Follow>();

  const guidanceRecentres = new Subject<void>();

  const guidanceDrifts = new BehaviorSubject<boolean>(false);

  const voiceToggles = new Subject<boolean>();

  const fieldEdits = new BehaviorSubject<Field | undefined>(undefined);

  const fieldOpenings = new Subject<boolean>();

  const isFocusLost = (): boolean => document.activeElement === document.body;

  const fieldWakes = new Subject<void>();

  const fieldQueries = new Subject<string>();

  const fieldEntries = new Subject<string>();

  const keptMode = (): Observable<Mode | undefined> =>
    data.directionsMode.kept().pipe(map((kept) => (kept === 'none' ? undefined : kept)));

  const keptBike = (): Observable<Bike | undefined> =>
    data.directionsBike.kept().pipe(map((kept) => (kept === 'none' ? undefined : kept)));

  const spotNames: Observable<NamedPoint> = defer(() => data.spots.spot).pipe(
    switchMap((spot) =>
      (spot.kind === 'address' ? addressLine.pipe(startWith(undefined)) : of(undefined)).pipe(
        map((line) => spotCardOf(spot, () => line))
      )
    ),
    filter((card) => card !== undefined),
    map(({ name, at }) => ({ name, at }))
  );

  const spotsTaken = new Subject<TripPoint>();

  const placesTaken = new Subject<{ readonly name: string; readonly at: TripPoint }>();

  const spotsToName = new Subject<TripPoint>();

  const addressNameAt = (at: TripPoint): Observable<NamedPoint> =>
    data.spots.addressAt(at).pipe(
      take(1),
      switchMap((found) =>
        found.kind === 'address'
          ? addressLine.pipe(
              take(1),
              map((line) => spotCardOf({ kind: 'address', spot: at, address: found.address }, () => line))
            )
          : of(undefined)
      ),
      filter((card) => card !== undefined),
      map(({ title }) => ({ name: title, at })),
      catchError(() => of<NamedPoint>())
    );

  const routing: Observable<Directions> = tripRequests.pipe(
    first((trip) => trip !== undefined),
    switchMap(() => whenOnline(() => import('#features/directions/abilities/find-route/domain/find-route'))),
    switchMap(({ findRoute }) =>
      findRoute({
        locate: () => inMemoryLocate(data.position)(),
        plan: lazyPlan,
        keptMode,
        keptBike,
        now: () => new Date()
      })({
        trips: tripRequests,
        ends: endChoices,
        swaps: tripSwaps,
        modes: modeChoices,
        bikes: bikeChoices,
        lineKinds: lineKindChoices,
        names: merge(spotNames, spotsToName.pipe(mergeMap(addressNameAt))),
        ranks: routeRanks,
        details: proposalDetails,
        departures: departureChoices,
        steps: stepFrames,
        times: tripTimes,
        stopRemovals,
        retries: modeRetries,
        guides: guidanceAsked,
        passes: guidancePasses,
        deviations: guidanceDeviations,
        reroutes: guidanceReroutes
      })
    ),
    startWith<Directions>({ kind: 'closed' }),
    shareReplay(1)
  );

  const directing: Observable<boolean> = routing.pipe(
    map(({ kind }) => kind !== 'closed'),
    distinctUntilChanged()
  );

  const directionsLeft: Observable<unknown> = directing.pipe(
    pairwise(),
    filter(([was, is]) => was && !is),
    delay(0),
    filter(isFocusLost)
  );

  const openPlaceOnMap: Observable<string | undefined> = $derived(
    combineLatest([openPlaceId, directing]).pipe(map(([id, on]) => (on ? undefined : id)))
  );

  $effect(() => {
    const subscription = routing
      .pipe(map((shown) => shown.kind !== 'closed' && shown.mode === 'bike'))
      .subscribe(layers.followBikeRoute);
    return (): void => subscription.unsubscribe();
  });

  const isGuided = (shown: Directions): boolean => shown.kind === 'routed' && shown.guidance?.kind === 'guided';

  const guiding: Observable<boolean> = routing.pipe(map(isGuided), distinctUntilChanged());

  const guidedIfKnown: Observable<boolean> = guiding.pipe(catchError(() => of(false)));

  const compassNorth = showCompass(orientation)({ presses: compassPresses, guided: guidedIfKnown });

  const basemapOutage: Observable<boolean> = $derived(
    reportBasemapOutage({ basemapEvents: basemap.basemapEvents })({
      busy: combineLatest([data.notices.shown, guidedIfKnown]).pipe(
        map(([notice, isGuidedNow]) => notice !== undefined || isGuidedNow)
      )
    })
  );

  const isOnTheWay = (shown: Directions): boolean =>
    shown.kind === 'routed' && shown.guidance?.kind === 'guided' && !shown.guidance.arrived;

  const kindOnMap = $derived(searchOnMap(kindSearch, directing));

  const fieldSearch = $derived(
    searchPlaces(data.search)({
      wake: fieldWakes,
      query: fieldQueries,
      taking: fieldEntries,
      mapView: views,
      saved: myPlacesSearched
    })
  );

  type Destined = {
    readonly name: string;
    readonly coordinates: TripPoint;
    readonly entrances?: readonly TripPoint[];
    readonly id?: string;
  };

  const goTo = ({ name, coordinates: at, entrances, id }: Destined, mode: Mode | undefined): void =>
    tripRequests.next({
      trip: {
        from: { kind: 'position' },
        to: {
          kind: 'point',
          name,
          at,
          ...(entrances === undefined ? {} : { entrances }),
          ...(id === undefined ? {} : { id })
        }
      },
      mode
    });

  const suggestionTo = (destination: TripPoint): Observable<Suggestion> =>
    defer(() => whenOnline(() => import('#features/directions/abilities/suggest-mode/domain/suggest-mode'))).pipe(
      switchMap(({ suggestMode }) => suggestMode({ keptMode, keptBike })({ positions: position, destination }))
    );

  const UNKNOWN_SUGGESTION: Suggestion = { kind: 'unknown' };

  const shownSuggestionTo = (destination: TripPoint): Observable<Suggestion> =>
    suggestionTo(destination).pipe(startWith(UNKNOWN_SUGGESTION));

  const modeSuggested = (suggestion: Suggestion): Mode | undefined =>
    suggestion.kind === 'estimated' ? suggestion.mode : undefined;

  const sheetShown: Observable<unknown> = defer(() =>
    combineLatest([data.places.sheet, data.spots.spot, data.districts.sheet])
  ).pipe(
    map(
      ([place, spot, district]) =>
        openedPlaceOf(place)?.id ??
        (spot.kind === 'none' ? undefined : spot.spot) ??
        (district.status === 'open' ? district.district : undefined)
    )
  );

  const SHOWN_WITH_A_TRIP: readonly string[] = ['place', 'spot', 'district', 'directions'];

  const elsewhere = turnedElsewhere({
    sheet: sheetShown,
    opened: defer(() => data.closing.openings).pipe(filter((element) => !SHOWN_WITH_A_TRIP.includes(element)))
  });

  const goBySuggestion = (name: string, at: TripPoint): void => {
    suggestionTo(at)
      .pipe(take(1), takeUntil(elsewhere))
      .subscribe((suggestion) => goTo({ name, coordinates: at }, modeSuggested(suggestion)));
  };

  const openDirections =
    (destination: Destined) =>
    (mode: Mode | undefined): void =>
      goTo(destination, mode);

  const reviewable = ({ id, name, coordinates, entrances }: SheetPlace): Destined => ({
    name,
    coordinates,
    ...(entrances === undefined ? {} : { entrances }),
    ...(isOutOfArea($placeSheetState) ? {} : { id })
  });

  const closeDirections = (): void => {
    fieldEdits.next(undefined);
    tripRequests.next(undefined);
  };

  $effect(() => {
    const subscription = givenUpTrips({ trips: tripRequests, directing, elsewhere }).subscribe(closeDirections);
    return (): void => subscription.unsubscribe();
  });

  const chooseMode = (mode: Mode): void => {
    modeChoices.next(mode);
    data.directionsMode.keep(mode);
  };

  const chooseBike = (bike: Bike): void => {
    bikeChoices.next(bike);
    data.directionsBike.keep(bike);
  };

  const chooseRoute = (rank: number): void => {
    routeRanks.next(rank);
  };

  const fieldLabels: Readonly<Record<Field, () => string>> = {
    from: m.directions_choose_start,
    via: m.directions_choose_stop,
    to: m.directions_choose_destination
  };

  const chooseEnd =
    (field: Field) =>
    ({ name, coordinates }: { readonly name: string; readonly coordinates: TripPoint }): void => {
      endChoices.next({ field, end: { kind: 'point', name, at: coordinates } });
      fieldEdits.next(undefined);
    };

  const chooseFound =
    (field: Field) =>
    (found: Found): void => {
      endChoices.next({
        field,
        end: { kind: 'point', name: found.name, at: found.coordinates, ...(isPlace(found) ? { id: found.id } : {}) }
      });
      fieldEdits.next(undefined);
    };

  const firstChosen: Observable<unknown> = $derived(
    fieldEdits.pipe(
      switchMap((field) => (field === undefined ? NEVER : fieldSearch.taken.pipe(take(1), tap(chooseFound(field)))))
    )
  );

  const chooseOwnPosition = (field: Field) => (): void => {
    endChoices.next({ field, end: { kind: 'position' } });
    fieldEdits.next(undefined);
  };

  const fieldPicking: Observable<boolean> = fieldEdits.pipe(map((field) => field !== undefined));

  const fieldsEdited: Observable<Field> = fieldEdits.pipe(filter((field) => field !== undefined));

  const spotsChosen: Observable<unknown> = spotsTaken.pipe(
    withLatestFrom(fieldsEdited),
    tap(([at, field]) => {
      chooseEnd(field)({ name: m.directions_point_on_map(), coordinates: at });
      spotsToName.next(at);
    })
  );

  const placesChosen: Observable<unknown> = placesTaken.pipe(
    withLatestFrom(fieldsEdited),
    tap(([{ name, at }, field]) => chooseEnd(field)({ name, coordinates: at }))
  );

  const fieldClosed: Observable<unknown> = fieldEdits.pipe(
    switchMap((field) =>
      field === undefined
        ? NEVER
        : fieldOpenings.pipe(
            skipWhile((open) => !open),
            first((open) => !open)
          )
    ),
    tap(() => fieldEdits.next(undefined))
  );

  const startAsked: Observable<unknown> = routing.pipe(
    map((shown) => (shown.kind === 'start-needed' ? shown.field : undefined)),
    distinctUntilChanged(),
    filter((field) => field !== undefined),
    tap((field) => fieldEdits.next(field))
  );

  const fieldFocused: Observable<unknown> = fieldEdits.pipe(
    filter((field) => field !== undefined),
    delay(0)
  );

  const fieldLeft: Observable<Field> = fieldEdits.pipe(
    pairwise(),
    filter(([, field]) => field === undefined),
    map(([field]) => field),
    filter((field) => field !== undefined)
  );

  const focusAsked = new ReplaySubject<FocusAsked>(1, FOCUS_WAIT_MILLIS);

  const focusesAsked: Observable<unknown> = merge(
    tripRequests.pipe(
      pairwise(),
      filter(([, trip]) => trip !== undefined),
      map((): FocusAsked => 'back')
    ),
    fieldLeft,
    guiding.pipe(
      pairwise(),
      filter(([was, is]) => was && !is),
      map((): FocusAsked => 'go')
    ),
    routing.pipe(
      map((shown) => shown.kind === 'routed' && shown.guidance?.kind === 'missed'),
      distinctUntilChanged(),
      filter(Boolean),
      map((): FocusAsked => 'go')
    )
  ).pipe(tap((asked) => focusAsked.next(asked)));

  const directionsFocused: Observable<FocusAsked> = focusAsked.pipe(
    delay(0),
    filter((asked) => asked === 'back' || isFocusLost())
  );

  const routesOnMap = routing.pipe(
    first(({ kind }) => kind === 'routed'),
    switchMap(() => whenOnline(() => import('#features/directions/abilities/find-route/ui/components/route-choice.presenter'))),
    switchMap(({ routesOnMapOf, sameRoutesOnMap }) => routing.pipe(map(routesOnMapOf), distinctUntilChanged(sameRoutesOnMap)))
  );

  const directionsSheet = onceOnline(
    () => import('#features/directions/abilities/find-route/ui/slots/directions-sheet.slot.svelte')
  );

  const tripsAwaited = {
    trips: tripRequests,
    opened: directing.pipe(
      switchMap(async (on) => {
        if (on) {
          await Promise.allSettled([directionsSheet()]);
        }
        return on;
      }),
      shareReplay(1)
    )
  };

  $effect(() => {
    const subscription = awaitedTrips(tripsAwaited).subscribe(() => {
      data.notices.tell({ text: m.directions_loading(), until: tripAwaitEnds(tripsAwaited) });
    });
    return (): void => subscription.unsubscribe();
  });

  const routesFramed: Observable<readonly [TripPoint, ...TripPoint[]]> = routing.pipe(
    first(({ kind }) => kind === 'routed'),
    switchMap(() => whenOnline(() => import('#features/directions/abilities/find-route/ui/components/route-choice.presenter'))),
    switchMap(({ routesOnMapOf, sameRoutesOnMap }) =>
      routing.pipe(
        filter((shown) => !isGuided(shown)),
        map(routesOnMapOf),
        distinctUntilChanged(sameRoutesOnMap)
      )
    ),
    filter((routes) => routes !== undefined),
    map(routePointsOf),
    switchMap(async (points) => {
      await Promise.allSettled([directionsSheet()]);
      return points;
    })
  );

  const guidanceOnMap = (mapLibre: MapLibreMap): Observable<unknown> =>
    guiding.pipe(
      distinctUntilChanged(),
      switchMap((on) =>
        on
          ? defer(() =>
              whenOnline(() => import('#features/directions/abilities/find-route/ui/components/guidance-overlay'))
            ).pipe(
              switchMap(({ guidanceOverlay }) =>
                guidanceOverlay({
                  follows: guidanceFollows.pipe(
                    distinctUntilChanged((before, after) => JSON.stringify(before) === JSON.stringify(after))
                  ),
                  recentres: guidanceRecentres,
                  onDrift: (drifted): void => guidanceDrifts.next(drifted)
                })(mapLibre)
              )
            )
          : EMPTY
      )
    );

  const browserSynthesis = (): SpeechSynthesis | undefined =>
    'speechSynthesis' in globalThis ? globalThis.speechSynthesis : undefined;

  const voiceAloud = (): Observable<Voice> =>
    defer(() =>
      Promise.all([
        whenOnline(() => import('#features/directions/abilities/speak-guidance/domain/speak-guidance')),
        whenOnline(() => import('#features/directions/abilities/speak-guidance/implementation/browser/device-voice')),
        whenOnline(() => import('#features/directions/abilities/find-route/ui/components/guidance-spoken.presenter')),
        whenOnline(() => import('#features/directions/abilities/find-route/ui/components/guidance-words.presenter'))
      ])
    ).pipe(
      switchMap(([{ speakGuidance }, { deviceVoice }, { sameSpoken, spokenOf }, { guidanceWords }]) =>
        speakGuidance({
          ...deviceVoice(
            browserSynthesis(),
            (sentence, voice: SpeechSynthesisVoice) =>
              Object.assign(new SpeechSynthesisUtterance(sentence), { voice, lang: voice.lang }),
            getLocale()
          ),
          keptVoice: data.guidanceVoice.kept
        })({
          instructions: routing.pipe(
            map((shown) => spokenOf(shown, guidanceWords, { locale: getLocale(), timeZone: data.zone.timeZone })),
            distinctUntilChanged(sameSpoken),
            filter((spoken) => spoken !== undefined),
            map(({ sentence }) => sentence),
            shareReplay({ bufferSize: 1, refCount: true })
          ),
          toggles: voiceToggles
        })
      )
    );

  const guidanceVoice: Observable<Voice | undefined> = guiding.pipe(
    switchMap((on) => (on ? voiceAloud() : of(undefined))),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  const chooseVoice = (on: boolean): void => {
    voiceToggles.next(on);
    data.guidanceVoice.keep(on);
  };

  const startGuidance = (): void => {
    unlockedVoice(browserSynthesis(), () => new SpeechSynthesisUtterance(''));
    guidanceAsked.next(true);
  };

  const screenKeptOn: Observable<never> = routing.pipe(
    map(isOnTheWay),
    distinctUntilChanged(),
    switchMap((on) =>
      on
        ? defer(() => whenOnline(() => import('#features/directions/implementation/browser/screen-awake'))).pipe(
            switchMap(({ screenAwake }) => screenAwake('wakeLock' in navigator ? navigator.wakeLock : undefined, document))
          )
        : EMPTY
    )
  );

  const guidanceLeft: Observable<readonly [TripPoint, ...TripPoint[]]> = guiding.pipe(
    pairwise(),
    filter(([was, is]) => was && !is),
    switchMap(() => routesOnMap.pipe(take(1))),
    filter((routes) => routes !== undefined),
    map(routePointsOf)
  );

  const tripInUrl: Observable<string> = routing.pipe(map((shown) => fragmentOfTrip(tripOf(shown))));

  $effect(() => {
    const subscription = merge(
      recents,
      placeSearch.entered.pipe(tap(actOn)),
      linkEntered.pipe(tap(actOnLink)),
      mapLink.received.pipe(withLatestFrom(textsReceived), tap(actOnReceived)),
      sharedToTheApp().pipe(tap((text) => textsReceived.next(text))),
      categoryChoice,
      merge(savingOffered, myPlacesOpen.pipe(filter(Boolean))).pipe(
        take(1),
        switchMap(() => shownLists),
        tap(tellSaved)
      ),
      merge(savingOffered, myPlacesOpen.pipe(filter(Boolean)), searchWakes).pipe(
        take(1),
        switchMap(() => shownShortcuts),
        tap(tellShortcuts)
      ),
      data.sheetHeights.tallest.pipe(tap((height) => data.sheets.show(height))),
      keepViewInUrl({ writeFragment: replacedFragment(replaceUrl, () => location.pathname === page.url.pathname) })(
        views,
        merge(data.closing.steps, addressesPasted),
        combineLatest([data.links.kept, listLinkKept, linkFollowed]).pipe(
          map(([place, list, link]) => (place || list ? link : undefined))
        ),
        tripInUrl
      ).pipe(tap((fragment) => (installed ? addressWritten.keep(fragment) : undefined))),
      focusesAsked,
      fieldClosed,
      firstChosen,
      spotsChosen,
      placesChosen,
      startAsked,
      directing.pipe(tap(data.closing.of('directions').onToggle)),
      directing.pipe(tap(data.trip.show)),
      guiding.pipe(tap(data.closing.of('guidance').onToggle)),
      screenKeptOn,
      fieldEdits.pipe(tap((field) => data.closing.of('directions field').onToggle(field !== undefined))),
      listReceptions,
      myPlacesOpen.pipe(
        skipWhile((open) => !open),
        filter((open) => !open),
        tap(listLeft)
      ),
      inspectedSpotState.pipe(tap(({ kind }) => data.closing.of('spot').onToggle(kind !== 'none'))),
      placeSheetState.pipe(tap(({ status }) => data.closing.of('place').onToggle(status === 'open'))),
      gains.pipe(
        filter(({ kind }) => kind === 'review'),
        switchMap((gain) =>
          whenOnline(() => import('#features/places/abilities/earn-points/ui/components/points.presenter')).then(
            ({ reviewThanks }) => reviewThanks(gain.status === 'earned' ? gain : undefined)
          )
        ),
        tap((text) => data.notices.tell({ text }))
      ),
      correctionGain,
      reportGain,
      shownColour.pipe(
        tap((colour) => {
          document.documentElement.dataset['positionColour'] = colour;
        })
      ),
      kindSearch.pipe(tap(({ status }) => data.closing.of('kind list').onToggle(status !== 'closed'))),
      kindSearch.pipe(
        filter(({ status }) => status !== 'closed'),
        tap(closeMyPlaces)
      ),
      myPlacesOpen.pipe(tap(data.closing.of('my places').onToggle)),
      districtSheetState.pipe(tap(({ status }) => data.closing.of('district').onToggle(status === 'open'))),
      data.links.followed,
      pasted.pipe(tap(followPasted)),
      transitLinesChosen.noLinesHere.pipe(tap(() => data.notices.tell({ text: m.show_transit_lines_none_here() }))),
      bikeStations.outages.pipe(tap(() => data.notices.tell({ text: m.bike_stations_down() }))),
      bikeStations.touched.pipe(tap(tellBikeStation)),
      data.hours.preloaded(views),
      position,
      howWasIt,
      installExplained,
      installDone,
      installReminder,
      correctionsSent,
      backFromOpenStreetMap
    ).subscribe();
    return (): void => subscription.unsubscribe();
  });

  const [placeSheetState, inspectedSpotState, districtSheetState] = $derived([
    data.places.sheet,
    data.spots.spot,
    data.districts.sheet
  ]);

  const savingOffered: Observable<unknown> = $derived(
    merge(
      placeSheetState.pipe(filter(({ status }) => status === 'open')),
      inspectedSpotState.pipe(filter(({ kind }) => kind !== 'none'))
    )
  );

  const placeOfSheet: Observable<Coordinates | undefined> = $derived(
    combineLatest([placeSheetState, inspectedSpotState]).pipe(
      map(([sheet, spot]) => (spot.kind === 'none' ? openedPlaceOf(sheet)?.coordinates : spot.spot))
    )
  );

  const listsCovered = $derived(
    $inspectedSpotState.kind !== 'none' || $placeSheetState.status === 'open' || $districtSheetState.status === 'open'
  );

  const reviewAsks = new Subject<Ask>();

  const reviewModules = $derived(
    data.places.sheet.pipe(
      map(openedPlaceOf),
      first((place) => place !== undefined),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/show-reviews/domain/show-reviews')),
          whenOnline(() => import('#features/places/abilities/show-reviews/implementation/in-memory/fake-reviews')),
          whenOnline(() => import('#features/places/abilities/review-place/domain/review-place')),
          whenOnline(() => import('#features/places/abilities/review-place/implementation/browser/device-reviews')),
          whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/device-day'))
        ])
      ),
      shareReplay(1)
    )
  );

  const reviewDay: Observable<string> = $derived(reviewModules.pipe(map(([, , , , { dayOf }]) => dayOf(new Date()))));

  const reviewing: Observable<Reviewing> = $derived(
    reviewModules.pipe(
      switchMap(([, , { reviewPlace }, { deviceReviews }, { dayOf }]) =>
        reviewPlace({ ...deviceReviews(browser ? indexedDB : undefined), today: () => dayOf(new Date()) })({
          asked: reviewAsks
        })
      ),
      startWith<Reviewing>({ status: 'idle' }),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const placeReviews: Observable<ReviewsView> = $derived(
    reviewModules.pipe(
      switchMap(([{ showReviews }, { fakeReviews }, { changedPlaces }, { deviceReviews }]) =>
        showReviews({
          loadReviews: fakeReviews({ now, failingAt: [], yours: deviceReviews(browser ? indexedDB : undefined).yours })
        })({
          opened: data.places.sheet.pipe(map(openedPlaceOf)),
          position,
          changed: changedPlaces(reviewing)
        })
      ),
      startWith<ReviewsView>({ status: 'none' }),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const placePhotos: Observable<Photos> = $derived(
    showPhotos({ opened: data.places.sheet.pipe(map(openedPlaceOf)), reviewed: placeReviews.pipe(map(photosIn)) })
  );

  const acknowledgement = browser ? localAcknowledgement(local, WELCOME_STORAGE_KEY) : undefined;

  const welcomeCard = {
    shown: acknowledgement === undefined ? of(true) : welcomeVisitor({ acknowledged: acknowledgement.acknowledged })(),
    acknowledge: (): void => acknowledgement?.acknowledge()
  };

  const typedHints = (field: HTMLInputElement): Observable<string> =>
    welcomeCard.shown.pipe(
      first((shown) => !shown),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#libraries/design/typed-examples-in-field')),
          whenOnline(() => import('#features/search/abilities/search-by-type/ui/components/search-examples.presenter'))
        ])
      ),
      switchMap(([{ typedExamplesIn }, { exampleForms }]) =>
        typedExamplesIn({
          field,
          style: getComputedStyle(field),
          canvas: document.createElement('canvas').getContext('2d'),
          media: globalThis
        })(exampleForms())(of(undefined), searchWakes)
      )
    );

  const photoSource = (path: string): string => `${resolve('/')}${path}`;

  const welcomeShown: Observable<boolean> = $derived(
    combineLatest([welcomeCard.shown, data.spots.sheetOpen, kindSearch, myPlacesOpen]).pipe(
      map(([shown, sheetOpen, list, myPlaces]) => shown && !sheetOpen && !myPlaces && list.status === 'closed')
    )
  );

  const installation = $derived(data.install.installation);

  const installable: Observable<boolean> = $derived(installation.pipe(map(({ way }) => isWayToInstall(way))));

  const installExplained = $derived(
    data.install.happenings.pipe(
      filter(({ happened }) => happened === 'explained'),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const installDone = $derived(
    data.install.happenings.pipe(
      filter(({ happened }) => happened === 'installed'),
      tap(() => data.notices.tell({ text: m.install_app_done() }))
    )
  );

  const hasPlaces: Observable<boolean> = combineLatest([placeLists, keptShortcuts]).pipe(
    map(
      ([lists, { home, work, own }]) =>
        lists.some(({ places }) => places.length > 0) || own.length > 0 || home !== undefined || work !== undefined
    )
  );

  const copyLink = (): Observable<unknown> => clipboardCopy(navigator.clipboard)(location.href);

  const installFromWelcome = (): void => {
    welcomeCard.acknowledge();
    data.install.ask();
  };

  type Resume = { readonly place: string; readonly changes: Lines };

  const correctionAsks = new Subject<CorrectionAsk>();

  const accountChanges = new BehaviorSubject<void>(undefined);

  const correctionResumes = new BehaviorSubject<Resume | undefined>(undefined);

  const correctionModules = $derived(
    data.places.sheet.pipe(
      map(openedPlaceOf),
      first((place) => place !== undefined),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/correct-place/domain/correct-place')),
          whenOnline(() => import('#features/places/abilities/correct-place/domain/corrected-place')),
          whenOnline(() => import('#features/places/abilities/correct-place/implementation/browser/fake-openstreetmap'))
        ])
      ),
      map(
        ([{ correctPlace }, corrected, { fakeOpenStreetMap }]) =>
          [correctPlace, corrected, openStreetMapService(fakeOpenStreetMap)] as const
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const openStreetMapAccount: Observable<Account | undefined> = $derived(
    combineLatest([correctionModules, accountChanges]).pipe(switchMap(([[, , service]]) => service.account()))
  );

  const correcting: Observable<Correcting> = $derived(
    correctionModules.pipe(
      switchMap(([correctPlace, , service]) => correctPlace({ ...service, now: () => new Date() })({ asked: correctionAsks })),
      startWith<Correcting>({ status: 'idle' }),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const correctedSheet: Observable<PlaceSheet> = $derived(
    browser
      ? correctionModules.pipe(
          startWith(undefined),
          switchMap((modules) =>
            modules === undefined
              ? data.places.sheet
              : modules[1].correctedSheets(
                  { ...modules[2], now: () => new Date() },
                  {
                    placeOf: openedPlaceOf,
                    withPlace: (sheet: PlaceSheet, place: SheetPlace): PlaceSheet =>
                      sheet.status === 'open' ? { ...sheet, place } : sheet
                  }
                )({ sheets: data.places.sheet, changed: modules[1].correctedPlaces(correcting) })
          ),
          shareReplay({ bufferSize: 1, refCount: true })
        )
      : data.places.sheet
  );

  const correctedPlace = $derived(openedPlaceOf($correctedSheet));

  const correctedHours: Observable<HoursView> = $derived(
    data.hours.of(correctedSheet).pipe(shareReplay({ bufferSize: 1, refCount: true }))
  );

  const glanced: Observable<Glance> = $derived(
    browser
      ? glanceAtPlace({
          opened: correctedSheet.pipe(map(openedPlaceOf), map(glancedPlaceOf)),
          position,
          hoursShown: correctedHours.pipe(map(hoursShownIn)),
          time: clock(now),
          rated: placeReviews.pipe(map(ratedIn))
        })
      : of({ columns: [] })
  );

  const correctionsSent: Observable<unknown> = $derived(
    correcting.pipe(
      tap((shown) => {
        if (shown.status === 'sent' && shown.changes.name !== undefined) {
          editLists({ kind: 'corrected', place: shown.id, name: shown.changes.name });
        }
      })
    )
  );

  const loadHoursParser = (): Promise<{ readonly readableHours: ParseHours }> =>
    whenOnline(() => import('#features/places/abilities/correct-place/implementation/library/readable-hours'));

  const signInToOpenStreetMap = (resume: Resume): void => {
    correctionModules.pipe(take(1)).subscribe(([, , service]) => {
      service.keepDraft(resume);
      location.assign(localizeHref(resolve('/(content)/openstreetmap')));
    });
  };

  const signOutOfOpenStreetMap = (): void => {
    correctionModules.pipe(take(1)).subscribe(([, , service]) => {
      service.signOut();
      accountChanges.next();
    });
  };

  const openStreetMapService = (
    fakeOpenStreetMap: typeof import('#features/places/abilities/correct-place/implementation/browser/fake-openstreetmap').fakeOpenStreetMap
  ): ReturnType<typeof fakeOpenStreetMap> => fakeOpenStreetMap({ local, session, conflictsAt: FAKE_CONFLICTS, now });

  const resumeCorrection = (draft: Resume | undefined): void => {
    const url = new URL(location.href);
    url.searchParams.delete('openstreetmap');
    replaceUrl(url.toString());
    if (draft !== undefined) {
      data.places.open({ id: draft.place, from: 'link' });
      correctionResumes.next(draft);
    }
  };

  const backFromOpenStreetMap: Observable<unknown> = browser
    ? defer(() => {
        const answer = new URL(location.href).searchParams.get('openstreetmap');
        return answer === null
          ? EMPTY
          : defer(() =>
              Promise.all([
                whenOnline(() => import('#features/places/abilities/correct-place/implementation/browser/fake-openstreetmap')),
                whenOnline(() => import('#features/places/domain/nicknames'))
              ])
            ).pipe(
              tap(([{ fakeOpenStreetMap }, { nicknameOf }]) => {
                const service = openStreetMapService(fakeOpenStreetMap);
                if (answer === 'granted') {
                  service.signIn({ displayName: nicknameOf(Math.random(), Math.random()) });
                  accountChanges.next();
                } else {
                  data.notices.tell({ text: m.correct_sign_in_cancelled() });
                }
                resumeCorrection(service.takeDraft());
              })
            );
      })
    : EMPTY;

  const reportAsks = new Subject<ReportAsk>();

  const reportReason = new BehaviorSubject<Reason>('other');

  const reportModules = $derived(
    data.places.sheet.pipe(
      map(openedPlaceOf),
      first((place) => place !== undefined),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/report-place/domain/report-place')),
          whenOnline(() => import('#features/places/abilities/report-place/implementation/browser/device-reports'))
        ])
      ),
      map(([domain, { deviceReports }]) => {
        const today = (): Date => new Date();
        return [domain, { ...deviceReports({ local, now: today }), now: today }] as const;
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const reporting: Observable<Reporting> = $derived(
    reportModules.pipe(
      switchMap(([{ reportPlace }, ports]) => reportPlace(ports)({ asked: reportAsks })),
      startWith<Reporting>({ status: 'idle' }),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const recalledReport: Observable<string | undefined> = $derived(
    reportModules.pipe(
      switchMap(([domain, ports]) =>
        domain.recalledReport(ports)({
          places: data.places.sheet.pipe(
            map((sheet) => openedPlaceOf(sheet)?.id),
            distinctUntilChanged()
          ),
          reporting
        })
      ),
      startWith<string | undefined>(undefined)
    )
  );

  const NOTHING_ASKED: Question = { kind: 'none' };

  const howWasItAnswers = new Subject<void>();

  const ratingAsks = new BehaviorSubject<{ readonly place: string; readonly rating: number } | undefined>(undefined);

  const nothingOpen: Observable<boolean> = $derived(
    combineLatest([welcomeCard.shown, data.spots.sheetOpen, placeSheetState, kindSearch, myPlacesOpen, directing]).pipe(
      map(
        ([welcome, spotOpen, sheet, list, myPlaces, directions]) =>
          !(welcome || spotOpen) && sheet.status !== 'open' && list.status === 'closed' && !myPlaces && !directions
      )
    )
  );

  const contributionTo = (kind: Kind, id: string): readonly Contribution[] => {
    const place = openedPlaceOf($placeSheetState);
    return place?.id === id
      ? [
          {
            kind,
            place: id,
            coordinates: place.coordinates,
            ...(place.kind === undefined ? {} : { category: place.kind }),
            ...(place.address === undefined
              ? {}
              : { address: { postalCode: place.address.postalCode, addressLocality: place.address.addressLocality } })
          }
        ]
      : [];
  };

  const contributions: Observable<Contribution> = $derived(
    merge(
      reviewing.pipe(mergeMap((state) => (state.status === 'published' ? contributionTo('review', state.id) : []))),
      reporting.pipe(mergeMap((state) => (state.status === 'sent' ? contributionTo('report', state.id) : []))),
      correcting.pipe(
        mergeMap((state) =>
          state.status === 'sent'
            ? contributionTo(state.changes.openingHours === undefined ? 'correction' : 'hours', state.id)
            : []
        )
      )
    )
  );

  const colourChoices = new Subject<Colour>();

  const contributionOpenings = new Subject<void>();

  const contributionsShown: Observable<Contributions> = $derived(
    myPlacesOpen.pipe(
      filter(Boolean),
      take(1),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/earn-points/domain/my-contributions')),
          whenOnline(() => import('#features/places/abilities/earn-points/implementation/browser/device-points'))
        ])
      ),
      switchMap(([{ myContributions }, { devicePoints }]) =>
        myContributions(devicePoints(local))({ changes: gains, openings: contributionOpenings })
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const nearbyModules = $derived(
    contributionOpenings.pipe(
      take(1),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/earn-points/domain/to-do-nearby')),
          whenOnline(() => import('#features/places/abilities/earn-points/domain/my-reviews')),
          whenOnline(() => import('#features/places/abilities/show-reviews/implementation/in-memory/fake-reviews')),
          whenOnline(() => import('#features/places/abilities/review-place/implementation/browser/device-reviews')),
          whenOnline(() => import('#features/places/abilities/earn-points/implementation/prerendered/tagged-places')),
          whenOnline(() => import('#features/places/abilities/correct-place/implementation/browser/fake-openstreetmap'))
        ])
      ),
      shareReplay(1)
    )
  );

  const toDoShown: Observable<readonly ToDo[] | undefined> = $derived(
    nearbyModules.pipe(
      switchMap(([{ toDoNearby }, , { fakeReviews }, { deviceReviews }, { taggedPlaces }, { fakeOpenStreetMap }]) => {
        const loadReviews = fakeReviews({
          now,
          failingAt: [],
          yours: deviceReviews(browser ? indexedDB : undefined).yours
        });
        return toDoNearby({
          places: taggedPlaces(data.places.known),
          reviewed: ({ id, kind, coordinates }) =>
            loadReviews({ id, coordinates, ...(kind === undefined ? {} : { kind }) }).pipe(
              map(({ aggregateRating }) => aggregateRating.reviewCount > 0)
            ),
          hoursGiven: ({ id }) =>
            openStreetMapService(fakeOpenStreetMap)
              .keptCorrection(id)
              .pipe(map((kept) => kept?.changes.openingHours !== undefined))
        })({ positions: position, changes: gains });
      }),
      startWith(undefined),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const reviewsShown: Observable<readonly RatedPlace[]> = $derived(
    nearbyModules.pipe(
      switchMap(([, { myReviews }, , { deviceReviews }, { taggedPlaces }]) =>
        myReviews({
          places: taggedPlaces(data.places.known),
          keptRatings: () =>
            deviceReviews(browser ? indexedDB : undefined)
              .kept()
              .pipe(map((kept) => kept.map(({ id, review }) => ({ place: id, rating: review.reviewRating.ratingValue }))))
        })({ changes: reviewing })
      ),
      startWith([]),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const REVIEWED_LOOK = { icon: 'star', colour: '#C9820F' } as const;

  const reviewsAsked = new Subject<boolean>();

  const reviewsWanted: Observable<boolean> = $derived(
    merge(reviewsAsked, contributionOpenings.pipe(map(() => false))).pipe(
      startWith(false),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const reviewsOnMap: Observable<readonly RatedPlace[]> = $derived(
    combineLatest([reviewsWanted, myPlacesOpen, reviewsShown]).pipe(
      map(([wanted, open, rated]) => (wanted && open ? rated : []))
    )
  );

  const reviewedOnMap: Observable<readonly MyPlace[]> = $derived(
    reviewsOnMap.pipe(
      map((rated) =>
        rated.map(({ place: { id, name, coordinates } }) => ({ id, name, coordinates, listId: 'reviews', ...REVIEWED_LOOK }))
      )
    )
  );

  const drawnOnMap: Observable<readonly MyPlace[]> = $derived(
    combineLatest([myPlacesOnMap, reviewedOnMap]).pipe(map(([mine, reviewed]) => [...mine, ...reviewed]))
  );

  const reviewsFramed: Observable<readonly [Coordinates, ...Coordinates[]]> = $derived(
    reviewsWanted.pipe(
      filter(Boolean),
      switchMap(() => reviewsOnMap.pipe(take(1))),
      map((rated) => rated.map(({ place }) => place.coordinates)),
      filter((framed): framed is [Coordinates, ...Coordinates[]] => framed.length > 0)
    )
  );

  const seeBadges = (): void => {
    data.places.close();
    openMyPlaces();
    contributionOpenings.next();
  };

  const saveShown = new BehaviorSubject(false);

  const saveMeasured = (height: number): void => {
    data.sheetHeights.of('save')(height);
    saveShown.next(height > 0);
  };

  const streetCovered = combineLatest([directing, saveShown]).pipe(map((covers) => covers.some(Boolean)));

  const importAsked = $derived(
    data.googleImport.asked.pipe(
      tap(() => {
        data.spots.closeSheets();
        openMyPlaces();
      })
    )
  );

  const colourModule = $derived(
    merge(
      position.pipe(filter((here) => here !== undefined)),
      data.places.sheet.pipe(filter((shown) => openedPlaceOf(shown) !== undefined)),
      myPlacesOpen.pipe(filter(Boolean))
    ).pipe(
      first(),
      switchMap(() => whenOnline(() => import('#features/places/abilities/earn-points/implementation/browser/device-colour'))),
      shareReplay(1)
    )
  );

  const pointsModules = $derived(
    merge(
      data.places.sheet.pipe(filter((shown) => openedPlaceOf(shown) !== undefined)),
      myPlacesOpen.pipe(filter(Boolean))
    ).pipe(
      first(),
      switchMap(() =>
        Promise.all([
          whenOnline(() => import('#features/places/abilities/earn-points/domain/earn-points')),
          whenOnline(() => import('#features/places/abilities/earn-points/domain/position-colour')),
          whenOnline(() => import('#features/places/abilities/earn-points/implementation/browser/device-points')),
          whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/device-day'))
        ])
      ),
      shareReplay(1)
    )
  );

  const gains: Observable<Gain> = $derived(
    pointsModules.pipe(
      switchMap(([{ earnPoints }, , { devicePoints }, { dayOf }]) =>
        earnPoints({ ...devicePoints(local), today: () => dayOf(new Date()) })({ contributions, positions: position })
      ),
      share()
    )
  );

  const shownColour: Observable<Colour> = $derived(
    merge(
      colourModule.pipe(switchMap(({ deviceColour }) => deviceColour(local).keptColour())),
      combineLatest([colourModule, pointsModules]).pipe(
        switchMap(([{ deviceColour }, [, { positionColour }, { devicePoints }]]) =>
          positionColour({ ...deviceColour(local), ...devicePoints(local) })({ choices: colourChoices })
        )
      )
    ).pipe(distinctUntilChanged(), shareReplay({ bufferSize: 1, refCount: true }))
  );

  const gainAfter = (states: Observable<{ readonly status: string }>, kinds: readonly Kind[]): Observable<Gain | undefined> =>
    merge(
      states.pipe(
        filter(({ status }) => status === 'sending'),
        map((): Gain | undefined => undefined)
      ),
      gains.pipe(filter(({ kind }) => kinds.includes(kind)))
    ).pipe(startWith<Gain | undefined>(undefined), shareReplay({ bufferSize: 1, refCount: true }));

  const correctionGain: Observable<Gain | undefined> = $derived(gainAfter(correcting, ['correction', 'hours']));

  const reportGain: Observable<Gain | undefined> = $derived(gainAfter(reporting, ['report']));

  const levelUps: Observable<Earned> = $derived(
    gains.pipe(
      filter((gain): gain is Earned => gain.status === 'earned' && gain.kind === 'review' && gain.reached !== undefined),
      observeOn(asapScheduler)
    )
  );

  const guidedPosition = (): TripPoint | undefined => (data.position.kind === 'located' ? data.position.position : undefined);

  const destinationOf = (end: Endpoint): readonly Destination[] =>
    end.kind === 'point' && end.id !== undefined ? [{ identifier: end.id, name: end.name, geo: end.at }] : [];

  const installReminderAnswers = new Subject<void>();

  const installReminder: Observable<boolean> = $derived(
    browser
      ? defer(() =>
          Promise.all([
            whenOnline(() => import('#features/installation/abilities/remind-to-install/domain/remind-to-install')),
            whenOnline(
              () => import('#features/installation/abilities/remind-to-install/implementation/browser/device-reminder')
            ),
            whenOnline(() => import('#features/places/abilities/ask-how-it-was/implementation/browser/app-returns')),
            whenOnline(() => import('#features/directions/abilities/find-route/domain/guidance-ends')),
            whenOnline(() => import('#features/my-places/abilities/save-place/implementation/browser/device-day'))
          ])
        ).pipe(
          switchMap(([{ remindToInstall }, { deviceReminder }, { appReturns }, { guidanceEnds }, { dayOf }]) =>
            remindToInstall({ ...deviceReminder(local), today: () => dayOf(new Date()) })({
              returns: appReturns(document),
              signs: merge(
                listEdits.pipe(
                  filter(
                    (edit) =>
                      ['touched', 'received', 'transferred'].includes(edit.kind) ||
                      (edit.kind === 'made' && edit.place !== undefined)
                  )
                ),
                shortcutEdits.pipe(filter(({ kind }) => ['chosen', 'touched', 'added'].includes(kind))),
                categoryEdits.pipe(filter(({ kind }) => ['shown', 'moved', 'named', 'group'].includes(kind))),
                guidanceEnds(routing)
              ),
              answers: installReminderAnswers,
              free: combineLatest([welcomeCard.shown, data.closing.anythingOpen]).pipe(
                map(([welcome, open]) => !(welcome || open))
              ),
              installable
            })
          ),
          catchError(() => of(false)),
          shareReplay({ bufferSize: 1, refCount: true })
        )
      : of(false)
  );

  const installFromReminder = (): void => {
    installReminderAnswers.next();
    data.install.ask();
  };

  const questionFree: Observable<boolean> = $derived(
    combineLatest([nothingOpen, installReminder]).pipe(map(([free, reminded]) => free && !reminded))
  );

  const howWasIt: Observable<Question> = $derived(
    browser
      ? defer(() =>
          Promise.all([
            whenOnline(() => import('#features/places/abilities/ask-how-it-was/domain/ask-how-it-was')),
            whenOnline(() => import('#features/places/abilities/ask-how-it-was/implementation/browser/device-arrivals')),
            whenOnline(() => import('#features/places/abilities/ask-how-it-was/implementation/browser/app-returns')),
            whenOnline(() => import('#features/directions/abilities/find-route/domain/guidance-ends'))
          ])
        ).pipe(
          switchMap(([{ askHowItWas }, { deviceArrivals }, { appReturns }, { guidanceEnds }]) =>
            askHowItWas({
              ...deviceArrivals(local),
              rated: (id) =>
                defer(() =>
                  whenOnline(() => import('#features/places/abilities/review-place/implementation/browser/device-reviews'))
                ).pipe(
                  switchMap(({ deviceReviews }) => deviceReviews(indexedDB).yours(id)),
                  map((review) => review !== undefined)
                ),
              now: () => new Date()
            })({
              ends: guidanceEnds(routing).pipe(
                mergeMap(({ to, arrived }) =>
                  destinationOf(to).map((destination) => ({ to: destination, arrived, position: guidedPosition() }))
                )
              ),
              returns: appReturns(document),
              free: questionFree,
              answers: howWasItAnswers
            })
          ),
          startWith(NOTHING_ASKED),
          shareReplay({ bufferSize: 1, refCount: true })
        )
      : of(NOTHING_ASKED)
  );

  const howWasItShown: Observable<Question> = $derived(
    combineLatest([howWasIt, questionFree]).pipe(
      map(([question, free]) => (free ? question : NOTHING_ASKED)),
      startWith(NOTHING_ASKED)
    )
  );

  const mapBare: Observable<boolean> = $derived(
    combineLatest([
      data.closing.anythingOpen,
      welcomeCard.shown,
      installReminder.pipe(startWith(false)),
      howWasItShown,
      correctionResumes
    ]).pipe(
      map(
        ([open, welcome, reminded, { kind }, resume]) =>
          !(open || welcome || reminded || kind === 'asked' || resume !== undefined)
      ),
      distinctUntilChanged()
    )
  );

  const mapFree: Observable<boolean> = $derived(
    combineLatest([mapBare, data.notices.shown]).pipe(
      map(([bare, notice]) => bare && !notice),
      distinctUntilChanged()
    )
  );

  const bikeWindowOpen = new BehaviorSubject(false);

  const bikeWindowClosing = $derived(data.closing.of('bike map window'));

  const bikeWindowClosable: Closable = $derived({
    onToggle: (open: boolean): void => {
      bikeWindowOpen.next(open);
      bikeWindowClosing.onToggle(open);
    },
    closings: bikeWindowClosing.closings
  });

  const bikeLegendShown: Observable<boolean> = $derived(
    combineLatest([layers.basemapShown, mapBare, bikeWindowOpen]).pipe(
      map(([shown, bare, open]) => shown === 'bike' && (bare || open)),
      distinctUntilChanged()
    )
  );

  const UPDATE_RETRY = 60_000;

  const updateAsks = new Subject<void>();

  const askForUpdate = (): void => updateAsks.next();

  const updateModules = browser
    ? defer(() =>
        Promise.all([
          quietlyWhenOnline(() => import('#features/updates/abilities/update-app/domain/update-app')),
          quietlyWhenOnline(() => import('#features/updates/abilities/update-app/implementation/browser/update-in-browser')),
          quietlyWhenOnline(() => import('#features/places/abilities/ask-how-it-was/implementation/browser/app-returns'))
        ])
      ).pipe(
        map(([{ updateApp, updateNow }, { updateInBrowser }, { appReturns }]) => {
          const inBrowser = updateInBrowser(globalThis, version);
          return {
            offered: (free: Observable<boolean>): Observable<boolean> =>
              updateApp({
                ...inBrowser,
                newVersion: () => defer(() => updated.check()),
                textArrived: () => textArrived
              })({ ...inBrowser, returns: appReturns(document), free }),
            refused: updateNow(inBrowser)(updateAsks)
          };
        }),
        retry({ delay: UPDATE_RETRY }),
        shareReplay(1)
      )
    : EMPTY;

  const updateOffered: Observable<boolean> = $derived(
    updateModules.pipe(
      switchMap(({ offered }) => offered(mapFree)),
      shareReplay({ bufferSize: 1, refCount: true })
    )
  );

  const RELOAD_NOTICE = {
    text: m.app_part_missed(),
    action: { label: m.app_reload(), run: (): void => location.reload() }
  };

  const reloadOffered: Observable<boolean> = $derived(
    offerReload({ online: () => (browser ? onlineIn(globalThis) : NEVER) })({
      missed: data.partsMissed,
      busy: combineLatest([data.notices.shown, updateOffered.pipe(startWith(false))]).pipe(
        map(([notice, isUpdateOffered]) => notice !== undefined || isUpdateOffered)
      )
    })
  );

  const noticeShown = $derived(
    combineLatest([data.notices.shown, reloadOffered]).pipe(
      map(([notice, isReloadOffered]) => notice ?? (isReloadOffered ? RELOAD_NOTICE : undefined))
    )
  );

  const updateRefused: Observable<unknown> = updateModules.pipe(
    switchMap(({ refused }) => refused),
    tap(() => data.notices.tell({ text: m.update_unreachable() }))
  );

  $effect(() => {
    const subscription = updateRefused.subscribe();
    return (): void => subscription.unsubscribe();
  });

  const rateHowItWas = ({ identifier }: AskedPlace, rating: number): void => {
    howWasItAnswers.next();
    data.places.open({ id: identifier, from: 'link' });
    ratingAsks.next({ place: identifier, rating });
  };
</script>

{#snippet noticeCard()}
  <NoticeCard shown={noticeShown} onAct={data.notices.act} />
{/snippet}

<MapPage>
  {#snippet search()}
    {#if $guiding}
      <OnDemand load={loadGuidance}>
        {#snippet children({ default: Guidance })}
          <Guidance
            directions={routing}
            onFinish={(): void => guidanceAsked.next(false)}
            onPass={(step): void => guidancePasses.next(step)}
            onDeviate={(): void => guidanceDeviations.next()}
            onReroute={(): void => guidanceReroutes.next()}
            timeZone={data.zone.timeZone}
            closings={data.closing.of('guidance').closings}
            barClosable={data.closing.of('guidance bar')}
            onBarHeight={data.sheetHeights.of('guidance')}
            onFollow={(follow): void => guidanceFollows.next(follow)}
            drifted={guidanceDrifts}
            onRecentre={(): void => guidanceRecentres.next()}
            voice={guidanceVoice}
            onVoice={chooseVoice}
          />
        {/snippet}
      </OnDemand>
    {:else if $directing}
      <OnDemand load={loadDirectionsFields}>
        {#snippet children({ default: DirectionsFields })}
          <DirectionsFields
            directions={routing}
            editing={fieldEdits}
            onEdit={(field): void => fieldEdits.next(field)}
            onSwap={(): void => tripSwaps.next()}
            onRemoveStop={(): void => stopRemovals.next()}
            onClose={closeDirections}
            focusings={directionsFocused}
          >
            {#snippet editor(field)}
              <SearchPlaces
                state={fieldSearch.states}
                label={fieldLabels[field]()}
                onWake={(): void => fieldWakes.next()}
                onQuery={(query): void => fieldQueries.next(query)}
                onChoose={chooseFound(field)}
                onEnter={(text): void => fieldEntries.next(text)}
                ready={browser}
                onOpen={(open): void => fieldOpenings.next(open)}
                closings={data.closing.of('directions field').closings}
                focusings={fieldFocused}
              >
                {#snippet mark(list)}
                  <ListMark icon={list.icon} colour={list.colour} />
                {/snippet}
                {#snippet suggestions()}
                  <SuggestionButton
                    name={m.directions_your_position()}
                    details={m.directions_your_position_details()}
                    onclick={chooseOwnPosition(field)}
                  >
                    {#snippet icon()}
                      <LocateIcon />
                    {/snippet}
                  </SuggestionButton>
                  <ShortcutRow
                    shortcuts={keptShortcuts}
                    onEdit={editShortcuts}
                    onOpen={chooseEnd(field)}
                    onWindow={openShortcutWindow}
                    vibrate={data.places.vibrate}
                    menu={data.closing.of('shortcut menu')}
                  />
                {/snippet}
              </SearchPlaces>
            {/snippet}
          </DirectionsFields>
        {/snippet}
      </OnDemand>
    {:else}
      <SearchPlaces
        state={placeSearch.states}
        onEnter={enter}
        onShowPlaces={enter}
        leavings={merge(placeSearch.entered, linkEntered.pipe(filter(({ kind }) => kind === 'opened')), shortcutChosen)}
        onWake={wakeSearch}
        onQuery={searchFor}
        onChoose={choosePlace('search')}
        answered={categoryNamed}
        ready={browser}
        onOpen={searchOpened}
        closings={data.closing.of('search').closings}
        focusings={searchFocused}
        typings={textsTyped}
        {typedHints}
      >
        {#snippet mark(list)}
          <ListMark icon={list.icon} colour={list.colour} />
        {/snippet}
        {#snippet lead(panel)}
          <MapLink link={mapLink.link} onChoose={chooseLink(panel)} />
          <KindNamed
            named={kindNamed}
            choice={categoryChoice}
            clock={data.hours.list.clock}
            onChoose={chooseNamed}
            onClear={(): void => panel.settle('')}
          />
        {/snippet}
        {#snippet suggestions(panel)}
          <ShortcutRow
            shortcuts={keptShortcuts}
            onEdit={editShortcuts}
            onOpen={openShortcut}
            onWindow={openShortcutWindow}
            vibrate={data.places.vibrate}
            menu={data.closing.of('shortcut menu')}
          />
          <RecentSearches {recents} onChoose={chooseRecent(panel)} onClear={clearRecents(panel)} />
          <SearchExamples {examples} onChoose={panel.type} />
          <FootLinks
            links={[
              { label: m.my_places_import_yours(), onclick: data.googleImport.ask },
              { label: m.customise_categories_open(), opens: CATEGORIES_EDITOR }
            ]}
            ready={browser}
          />
        {/snippet}
      </SearchPlaces>
    {/if}
  {/snippet}
  {#snippet kinds()}
    {#if !$directing}
      <KindSearch
        search={kindSearch}
        onChoose={chooseKind}
        onChoosePlace={choosePlace('kind list')}
        ready={browser}
        covered={listsCovered}
        onSheetHeight={data.sheetHeights.of('list')}
        closings={data.closing.of('kind list').closings}
        clock={data.hours.list.clock}
        onToggle={(filter): void => kindFilters.next(filter)}
        onMoment={(choice): void => kindMoments.next(choice)}
        onApart={(shown): void => kindApart.next(shown)}
        momentMenu={data.closing.of('moment menu')}
        choice={categoryChoice}
        onAdd={addCategory}
        myPlaces={myPlacesOpen}
        onMyPlaces={toggleMyPlaces}
      >
        {#snippet state(place)}
          <OpeningLine status={$listedStatuses.get(place.id)} />
        {/snippet}
        {#snippet passages(place, timetabled)}
          <StationRow
            id={place.id}
            {timetabled}
            viewOf={data.station.rowViewOf}
            stationOf={data.station.rowStationOf}
            timeZone={data.zone.timeZone}
          />
        {/snippet}
        {#snippet customise()}
          <CategoriesDoor editor={CATEGORIES_EDITOR} open={categoriesEditorOpen} ready={browser} />
        {/snippet}
      </KindSearch>
      <MyPlaces
        open={myPlacesOpen}
        lists={myPlacesLists}
        onEdit={editLists}
        onClose={closeMyPlaces}
        {position}
        {views}
        typeOf={knownTypeOf}
        onOpenPlace={openSaved}
        onFrame={(places): void => listsFramed.next(places)}
        covered={listsCovered}
        onSheetHeight={data.sheetHeights.of('my places')}
        closings={data.closing.of('my places').closings}
        onShare={shareList}
        received={listsReceived}
        openings={listOpenings}
        transferred={transferShown}
        transfer={{ link: transferLink, onSend: sendTransfer }}
        transferClosable={data.closing.of('transfer window')}
        backup={browser ? { ...backup, importPlaces } : undefined}
        backupClosable={data.closing.of('backup window')}
        restoreClosable={data.closing.of('restore window')}
        importClosable={data.closing.of('import window')}
        importOpenings={importAsked}
        customise={CATEGORIES_EDITOR}
        {contributionOpenings}
      >
        {#snippet contributions()}
          <OnDemand load={loadContributionsLine}>
            {#snippet children({ default: ContributionsLine })}
              <ContributionsLine contributions={contributionsShown} onOpen={(): void => contributionOpenings.next()} />
            {/snippet}
          </OnDemand>
        {/snippet}
        {#snippet contributionsScreen(onBack: () => void)}
          {#if $reviewsWanted}
            <OnDemand load={loadMyReviews}>
              {#snippet children({ default: MyReviews })}
                <MyReviews
                  reviews={reviewsShown}
                  onBack={(): void => reviewsAsked.next(false)}
                  onOpenPlace={(id: string): void => data.places.open({ id, from: 'map' })}
                />
              {/snippet}
            </OnDemand>
          {:else}
            <OnDemand load={loadMyContributions}>
              {#snippet children({ default: MyContributions })}
                <MyContributions
                  {onBack}
                  contributions={contributionsShown}
                  colour={shownColour}
                  onChoose={(colour: Colour): void => colourChoices.next(colour)}
                  toDo={toDoShown}
                  reviews={reviewsShown}
                  onOpenPlace={(id: string): void => data.places.open({ id, from: 'map' })}
                  onSeeReviews={(): void => reviewsAsked.next(true)}
                />
              {/snippet}
            </OnDemand>
          {/if}
        {/snippet}
        {#snippet shortcuts()}
          <ShortcutRow
            shortcuts={keptShortcuts}
            onEdit={editShortcuts}
            onOpen={openShortcut}
            onWindow={openShortcutWindow}
            vibrate={data.places.vibrate}
            menu={data.closing.of('shortcut menu')}
          />
        {/snippet}
      </MyPlaces>
      <ShortcutWindow
        id={SHORTCUT_WINDOW}
        requests={windowRequests}
        onEdit={editShortcuts}
        closable={data.closing.of('shortcut window')}
      />
      <CategoriesEditor
        id={CATEGORIES_EDITOR}
        choice={categoryChoice}
        onEdit={editCategories}
        onTell={tellCategoriesChanged}
        open={categoriesEditorOpen}
        closable={categoriesEditor}
        notice={noticeCard}
      />
    {/if}
  {/snippet}
  {#snippet notice()}
    {#if !$categoriesEditorOpen}
      {@render noticeCard()}
    {/if}
  {/snippet}
  {#snippet placeSheet()}
    {#if $directing && !$guiding}
      <OnDemand load={directionsSheet}>
        {#snippet children({ default: DirectionsSheet })}
          <DirectionsSheet
            directions={routing}
            onMode={chooseMode}
            onBike={chooseBike}
            onKind={(kind): void => lineKindChoices.next(kind)}
            onRoute={chooseRoute}
            onDetail={(rank): void => proposalDetails.next(rank)}
            onDeparture={(index): void => departureChoices.next(index)}
            onStep={(step): void => stepFrames.next(step)}
            onTime={(when): void => tripTimes.next(when)}
            onStop={(): void => fieldEdits.next('via')}
            onRetry={(mode): void => modeRetries.next(mode)}
            onGo={startGuidance}
            timeZone={data.zone.timeZone}
            now={(): Date => new Date()}
            timeClosable={data.closing.of('trip time window')}
            detailClosable={data.closing.of('trip detail')}
            onClose={closeDirections}
            onSheetHeight={data.sheetHeights.of('directions')}
            closings={data.closing.of('directions').closings}
            focusings={directionsFocused}
          />
        {/snippet}
      </OnDemand>
    {/if}
    <PlaceSheetCard
      covered={$directing}
      sheet={correctedSheet}
      typed={data.station.lines}
      onClose={data.places.close}
      onCopy={data.places.copy}
      onShare={data.links.share}
      vibrate={data.places.vibrate}
      onSheetHeight={data.sheetHeights.of('place')}
      closings={data.closing.of('place').closings}
      lowerings={data.station.touched}
    >
      {#snippet first()}
        <StationSections station={data.station.view} onExit={data.station.touch} timeZone={data.zone.timeZone} />
      {/snippet}
      {#snippet hours()}
        {#snippet editHours(known: boolean)}
          <OnDemand load={loadHoursButton} look="none">
            {#snippet children({ default: HoursButton })}
              <HoursButton opens={CORRECTION_WINDOW} {known} />
            {/snippet}
          </OnDemand>
        {/snippet}
        <OpeningHours hours={correctedHours} edit={isOutOfArea($correctedSheet) ? undefined : editHours} />
      {/snippet}
      {#snippet buttons()}
        <OnDemand load={loadReviewsLink} look="none">
          {#snippet children({ default: ReviewsLink })}
            <ReviewsLink reviews={placeReviews} />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet correct()}
        <OnDemand load={loadCorrectButton} look="none">
          {#snippet children({ default: CorrectButton })}
            <CorrectButton opens={CORRECTION_WINDOW} />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet footer()}
        <OnDemand load={loadCorrections}>
          {#snippet children([{ default: CorrectFooter }, { default: CorrectionWindow }, { default: ReportWindow }])}
            <CorrectFooter opens={CORRECTION_WINDOW} dateModified={FAKE_DATA_DATE} locale={getLocale()} />
            {#if correctedPlace !== undefined}
              <CorrectionWindow
                opens={CORRECTION_WINDOW}
                place={correctedPlace}
                account={openStreetMapAccount}
                {correcting}
                loadParser={loadHoursParser}
                onAsk={(ask: CorrectionAsk): void => correctionAsks.next(ask)}
                onSignIn={signInToOpenStreetMap}
                onSignOut={signOutOfOpenStreetMap}
                reports={REPORT_WINDOW}
                onReport={(reason: Reason): void => reportReason.next(reason)}
                closable={data.closing.of('correction window')}
                hoursClosable={data.closing.of('hours editor')}
                resumes={correctionResumes}
                onResumed={(): void => correctionResumes.next(undefined)}
              >
                {#snippet gained()}
                  <OnDemand load={loadPointsGain} look="none">
                    {#snippet children({ default: PointsGain })}
                      <PointsGain gain={$correctionGain} closes={CORRECTION_WINDOW} onBadges={seeBadges} />
                    {/snippet}
                  </OnDemand>
                {/snippet}
              </CorrectionWindow>
            {/if}
            {#if correctedPlace !== undefined}
              <ReportWindow
                opens={REPORT_WINDOW}
                place={correctedPlace}
                reason={$reportReason}
                {reporting}
                onSend={(ask: ReportAsk): void => reportAsks.next(ask)}
                closable={data.closing.of('report window')}
              >
                {#snippet gained()}
                  <OnDemand load={loadPointsGain} look="none">
                    {#snippet children({ default: PointsGain })}
                      <PointsGain gain={$reportGain} closes={REPORT_WINDOW} onBadges={seeBadges} />
                    {/snippet}
                  </OnDemand>
                {/snippet}
              </ReportWindow>
            {/if}
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet secondary()}
        <OnDemand load={loadReportReminder} look="none">
          {#snippet children({ default: ReportReminder })}
            <ReportReminder reportedOn={$recalledReport} locale={getLocale()} />
          {/snippet}
        </OnDemand>
        <OnDemand load={loadNearbyReview} look="none">
          {#snippet children({ default: NearbyReview })}
            <NearbyReview reviews={placeReviews} opens={REVIEW_WINDOW} />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet reviews()}
        <OnDemand load={loadReviewsSection}>
          {#snippet children([{ default: Reviews }, { default: ReviewWindow }])}
            <Reviews reviews={placeReviews} opens={REVIEW_WINDOW} today={$reviewDay ?? ''}>
              {#snippet photos(paths: readonly string[])}
                <PhotoStrip
                  photos={of(paths)}
                  name={openedPlaceOf($placeSheetState)?.name ?? ''}
                  source={photoSource}
                  closable={data.closing.of('photo viewer')}
                />
              {/snippet}
            </Reviews>
            <ReviewWindow
              opens={REVIEW_WINDOW}
              name={openedPlaceOf($placeSheetState)?.name ?? ''}
              place={openedPlaceOf($placeSheetState)?.id}
              yours={$placeReviews.status === 'rated' ? $placeReviews.yours : undefined}
              {reviewing}
              onAsk={(ask: Ask): void => reviewAsks.next(ask)}
              closable={data.closing.of('review window')}
              asks={ratingAsks}
              onAsked={(): void => ratingAsks.next(undefined)}
            />
          {/snippet}
        </OnDemand>
        <OnDemand load={loadLevelWindow} look="none">
          {#snippet children({ default: LevelWindow })}
            <LevelWindow
              opens={LEVEL_WINDOW}
              levels={levelUps}
              colour={shownColour}
              onChoose={(colour: Colour): void => colourChoices.next(colour)}
              closable={data.closing.of('level window')}
            />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet freshness()}
        <PlaceFreshness glance={glanced} closable={data.closing.of('place window')} />
      {/snippet}
      {#snippet glance()}
        <PlaceGlance glance={glanced}>
          {#snippet hours()}
            <OpeningStatus hours={correctedHours} />
          {/snippet}
        </PlaceGlance>
      {/snippet}
      {#snippet photos(name: string)}
        <PhotoStrip photos={placePhotos} {name} source={photoSource} closable={data.closing.of('photo viewer')} />
      {/snippet}
      {#snippet save(place: SavedPlace)}
        <SavePlace look="button" lists={placeLists} {place} opens={SAVE_WINDOW} shortcuts={shortcutsNamedFor} />
      {/snippet}
      {#snippet directions(place: SheetPlace)}
        <OnDemand load={loadDirectionsButton} look="tile">
          {#snippet children({ default: DirectionsButton })}
            <DirectionsButton
              suggestion={shownSuggestionTo(place.coordinates)}
              onOpen={openDirections(reviewable(place))}
              focusings={directionsLeft}
            />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet saved(place: SavedPlace)}
        <SavePlace look="pill" lists={placeLists} {place} opens={SAVE_WINDOW} shortcuts={shortcutsNamedFor} />
      {/snippet}
    </PlaceSheetCard>
    <SaveWindow
      id={SAVE_WINDOW}
      lists={placeLists}
      place={openedPlaceOf($correctedSheet) ?? savableIn($inspectedSpotState, () => $addressLine)}
      onEdit={editLists}
      closable={data.closing.of('save window')}
      onHeight={saveMeasured}
    >
      {#snippet also(place: SavedPlace)}
        <ShortcutChoices
          {place}
          shortcuts={keptShortcuts}
          dialog={SAVE_WINDOW}
          onEdit={editShortcuts}
          onOther={(chosen): void => openShortcutWindow({ kind: 'add', place: chosen })}
        />
      {/snippet}
    </SaveWindow>
  {/snippet}
  {#snippet spotSheet()}
    <SpotCard
      covered={$directing}
      spot={inspectedSpotState}
      onClose={data.spots.dismiss}
      onShare={data.links.share}
      onCopy={data.places.copy}
      vibrate={data.places.vibrate}
      onSheetHeight={data.sheetHeights.of('spot')}
      closings={data.closing.of('spot').closings}
      dateModified={FAKE_DATA_DATE}
    >
      {#snippet directions(destination: { readonly name: string; readonly coordinates: TripPoint })}
        <OnDemand load={loadDirectionsButton} look="tile">
          {#snippet children({ default: DirectionsButton })}
            <DirectionsButton
              suggestion={shownSuggestionTo(destination.coordinates)}
              onOpen={openDirections(destination)}
              focusings={directionsLeft}
            />
          {/snippet}
        </OnDemand>
      {/snippet}
      {#snippet save(place: SavedPlace)}
        <SavePlace look="button" lists={placeLists} {place} opens={SAVE_WINDOW} shortcuts={shortcutsNamedFor} />
      {/snippet}
      {#snippet saved(place: SavedPlace)}
        <SavePlace look="pill" lists={placeLists} {place} opens={SAVE_WINDOW} shortcuts={shortcutsNamedFor} />
      {/snippet}
    </SpotCard>
  {/snippet}
  {#snippet districtSheet()}
    <DistrictSheetCard
      sheet={districtSheetState}
      onClose={data.districts.close}
      onSheetHeight={data.sheetHeights.of('district')}
      closings={data.closing.of('district').closings}
    />
  {/snippet}
  {#snippet languageSuggestion()}
    <LanguageSuggestion
      suggestion={data.languageSuggestion.suggestion}
      path={page.url.pathname}
      onDismiss={data.languageSuggestion.dismiss}
    />
  {/snippet}
  {#snippet map()}
    <MapCanvas
      {scene}
      label={m.map_label()}
      onMap={(shown): void => {
        basemap.watch(shown);
        orientation.watch(shown);
      }}
      protocol={openFreeMapProtocol((url, init) => quietlyWhenOnline(() => fetch(url, init)))}
      onViewChange={(view): void => {
        views.next(view);
        movesFromNow.next(view);
      }}
      overlays={[
        placeDotsOverlay(
          (zoom$) => data.placesShown(zoom$, otherPlacesHidden(kindOnMap)).pipe(apartFromMyPlaces(myPlacesOnMap)),
          data.theme.colourScheme
        ),
        positionOverlay(located, fakeHeading()),
        (shown): Observable<unknown> =>
          fromEvent(shown.getCanvasContainer(), 'pointerdown').pipe(tap((touch) => mapTouches.next(touch))),
        (): Observable<unknown> => merge(openingView, returnToVisitor),
        kindPlacesOverlay(kindOnMap, data.theme.colourScheme, myPlacesOnMap, openPlaceId),
        myPlacesOverlay({
          places: drawnOnMap,
          open: openPlaceOnMap,
          palette: data.theme.colourScheme,
          looks: [REVIEWED_LOOK]
        }),
        hiddenLayersOverlay(otherPlacesHidden(kindOnMap), STATION_LAYERS),
        dimmedLayersOverlay(directing, [...PLACE_DOTS_LAYERS, ...STATION_LAYERS]),
        openPlaceOverlay(placeSheetState, data.theme.colourScheme),
        stationExitsOverlay(data.station.view),
        framingOverlay({
          placesOpened: merge(
            placesOpenedAt(placeSheetState),
            addressesChosenAt(chosenPlaces),
            spotsReached,
            shownAgain({ shown: placeOfSheet, covered: directing })
          ),
          exitsTouched: data.station.touched,
          spotsTouched: spotsTouched(inspectedSpotState),
          viewsOpened: merge(viewsShared, transitLinesChosen.overviews),
          districtsOpened: merge(data.districts.framed, zoneFramedAt(kindSearch)),
          placesListed: merge(placesFoundAt(kindSearch), listsFramed, reviewsFramed),
          routesShown: merge(routesFramed, guidanceLeft)
        }),
        zoomOverlay(zooms),
        jumpOverlay(pastedViews.pipe(delayWhen(() => views.pipe(take(1))))),
        trackpadOverlay,
        missedTilesOverlay(connection.pipe(filter((told) => told === 'restored'))),
        layersOverlay(layers.transitLinesOnMap, loadTransitLinesLayers, OTHER_ROUTE_LAYER),
        layersOverlay(
          bikeLanes.palette,
          (palette) => loadBikeLanesLayers({ palette, lanes: bikeLanes.lanes, basemapSource: openMapTilesId }),
          OTHER_ROUTE_LAYER
        ),
        layersOverlay(data.districts.outlined, districtOutlineLayers),
        layersOverlay(combineLatest([routesOnMap, data.theme.colourScheme]), loadRouteLayers),
        guidanceOnMap,
        routeBubblesOverlay(routing, {
          onChoose: chooseRoute,
          onStep: (step): void => stepFrames.next(step),
          takenAt: (target, point) => bikeStationAt(target, point) !== undefined
        }),
        layersOverlay(bikeStationsDrawn, () => loadBikeStationsLayers(bikeStations.stations)),
        bikeStationsAboveAll,
        inspectedSpotOverlay(inspectedSpotState, { onInspect: data.spots.inspect }),
        touchedMapOverlay({
          placeAt: (target, point) => myPlaceAt(target, point) ?? categoryPinAt(target, point) ?? placeDotAt(target, point),
          bikeStationAt,
          claimedAt: (target, point) => bikeStationAt(target, point) === undefined && routeClaims($routing, target, point),
          vibrate: data.places.vibrate,
          sheetOpen: data.spots.sheetOpen,
          picking: fieldPicking,
          directing,
          onOpenPlace: openOnMap,
          onInspect: data.spots.inspect,
          onClose: data.spots.closeSheets,
          onTakeSpot: (spot): void => spotsTaken.next(spot),
          onTakePlace: (place): void => placesTaken.next(place),
          onBikeStation: (id): void => bikeStationsTouched.next(id)
        })
      ]}
    />
  {/snippet}
  {#snippet outage()}
    <BasemapOutage outage={basemapOutage} />
  {/snippet}
  {#snippet update()}
    {#if $updateOffered !== undefined}
      <OnDemand load={loadUpdateBanner} look="none">
        {#snippet children({ default: UpdateBanner })}
          <UpdateBanner offered={updateOffered} onUpdate={askForUpdate} />
        {/snippet}
      </OnDemand>
    {/if}
  {/snippet}
  {#snippet welcome()}
    <WelcomeCard
      welcome={welcomeShown}
      privacyHref={localizeHref(resolve('/(content)/privacy'))}
      onAcknowledge={welcomeCard.acknowledge}
      ready={browser}
      onInstall={$installable ? installFromWelcome : undefined}
    />
    {#if $installExplained !== undefined}
      <OnDemand load={loadInstallSteps}>
        {#snippet children([{ default: InstallSteps }, { browserOf }])}
          <InstallSteps
            explained={installExplained}
            system={browserOf(navigator, false).system}
            {hasPlaces}
            {copyLink}
            closable={data.closing.of('install window')}
          />
        {/snippet}
      </OnDemand>
    {/if}
    {#if $installReminder}
      <OnDemand load={loadInstallReminder} look="none">
        {#snippet children({ default: InstallReminder })}
          <InstallReminder
            icon={resolve('/icons/[file]', { file: 'icon-192.png' })}
            onLater={(): void => installReminderAnswers.next()}
            onInstall={installFromReminder}
          />
        {/snippet}
      </OnDemand>
    {/if}
    {#if $howWasItShown.kind === 'asked'}
      <OnDemand load={loadHowWasIt} look="none">
        {#snippet children({ default: HowWasIt })}
          <HowWasIt question={howWasItShown} onRate={rateHowItWas} onClose={(): void => howWasItAnswers.next()} />
        {/snippet}
      </OnDemand>
    {/if}
  {/snippet}
  {#snippet streetView()}
    <StreetView
      view={data.streetView}
      sheetHeight={data.sheetHeights.tallest}
      covered={streetCovered}
      source={photoSource}
      closable={data.closing.of('photo viewer')}
    />
  {/snippet}
  {#snippet legend()}
    {#if $bikeLegendShown}
      <OnDemand load={loadBikeLegend} look="none">
        {#snippet children({ default: BikeLegend })}
          <BikeLegend unfolded={layers.bikeLegend.kept()} onUnfold={layers.bikeLegend.keep} closable={bikeWindowClosable} />
        {/snippet}
      </OnDemand>
    {/if}
  {/snippet}
  {#snippet credits()}
    <MapCredit folded={creditMap({ moves: stopsByVisitor(views) })} />
  {/snippet}
  {#snippet compass()}
    {#if $compassNorth !== undefined}
      <OnDemand load={loadCompassIcon} look="none">
        {#snippet children({ default: CompassIcon })}
          <IconButton label={m.locate_me_north()} tone="neutral" onclick={pressCompass}>
            <CompassIcon north={$compassNorth} />
          </IconButton>
        {/snippet}
      </OnDemand>
    {/if}
  {/snippet}
  {#snippet install()}
    {#if !$directing && $installation.way !== undefined}
      <IconButton label={m.install_app()} tone="strong" onclick={data.install.ask}><InstallIcon /></IconButton>
    {/if}
  {/snippet}
  {#snippet layersMenu()}
    {#if !$guiding}
      <LayersMenu closable={data.closing.of('map menu')}>
        {#snippet basemap()}
          <BasemapSwitcher basemap={layers.basemapShown} onChoose={chooseBasemap} />
        {/snippet}
        {#snippet myPlaces()}
          <MyPlacesSwitch shown={$myPlacesShown} onToggle={layers.myPlaces.keep} />
        {/snippet}
        {#snippet theme()}
          <ThemeSwitcher choice={data.theme.choice} onChoose={data.theme.choose} />
        {/snippet}
      </LayersMenu>
    {/if}
  {/snippet}
  {#snippet zoom()}
    {#if !$guiding}
      <ZoomButtons onZoom={zoomBy} ready={browser} />
    {/if}
  {/snippet}
  {#snippet locate()}
    {#if !$directing}
      <LocateButton status={located} onLocate={locateMeNow} ready={browser} />
    {/if}
  {/snippet}
</MapPage>
