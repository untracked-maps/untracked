import {
  concat,
  concatMap,
  distinctUntilChanged,
  EMPTY,
  filter,
  ignoreElements,
  map,
  merge,
  type Observable,
  of,
  scan,
  withLatestFrom
} from 'rxjs';

const CLOSING_ORDER = [
  'about',
  'install window',
  'photo viewer',
  'shortcut window',
  'save window',
  'transfer window',
  'backup window',
  'restore window',
  'import window',
  'level window',
  'review window',
  'report window',
  'hours editor',
  'correction window',
  'guidance bar',
  'guidance',
  'bike map window',
  'map menu',
  'trip time window',
  'directions field',
  'categories editor',
  'place window',
  'trip detail',
  'directions',
  'spot',
  'place',
  'district',
  'moment menu',
  'shortcut menu',
  'my places',
  'kind list',
  'search'
] as const;

type Closable = (typeof CLOSING_ORDER)[number];

type Report = {
  readonly element: Closable;
  readonly open: boolean;
};

type HistoryEntry = {
  readonly add: () => Observable<unknown>;
  readonly leave: () => Observable<unknown>;
};

type CloseWhatIsOpenPorts = {
  readonly entry: HistoryEntry;
};

type CloseWhatIsOpenInputs = {
  readonly reports: Observable<Report>;
  readonly escapes: Observable<unknown>;
  readonly steps: Observable<unknown>;
  readonly departures: Observable<unknown>;
};

type Happening =
  | { readonly kind: 'reported'; readonly report: Report }
  | { readonly kind: 'escaped' }
  | { readonly kind: 'stepped' }
  | { readonly kind: 'departed' };

type EntryChange = keyof HistoryEntry;

type State = {
  readonly open: readonly Closable[];
  readonly entryAdded: boolean;
  readonly leaving: boolean;
  readonly closing?: Closable;
  readonly entryChange?: EntryChange;
};

type Kept = Pick<State, 'open' | 'entryAdded' | 'leaving'>;

const NOTHING_OPEN: State = { open: [], entryAdded: false, leaving: false };

const ESCAPED: Happening = { kind: 'escaped' };

const STEPPED: Happening = { kind: 'stepped' };

const DEPARTED: Happening = { kind: 'departed' };

const reported = (report: Report): Happening => ({ kind: 'reported', report });

const without = (open: readonly Closable[], element: Closable | undefined): readonly Closable[] =>
  open.filter((other) => other !== element);

const openAfter = (open: readonly Closable[], report: Report): readonly Closable[] =>
  report.open ? [...open, report.element] : without(open, report.element);

const topOf = (open: readonly Closable[]): Closable | undefined => CLOSING_ORDER.find((element) => open.includes(element));

const closingTop = (kept: Kept): State => {
  const top = topOf(kept.open);
  return top === undefined ? kept : { ...kept, closing: top };
};

const withEntryFor = (state: State, open: readonly Closable[]): State =>
  open.length > 0 ? { ...state, entryAdded: true, entryChange: 'add' } : state;

const afterReport = ({ entryAdded, leaving }: Kept, open: readonly Closable[]): State => {
  if (!entryAdded) {
    return withEntryFor({ open, entryAdded, leaving }, open);
  }
  return open.length === 0 && !leaving
    ? { open, entryAdded, leaving: true, entryChange: 'leave' }
    : { open, entryAdded, leaving };
};

const afterStep = ({ open, leaving }: Kept): State => {
  const stepped = { open, entryAdded: false, leaving: false };
  const state: State = leaving ? stepped : closingTop(stepped);
  return withEntryFor(state, without(open, state.closing));
};

const afterDeparture = (kept: Kept): State => ({ ...closingTop(kept), ...afterReport(kept, NOTHING_OPEN.open) });

const next = ({ open, entryAdded, leaving }: State, happening: Happening): State => {
  if (happening.kind === 'reported') {
    return afterReport({ open, entryAdded, leaving }, openAfter(open, happening.report));
  }
  if (happening.kind === 'departed') {
    return afterDeparture({ open, entryAdded, leaving });
  }
  return happening.kind === 'escaped' ? closingTop({ open, entryAdded, leaving }) : afterStep({ open, entryAdded, leaving });
};

const applied =
  (entry: HistoryEntry) =>
  ({ entryChange, closing }: State): Observable<Closable> =>
    concat(
      entryChange === undefined ? EMPTY : entry[entryChange]().pipe(ignoreElements()),
      closing === undefined ? EMPTY : of(closing)
    );

const closeWhatIsOpen =
  ({ entry }: CloseWhatIsOpenPorts) =>
  ({ reports, escapes, steps, departures }: CloseWhatIsOpenInputs): Observable<Closable> =>
    merge(
      reports.pipe(map(reported)),
      escapes.pipe(map(() => ESCAPED)),
      steps.pipe(map(() => STEPPED)),
      departures.pipe(map(() => DEPARTED))
    ).pipe(scan(next, NOTHING_OPEN), concatMap(applied(entry)));

const inClosingOrder = (open: readonly Closable[]): readonly Closable[] =>
  CLOSING_ORDER.filter((element) => open.includes(element));

const everythingOpen = (reports: Observable<Report>, asks: Observable<unknown>): Observable<Closable> =>
  asks.pipe(
    withLatestFrom(reports.pipe(scan(openAfter, NOTHING_OPEN.open))),
    concatMap(([, open]) => inClosingOrder(open))
  );

const anythingOpen = (reports: Observable<Report>): Observable<boolean> =>
  reports.pipe(
    scan(openAfter, NOTHING_OPEN.open),
    map((open) => open.length > 0),
    distinctUntilChanged()
  );

type Opened = Pick<State, 'open'> & { readonly opening?: Closable };

const openedAfter = ({ open }: Opened, report: Report): Opened => {
  const after = { open: openAfter(open, report) };
  return report.open && !open.includes(report.element) ? { ...after, opening: report.element } : after;
};

const openings = (reports: Observable<Report>): Observable<Closable> =>
  reports.pipe(
    scan(openedAfter, NOTHING_OPEN),
    map(({ opening }) => opening),
    filter((opening) => opening !== undefined)
  );

export { anythingOpen, type Closable, closeWhatIsOpen, everythingOpen, type HistoryEntry, openings, type Report };
