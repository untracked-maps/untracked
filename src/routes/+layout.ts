import {
  BehaviorSubject,
  defer,
  filter,
  merge,
  NEVER,
  type Observable,
  of,
  ReplaySubject,
  Subject,
  share,
  switchMap,
  take
} from 'rxjs';
import { INSTALL_OFFER } from '#configuration/installation';
import { THEME_STORAGE_KEY } from '#configuration/theme';
import {
  type ColourScheme,
  chooseTheme,
  type ThemeChoice
} from '#features/appearance/abilities/choose-theme/domain/choose-theme';
import { localThemeChoice } from '#features/appearance/abilities/choose-theme/implementation/browser/local-theme-choice';
import { browserPreferredColourScheme } from '#features/appearance/abilities/choose-theme/implementation/browser/preferred-colour-scheme';
import type { Installation } from '#features/installation/abilities/install-app/domain/install-app';
import { suggestLanguage } from '#features/languages/abilities/suggest-language/domain/suggest-language';
import { localDismissal } from '#features/languages/abilities/suggest-language/implementation/browser/local-dismissal';
import { browserPreferredLanguages } from '#features/languages/abilities/suggest-language/implementation/browser/preferred-languages';
import {
  anythingOpen,
  type Closable,
  closeWhatIsOpen,
  everythingOpen,
  openings,
  type Report
} from '#features/navigation/abilities/close-what-is-open/domain/close-what-is-open';
import { escapePresses } from '#features/navigation/abilities/close-what-is-open/implementation/browser/escape-presses';
import { historyEntry } from '#features/navigation/abilities/close-what-is-open/implementation/browser/history-entry';
import { historySteps } from '#features/navigation/abilities/close-what-is-open/implementation/browser/history-steps';
import { getLocale, locales } from '#i18n/runtime';
import { type Closable as ClosableElement, NEVER_ASKED } from '#libraries/design/closable';
import { type DeviceStorage, deviceStorage, storageInMemory } from '#libraries/device-storage/device-storage';
import { loadsMissedIn } from '#libraries/network/network';
import { whenOnline } from '#libraries/network/when-online';
import { browser } from '$app/env';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import type { LayoutLoad } from './$types';

type DeviceStorages = {
  readonly local: DeviceStorage;
  readonly session: DeviceStorage;
};

const storagesOnThisDevice = (): DeviceStorages => ({
  local: deviceStorage(() => localStorage),
  session: deviceStorage(() => sessionStorage)
});

const storagesWhilePrerendering = (): DeviceStorages => ({ local: storageInMemory(), session: storageInMemory() });

type Theme = {
  readonly choice: Observable<ThemeChoice>;
  readonly choose: (choice: ThemeChoice) => void;
  readonly colourScheme: Observable<ColourScheme>;
};

const themeOnThisDevice = (local: DeviceStorage): Theme => {
  const themeChoice = localThemeChoice(local, THEME_STORAGE_KEY);
  return {
    choice: themeChoice.chosenTheme(),
    choose: themeChoice.choose,
    colourScheme: chooseTheme({
      chosenTheme: themeChoice.chosenTheme,
      preferredColourScheme: browserPreferredColourScheme(globalThis)
    })()
  };
};

type LanguageSuggestion = {
  readonly suggestion: Observable<string | undefined>;
  readonly dismiss: () => void;
};

const languageSuggestionOnThisDevice = (local: DeviceStorage): LanguageSuggestion => {
  const dismissal = localDismissal(local);
  return {
    suggestion: suggestLanguage({ preferredLanguages: browserPreferredLanguages(navigator), dismissed: dismissal.dismissed })(
      locales,
      getLocale()
    ),
    dismiss: dismissal.dismiss
  };
};

const languageSuggestionWhilePrerendering: LanguageSuggestion = { suggestion: of(undefined), dismiss: () => undefined };

const themeWhilePrerendering: Theme = { choice: of('system'), choose: () => undefined, colourScheme: NEVER };

type BottomSheets = {
  readonly height: Observable<number>;
  readonly show: (height: number) => void;
};

const bottomSheets = (): BottomSheets => {
  const heights = new BehaviorSubject(0);
  return { height: heights, show: (height) => heights.next(height) };
};

type TripShown = {
  readonly shown: Observable<boolean>;
  readonly show: (shown: boolean) => void;
};

const tripShown = (): TripShown => {
  const shown = new BehaviorSubject(false);
  return { shown, show: (now) => shown.next(now) };
};

type GoogleImport = {
  readonly asked: Observable<void>;
  readonly ask: () => void;
};

const googleImport = (): GoogleImport => {
  const asked = new Subject<void>();
  return { asked, ask: () => asked.next() };
};

