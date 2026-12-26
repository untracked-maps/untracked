import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, fireEvent, waitFor } from 'storybook/test';
import { createRawSnippet, type Snippet } from 'svelte';
import AppFrame from './app-frame.svelte';

const text = (content: string): Snippet => createRawSnippet(() => ({ render: (): string => `<p>${content}</p>` }));

const block = (height: number, marks = ''): string => `<div ${marks} style="block-size: ${height}px">Block</div>`;

const topBar = (height: number): string =>
  `<div data-sheet-top style="position: fixed; inset-block-start: 0; block-size: ${height}px">Bar</div>`;

const main = (content: string): Snippet => createRawSnippet(() => ({ render: (): string => `<div>${content}</div>` }));

const footer = (canvasElement: HTMLElement): HTMLElement | null => canvasElement.querySelector('footer');

const meta: Meta<typeof AppFrame> = {
  component: AppFrame,
  args: { children: text('Content'), bottom: text('Bottom') }
};

export default meta;

type Story = StoryObj<typeof AppFrame>;

const overSheet: Story = {
  args: { children: main(block(10)), bottom: createRawSnippet(() => ({ render: (): string => block(48) })) },
  globals: { viewport: { value: 'phone' } }
};

export const PutsTheContentInTheMainLandmark: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('main')).toHaveTextContent('Content'));
  }
};

export const PutsTheBottomInTheFooterLandmark: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('contentinfo')).toHaveTextContent('Bottom'));
  }
};

export const KeepsTheBottomOnTheInlineEnd: Story = {
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByText('Bottom').getBoundingClientRect().right).toBe(
        canvas.getByRole('contentinfo').getBoundingClientRect().right
      )
    );
  }
};

export const RestsInPlaceWithoutBottomSheet: Story = {
  ...overSheet,
  args: { ...overSheet.args, sheetHeight: 0 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ translate: '0px' }));
  }
};

export const RisesAboveBottomSheet: Story = {
  ...overSheet,
  args: { ...overSheet.args, sheetHeight: 150 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ translate: '0px -138px' }));
  }
};

export const StaysVisibleWhileItFitsAboveTheSheet: Story = {
  ...overSheet,
  args: { ...overSheet.args, sheetHeight: 150 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'visible' }));
  }
};

export const HidesWhenItNoLongerFitsAboveTheSheet: Story = {
  ...overSheet,
  args: { ...overSheet.args, sheetHeight: 789 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const FitsExactlyBetweenTheSheetAndTheTopOfTheScreen: Story = {
  ...overSheet,
  args: { ...overSheet.args, sheetHeight: 788 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'visible' }));
  }
};

export const CountsWhatThePageStacksAboveTheFooter: Story = {
  ...overSheet,
  args: { ...overSheet.args, children: main(block(640, 'data-sheet-stack')), sheetHeight: 150 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const HidesOnceWhatThePageStacksGrowsTooTall: Story = {
  ...overSheet,
  args: { ...overSheet.args, children: main(block(10, 'data-sheet-stack data-testid="stack"')), sheetHeight: 150 },
  play: async ({ canvas, canvasElement }) => {
    canvas.getByTestId('stack').style.setProperty('block-size', '640px');
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const LeavesRoomForTheTopBarThePageMarks: Story = {
  ...overSheet,
  args: { ...overSheet.args, children: main(topBar(700)), sheetHeight: 150 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const LeavesRoomForTheLowestOfTheTopBars: Story = {
  ...overSheet,
  args: { ...overSheet.args, children: main([100, 700, 50].map(topBar).join('')), sheetHeight: 150 },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const ShowsAgainOnceTheSheetIsLowEnough: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ args, canvasElement, mount }) => {
    await mount(AppFrame, { props: { ...args, sheetHeight: 800 } });
    await mount(AppFrame, { props: { ...args, sheetHeight: 150 } });
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ visibility: 'visible' }));
  }
};

export const FollowsTheSheetWhenItGrows: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ args, canvasElement, mount }) => {
    await mount(AppFrame, { props: { ...args, sheetHeight: 150 } });
    await mount(AppFrame, { props: { ...args, sheetHeight: 388 } });
    await waitFor(() => expect(footer(canvasElement)).toHaveStyle({ translate: '0px -376px' }));
  }
};

export const StaysWithinNarrowPhoneScreenWhateverItsContent: Story = {
  args: { children: main(`<div style="inline-size: max-content; white-space: nowrap">${'Wide '.repeat(200)}</div>`) },
  globals: { viewport: { value: 'narrowPhone' } },
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole('main').getBoundingClientRect().right).toBeLessThanOrEqual(document.documentElement.clientWidth)
    );
  }
};

const root = document.documentElement;

export const TellsThePointerIsInUseOncePressed: Story = {
  play: async ({ canvas }) => {
    await fireEvent.pointerDown(canvas.getByText('Content'));
    await expect(root).toHaveAttribute('data-pointed');
  }
};

export const TellsTheKeyboardIsInUseOnceItMovesTheFocus: Story = {
  play: async ({ canvas }) => {
    await fireEvent.pointerDown(canvas.getByText('Content'));
    await fireEvent.keyDown(canvas.getByText('Content'), { key: 'Tab' });
    await expect(root).not.toHaveAttribute('data-pointed');
  }
};

export const TypingLeavesThePointerInUse: Story = {
  play: async ({ canvas }) => {
    await fireEvent.pointerDown(canvas.getByText('Content'));
    await fireEvent.keyDown(canvas.getByText('Content'), { key: 'a' });
    await expect(root).toHaveAttribute('data-pointed');
  }
};

export const StartsItsContentBelowWhatCoversTheTopOfTheScreen: Story = {
  beforeEach: ({ canvasElement }) => {
    canvasElement.style.setProperty('--covered-top', '103px');
    return (): void => {
      canvasElement.style.removeProperty('--covered-top');
    };
  },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() =>
      expect(canvas.getByRole('main').getBoundingClientRect().top - canvasElement.getBoundingClientRect().top).toBe(103)
    );
  }
};
