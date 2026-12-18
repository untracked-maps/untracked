import { filter, fromEvent, map, type Observable, startWith } from 'rxjs';

type Page = Pick<Document, 'visibilityState'> & EventTarget;

const appReturns = (page: Page): Observable<void> =>
  fromEvent(page, 'visibilitychange').pipe(
    filter(() => page.visibilityState === 'visible'),
    map((): void => undefined),
    startWith(undefined)
  );

export { appReturns };
