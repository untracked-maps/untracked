import type { SheetHeights, SheetStop } from './sheet-heights';

type SheetEvent =
  | { readonly kind: 'measured'; readonly heights: SheetHeights }
  | { readonly kind: 'opened'; readonly stop: SheetStop }
  | { readonly kind: 'lowered'; readonly stop: SheetStop }
  | {
      readonly kind: 'touched';
      readonly x: number;
      readonly y: number;
      readonly time: number;
      readonly sideways: boolean;
      readonly scrolled: boolean;
    }
  | { readonly kind: 'moved'; readonly x: number; readonly y: number }
  | { readonly kind: 'released'; readonly time: number; readonly closable: boolean }
  | { readonly kind: 'gripped' }
  | { readonly kind: 'wheeled' };

type Finger = {
  readonly clientX: number;
  readonly clientY: number;
};

type Touched = {
  readonly time: number;
  readonly sideways: boolean;
  readonly scrolled: boolean;
};

type EventOf<Kind extends SheetEvent['kind']> = Extract<SheetEvent, { readonly kind: Kind }>;

const sheetMeasured = (heights: SheetHeights): EventOf<'measured'> => ({ kind: 'measured', heights });

const sheetOpened = (stop: SheetStop): EventOf<'opened'> => ({ kind: 'opened', stop });

const sheetLowered = (stop: SheetStop): EventOf<'lowered'> => ({ kind: 'lowered', stop });

const sheetTouched = ({ clientX, clientY }: Finger, touched: Touched): EventOf<'touched'> => ({
  kind: 'touched',
  x: clientX,
  y: clientY,
  ...touched
});

const sheetMoved = ({ clientX, clientY }: Finger): EventOf<'moved'> => ({ kind: 'moved', x: clientX, y: clientY });

const sheetReleased = (time: number, closable: boolean): EventOf<'released'> => ({ kind: 'released', time, closable });

const SHEET_GRIPPED: SheetEvent = { kind: 'gripped' };

const SHEET_WHEELED: SheetEvent = { kind: 'wheeled' };

export {
  SHEET_GRIPPED,
  SHEET_WHEELED,
  type SheetEvent,
  sheetLowered,
  sheetMeasured,
  sheetMoved,
  sheetOpened,
  sheetReleased,
  sheetTouched
};
