import { combineLatest, distinctUntilChanged, map, type Observable, startWith, switchMap, take } from 'rxjs';

type OfferReloadPorts = {
  readonly online: () => Observable<boolean>;
};

type OfferReloadInputs = {
  readonly missed: Observable<unknown>;
  readonly busy: Observable<boolean>;
};

const offerReload =
  ({ online }: OfferReloadPorts) =>
  ({ missed, busy }: OfferReloadInputs): Observable<boolean> =>
    missed.pipe(
      take(1),
      switchMap(() => combineLatest([online(), busy])),
      map(([isOnline, isBusy]) => isOnline && !isBusy),
      startWith(false),
      distinctUntilChanged()
    );

export { offerReload };
