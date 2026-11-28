import { combineLatest, map, type Observable } from 'rxjs';

type Sheet = 'place' | 'district' | 'spot';

type Closers = Readonly<Record<Sheet, () => void>>;

type SheetStates = {
  readonly place: Observable<{ readonly status: string }>;
  readonly spot: Observable<{ readonly kind: string }>;
  readonly district: Observable<{ readonly status: string }>;
};

type SheetsAlone = {
  readonly opening: <Value>(sheet: Sheet, open: (value: Value) => void) => (value: Value) => void;
  readonly closeAll: () => void;
};

const othersClosed = (closers: Closers): Readonly<Record<Sheet, () => void>> => ({
  place: (): void => {
    closers.spot();
    closers.district();
  },
  spot: (): void => {
    closers.place();
    closers.district();
  },
  district: (): void => {
    closers.place();
    closers.spot();
  }
});

const sheetsAlone = (closers: Closers): SheetsAlone => ({
  opening:
    (sheet, open) =>
    (value): void => {
      othersClosed(closers)[sheet]();
      open(value);
    },
  closeAll: (): void => {
    closers.place();
    closers.district();
    closers.spot();
  }
});

const anySheetOpen = ({ place, spot, district }: SheetStates): Observable<boolean> =>
  combineLatest([place, spot, district]).pipe(
    map(
      ([placeSheet, { kind }, districtSheet]) =>
        placeSheet.status !== 'closed' || kind !== 'none' || districtSheet.status !== 'closed'
    )
  );

export { anySheetOpen, type SheetsAlone, sheetsAlone };
