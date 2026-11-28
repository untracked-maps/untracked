import type { StoryContext, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import { type ComponentProps, createRawSnippet, type Snippet } from 'svelte';
import type BottomSheet from './bottom-sheet.svelte';

type Point = readonly [x: number, y: number];

type SheetContext = StoryContext<ComponentProps<typeof BottomSheet>>;

const SHEET_LABELS = {
  growLabel: 'Enlarge the sheet',
  reduceLabel: 'Reduce the sheet',
  contentLabel: 'Sheet content'
} as const;

const sheetContent = (height: number, inner = '<span>Details</span>'): Snippet =>
  createRawSnippet(() => ({ render: (): string => `<div style="block-size: ${height}px">${inner}</div>` }));

const sheetIn = ({ canvasElement }: SheetContext): HTMLElement =>
  canvasElement.querySelector<HTMLElement>('.sheet') ?? document.body;

const scrollerIn = ({ canvasElement }: SheetContext): HTMLElement =>
  canvasElement.querySelector<HTMLElement>('.scroller') ?? document.body;

const sheetTall = (context: SheetContext, blockSize: string): Promise<void> =>
  waitFor(() => expect(sheetIn(context)).toHaveStyle({ blockSize }));

const finger = (type: string, on: Element, points: readonly Point[]): boolean =>
  on.dispatchEvent(
    new TouchEvent(type, {
      bubbles: true,
      touches: points.map(([clientX, clientY], identifier) => new Touch({ identifier, target: on, clientX, clientY }))
    })
  );

const dragged = async (context: SheetContext, from: Point, to: Point, on = 'Details'): Promise<void> => {
  await waitFor(() => expect(sheetIn(context)).not.toHaveStyle({ blockSize: '0px' }));
  finger('touchstart', context.canvas.getByText(on), [from]);
  finger('touchmove', context.canvas.getByText(on), [to]);
};

type SheetStory = StoryObj<typeof BottomSheet>;

const ON_PHONE: { readonly viewport: { readonly value: string } } = { viewport: { value: 'phone' } };

const FULL: SheetStory = { args: { opening: 'full' } };

const SIDEWAYS_SHEET: ComponentProps<typeof BottomSheet> = {
  ...SHEET_LABELS,
  children: sheetContent(2000, '<p><a href="/">Details</a></p><p data-sheet-sideways>Photos</p>')
};

const sheetShown = (context: SheetContext): Promise<void> =>
  waitFor(() => expect(sheetIn(context)).not.toHaveStyle({ blockSize: '0px' }));

const wheeled = (context: SheetContext, deltaY: number): boolean =>
  scrollerIn(context).dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY }));

const clicked = ({ canvas }: SheetContext, name: string): boolean =>
  canvas.getByRole('button', { name }).dispatchEvent(new MouseEvent('click', { bubbles: true }));

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

export {
  clicked,
  dragged,
  FULL,
  finger,
  ON_PHONE,
  pause,
  SHEET_LABELS,
  type SheetContext,
  SIDEWAYS_SHEET,
  scrollerIn,
  sheetContent,
  sheetIn,
  sheetShown,
  sheetTall,
  wheeled
};
