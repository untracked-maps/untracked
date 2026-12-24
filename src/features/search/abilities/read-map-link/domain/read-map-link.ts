import { catchError, defer, map, type Observable, of, shareReplay, startWith, switchMap } from 'rxjs';
import type { FindLink, SharedLink } from './linked-place';

type LoadLinkFinder = () => Observable<FindLink>;

type ReadMapLinkPorts = {
  readonly loadLinkFinder: LoadLinkFinder;
};

type ReadMapLinkInputs = {
  readonly query: Observable<string>;
  readonly entered: Observable<string>;
  readonly received: Observable<string>;
};

type OpenedLink = Exclude<SharedLink, { readonly kind: 'name' | 'short' }>;

type LinkEntered =
  | { readonly kind: 'opened'; readonly link: OpenedLink }
  | { readonly kind: 'searched'; readonly text: string }
  | { readonly kind: 'short' };

type ReadMapLink = {
  readonly link: Observable<SharedLink | undefined>;
  readonly entered: Observable<LinkEntered>;
  readonly received: Observable<LinkEntered>;
};

const LOOKS_LIKE_A_LINK = /\bmaps\b|goo\.gl/iu;

const COORDINATES = /^ *-?\d+\.\d+, *-?\d+\.\d+ *$/u;

const ANY_LINK = /https?:\/\/\S+/giu;

const isRead = (text: string): boolean => LOOKS_LIKE_A_LINK.test(text) || COORDINATES.test(text);

const FINDS_NOTHING: FindLink = () => undefined;

const enteredOf = (text: string, link: SharedLink | undefined): LinkEntered => {
  if (link === undefined) {
    return { kind: 'searched', text };
  }
  if (link.kind === 'name') {
    return { kind: 'searched', text: link.name };
  }
  return link.kind === 'short' ? link : { kind: 'opened', link };
};

const receivedOf = (text: string, link: SharedLink | undefined): LinkEntered => {
  const words = text.replaceAll(ANY_LINK, '').trim();
  return link?.kind === 'short' && words !== '' ? { kind: 'searched', text: words } : enteredOf(text, link);
};

const readMapLink = ({ loadLinkFinder }: ReadMapLinkPorts): ((inputs: ReadMapLinkInputs) => ReadMapLink) => {
  const finder = defer(loadLinkFinder).pipe(
    catchError(() => of(FINDS_NOTHING)),
    shareReplay(1)
  );
  const linkIn = (text: string): Observable<SharedLink | undefined> =>
    isRead(text) ? finder.pipe(map((find) => find(text))) : of(undefined);
  const read =
    (outcomeOf: typeof enteredOf) =>
    (text: string): Observable<LinkEntered> =>
      linkIn(text).pipe(map((link) => outcomeOf(text, link)));
  return ({ query, entered, received }: ReadMapLinkInputs): ReadMapLink => ({
    link: query.pipe(switchMap(linkIn), startWith(undefined), shareReplay({ bufferSize: 1, refCount: true })),
    entered: entered.pipe(switchMap(read(enteredOf))),
    received: received.pipe(switchMap(read(receivedOf)))
  });
};

export { type LinkEntered, type LoadLinkFinder, type OpenedLink, readMapLink };