type Install = {
  readonly installation: Observable<Installation>;
  readonly happenings: Observable<Installation>;
  readonly ask: () => void;
};

const NOT_INSTALLABLE: Installation = {};

const installOnThisDevice = (): Install => {
  const asks = new Subject<void>();
  const installation = new BehaviorSubject(NOT_INSTALLABLE);
  const happenings = new Subject<Installation>();
  happenings.subscribe(installation);
  defer(() =>
    Promise.all([
      whenOnline(() => import('#features/installation/abilities/install-app/domain/install-app')),
      whenOnline(() => import('#features/installation/abilities/install-app/implementation/browser/installation-in-browser')),
      whenOnline(() => import('#features/installation/abilities/receive-share/domain/receive-share')),
      whenOnline(() => import('#features/installation/abilities/receive-share/implementation/browser/share-worker-in-browser'))
    ])
  )
    .pipe(
      switchMap(([{ installApp }, { installationInBrowser }, { prepareToReceive }, { shareWorkerInBrowser }]) => {
        const ports = installationInBrowser(globalThis, INSTALL_OFFER);
        const prepare = shareWorkerInBrowser(navigator.serviceWorker, resolve('/'));
        return merge(installApp(ports)({ asks }), prepareToReceive({ ...ports, prepare })());
      })
    )
    .subscribe(happenings);
  return { installation, happenings, ask: () => asks.next() };
};

const installWhilePrerendering: Install = {
  installation: of(NOT_INSTALLABLE),
  happenings: NEVER,
  ask: () => undefined
};

const partsMissedInThisBrowser = (): Observable<unknown> => {
  const missed = new ReplaySubject<unknown>(1);
  loadsMissedIn(globalThis).subscribe(missed);
  return missed;
};

type Closing = {
  readonly of: (element: Closable) => ClosableElement;
  readonly closings: Observable<Closable>;
  readonly steps: Observable<unknown>;
  readonly openings: Observable<Closable>;
  readonly closeAll: () => void;
  readonly leaveFor: (page: URL) => void;
  readonly anythingOpen: Observable<boolean>;
};

const addHistoryEntry = (): Promise<void> => goto(location.href, { shallow: true });

const goTo = (page: URL): Promise<void> => goto(page, { replace: page.href === location.href });

const closingInThisBrowser = (): Closing => {
  const reports = new Subject<Report>();
  const departures = new Subject<void>();
  const isAnythingOpen = new BehaviorSubject(false);
  anythingOpen(reports).subscribe(isAnythingOpen);
  const opened = new Subject<Closable>();
  openings(reports).subscribe(opened);
  const clearances = new Subject<void>();
  const steps = historySteps(globalThis).pipe(share());
  const closings = merge(
    closeWhatIsOpen({ entry: historyEntry(addHistoryEntry, history) })({
      reports,
      escapes: escapePresses(globalThis),
      steps,
      departures
    }),
    everythingOpen(reports, clearances)
  ).pipe(share());
  return {
    of: (element) => ({
      onToggle: (open) => reports.next({ element, open }),
      closings: closings.pipe(filter((closing) => closing === element))
    }),
    closings,
    steps,
    openings: opened,
    closeAll: (): void => clearances.next(),
    leaveFor: (page): void => {
      steps.pipe(take(1)).subscribe(() => goTo(page));
      departures.next();
    },
    anythingOpen: isAnythingOpen
  };
};

const closingWhilePrerendering: Closing = {
  of: () => NEVER_ASKED,
  closings: NEVER,
  steps: NEVER,
  openings: NEVER,
  closeAll: () => undefined,
  leaveFor: () => undefined,
  anythingOpen: of(false)
};

export const prerender = true;

export const load: LayoutLoad = (): {
  readonly storages: DeviceStorages;
  readonly theme: Theme;
  readonly languageSuggestion: LanguageSuggestion;
  readonly sheets: BottomSheets;
  readonly trip: TripShown;
  readonly closing: Closing;
  readonly googleImport: GoogleImport;
  readonly install: Install;
  readonly partsMissed: Observable<unknown>;
} => {
  const storages = browser ? storagesOnThisDevice() : storagesWhilePrerendering();
  return {
    storages,
    partsMissed: browser ? partsMissedInThisBrowser() : NEVER,
    install: browser ? installOnThisDevice() : installWhilePrerendering,
    googleImport: googleImport(),
    closing: browser ? closingInThisBrowser() : closingWhilePrerendering,
    sheets: bottomSheets(),
    trip: tripShown(),
    theme: browser ? themeOnThisDevice(storages.local) : themeWhilePrerendering,
    languageSuggestion: browser ? languageSuggestionOnThisDevice(storages.local) : languageSuggestionWhilePrerendering
  };
};
