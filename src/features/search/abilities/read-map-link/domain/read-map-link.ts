import { catchError, defer, map, type Observable, of, shareReplay, startWith, switchMap } from 'rxjs';
import type { FindLink, SharedLink } from './linked-place';

type LoadLinkFinder = () => Observable<FindLink>;

type ReadMapLinkPorts = {
  readonly loadLinkFinder: LoadLinkFinder;
};

type ReadMapLinkInputs = {
  readonly query: Observable<string>;
  readonly entered: Observable<string>;
};

type OpenedLink = Exclude<SharedLink, { readonly kind: 'name' | 'short' }>;

type LinkEntered =
  | { readonly kind: 'opened'; readonly link: OpenedLink }
  | { readonly kind: 'searched'; readonly text: string }
  | { readonly kind: 'short' };

type ReadMapLink = {
  readonly link: Observable<SharedLink | undefined>;
  readonly entered: Observable<LinkEntered>;
};

const LOOKS_LIKE_A_LINK = /\bmaps\b|goo\.gl/iu;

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

const readMapLink = ({ loadLinkFinder }: ReadMapLinkPorts): ((inputs: ReadMapLinkInputs) => ReadMapLink) => {
  const finder = defer(loadLinkFinder).pipe(
    catchError(() => of(FINDS_NOTHING)),
    shareReplay(1)
  );
  const linkIn = (text: string): Observable<SharedLink | undefined> =>
    LOOKS_LIKE_A_LINK.test(text) ? finder.pipe(map((find) => find(text))) : of(undefined);
  return ({ query, entered }: ReadMapLinkInputs): ReadMapLink => ({
    link: query.pipe(switchMap(linkIn), startWith(undefined), shareReplay({ bufferSize: 1, refCount: true })),
    entered: entered.pipe(switchMap((text) => linkIn(text).pipe(map((link) => enteredOf(text, link)))))
  });
};

export { type LinkEntered, type LoadLinkFinder, type OpenedLink, readMapLink };
