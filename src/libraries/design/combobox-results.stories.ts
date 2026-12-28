import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import { createRawSnippet, type Snippet } from 'svelte';
import ComboboxResults from './combobox-results.svelte';

type Story = StoryObj<typeof ComboboxResults>;

const rowsOf = (height: number): Snippet =>
  createRawSnippet(() => ({
    render: (): string =>
      `<div class="panel"><div style="block-size: ${height}px"><button type="button">Row</button></div></div>`
  }));

const meta: Meta<typeof ComboboxResults> = {
  component: ComboboxResults,
  args: { open: true, children: rowsOf(300) }
};

export default meta;

const listIn = (canvasElement: HTMLElement): HTMLElement =>
  canvasElement.querySelector<HTMLElement>('.results') ?? canvasElement;

const withKeyboardFrom = (height: number): (() => void) => {
  const viewport = window.visualViewport ?? new EventTarget();
  Object.defineProperty(viewport, 'height', { value: height, configurable: true });
  viewport.dispatchEvent(new Event('resize'));
  return (): void => {
    Reflect.deleteProperty(viewport, 'height');
  };
};

const fingerAt = (target: Element, clientX: number, clientY: number): Touch =>
  new Touch({ identifier: 1, target, clientX, clientY });

const isMoveRefused = (target: Element, by: number, aside = 0): boolean => {
  target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [fingerAt(target, 100, 200)] }));
  return !target.dispatchEvent(
    new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [fingerAt(target, 100 + aside, 200 + by)] })
  );
};

const lastRowBottom = (list: HTMLElement): number => {
  list.scrollTo({ top: list.scrollHeight });
  return list.querySelector('.panel')?.getBoundingClientRect().bottom ?? Number.NaN;
};

export const TheLastRowComesAboveTheKeyboard: Story = {
  beforeEach: () => withKeyboardFrom(200),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(lastRowBottom(listIn(canvasElement))).toBeLessThanOrEqual(200));
  }
};

export const TheListIsNotShortenedByTheKeyboard: Story = {
  beforeEach: () => withKeyboardFrom(200),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(listIn(canvasElement).getBoundingClientRect().bottom).toBeGreaterThan(300));
  }
};

export const TheRoomForTheKeyboardGoesWithIt: Story = {
  play: async ({ canvasElement }) => {
    const closed = withKeyboardFrom(200);
    await waitFor(() => expect(listIn(canvasElement)).not.toHaveStyle({ paddingBlockEnd: '0px' }));
    closed();
    window.visualViewport?.dispatchEvent(new Event('resize'));
    await waitFor(() => expect(listIn(canvasElement)).toHaveStyle({ paddingBlockEnd: '0px' }));
  }
};

export const SwipeOverListThatFitsMovesNothing: Story = {
  play: ({ canvasElement }) => {
    expect(isMoveRefused(listIn(canvasElement), -40)).toBe(true);
  }
};

const sidewaysRow = createRawSnippet(() => ({
  render: (): string =>
    '<div class="panel" style="overflow-x: auto"><button type="button" style="inline-size: 3000px">Row</button></div>'
}));

export const RowScrollsToTheSide: Story = {
  args: { children: sidewaysRow },
  play: ({ canvasElement }) => {
    expect(isMoveRefused(canvasElement.querySelector('button') ?? canvasElement, 10, 60)).toBe(false);
  }
};

const wideField = createRawSnippet(() => ({
  render: (): string => `<div class="panel"><input aria-label="Long text" value="${'long text '.repeat(50)}"></div>`
}));

export const LongTextScrollsInItsField: Story = {
  args: { children: wideField },
  play: ({ canvasElement }) => {
    expect(isMoveRefused(canvasElement.querySelector('input') ?? canvasElement, 10, 60)).toBe(false);
  }
};

export const LongListScrolls: Story = {
  args: { children: rowsOf(2000) },
  play: ({ canvasElement }) => {
    expect(isMoveRefused(listIn(canvasElement), -40)).toBe(false);
  }
};

export const ClosedItLeavesThePageAlone: Story = {
  args: { open: false },
  play: ({ canvasElement }) => {
    expect(isMoveRefused(listIn(canvasElement), -40)).toBe(false);
  }
};
