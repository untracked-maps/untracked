import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import SwipeRow from './swipe-row.svelte';

type Context = StoryContext<ComponentProps<typeof SwipeRow>>;

const uses: string[] = [];

const meta: Meta<typeof SwipeRow> = {
  component: SwipeRow,
  args: {
    label: 'Take Chez A out',
    children: createRawSnippet(() => ({ render: (): string => '<button type="button">Chez A</button>' })),
    onUse: (): void => {
      uses.push('used');
    }
  }
};

export default meta;

type Story = StoryObj<typeof SwipeRow>;

const rowIn = ({ canvasElement }: Context): Element =>
  canvasElement.querySelector('[data-sheet-sideways]') ?? document.createElement('div');

const binIn = ({ canvas }: Context): HTMLElement => canvas.getByRole('button', { name: 'Take Chez A out' });

const nextFrame = (): Promise<unknown> => new Promise(requestAnimationFrame);

const swiped = async (context: Context, share: number): Promise<void> => {
  const row = rowIn(context);
  row.scrollTo({ left: row.clientWidth * share, behavior: 'instant' });
  await nextFrame();
  await nextFrame();
};

const countedUses = async (act: () => Promise<void>): Promise<number> => {
  const before = uses.length;
  await act();
  return uses.length - before;
};

export const HidesItsBin: Story = {
  play: (context) => {
    expect(binIn(context).getBoundingClientRect().left).toBeGreaterThanOrEqual(rowIn(context).getBoundingClientRect().right);
  }
};

export const UncoversItsBinOnceSwipedLittle: Story = {
  play: async (context) => {
    await swiped(context, 0.2);
    await waitFor(() =>
      expect(Math.round(binIn(context).getBoundingClientRect().right)).toBe(
        Math.round(rowIn(context).getBoundingClientRect().right)
      )
    );
  }
};

export const DoesNothingOnceSwipedLittle: Story = {
  play: async (context) => {
    expect(await countedUses(() => swiped(context, 0.2))).toBe(0);
  }
};

export const ActsOnceSwipedToTheEnd: Story = {
  play: async (context) => {
    expect(await countedUses(() => swiped(context, 1))).toBe(1);
  }
};

export const ActsWhenItsBinIsTouched: Story = {
  play: async (context) => {
    await swiped(context, 0.2);
    expect(await countedUses(() => context.userEvent.click(binIn(context)))).toBe(1);
  }
};

export const ComesBackOnceUsed: Story = {
  play: async (context) => {
    await swiped(context, 1);
    expect(rowIn(context).scrollLeft).toBe(0);
  }
};

export const LeavesItsBinOutOfTheTabs: Story = {
  play: async (context) => {
    await context.userEvent.tab();
    await context.userEvent.tab();
    await expect(binIn(context)).not.toHaveFocus();
  }
};

export const StaysStillWhenAnArrowIsPressed: Story = {
  play: ({ canvas }) => {
    const press = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    canvas.getByRole('button', { name: 'Chez A' }).dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  }
};

export const LeavesTheOtherKeysToTheirUse: Story = {
  play: ({ canvas }) => {
    const press = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    canvas.getByRole('button', { name: 'Chez A' }).dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  }
};

export const OpensTheWindowNamed: Story = {
  args: { opens: 'deletion' },
  play: async (context) => {
    await expect(binIn(context)).toHaveAttribute('commandfor', 'deletion');
  }
};
