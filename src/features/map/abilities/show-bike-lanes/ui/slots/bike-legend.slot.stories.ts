import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of } from 'rxjs';
import { expect } from 'storybook/test';
import BikeLegend from './bike-legend.slot.svelte';

const meta: Meta<typeof BikeLegend> = {
  component: BikeLegend,
  args: {
    unfolded: of(true),
    onUnfold: (): void => undefined,
    closable: { onToggle: (): void => undefined, closings: NEVER }
  }
};

export default meta;

type Story = StoryObj<typeof BikeLegend>;

const folds: boolean[] = [];

const toggles: boolean[] = [];

export const NamesTheLinesAndTheSharedBikes: Story = {
  play: ({ canvas }) => {
    const lines = canvas.getAllByRole('listitem').map(({ textContent }) => textContent);
    expect(lines).toEqual(['Bike track', 'Bike or bus lane', 'Contraflow, bikes allowed', '3 Shared bikes (number available)']);
  }
};

export const IsNamedForScreenReaders: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Legend of the cycling map' })).toBeVisible();
  }
};

export const WrapsItsNamesInNarrowColumn: Story = {
  play: ({ canvas, canvasElement }) => {
    canvasElement.style.setProperty('inline-size', '14rem');
    const { scrollWidth, clientWidth } = canvas.getByRole('region');
    expect(scrollWidth).toBe(clientWidth);
  }
};

export const FoldsWhenAsked: Story = {
  args: {
    onUnfold: (unfolded: boolean): void => {
      folds.push(unfolded);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Fold the legend' }));
    expect(folds).toEqual([false]);
  }
};

export const KeepsOnlyItsButtonOnceFolded: Story = {
  args: { unfolded: of(false) },
  play: ({ canvas }) => {
    const buttons = canvas.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    expect(buttons).toEqual(['Unfold the legend of the cycling map']);
  }
};

export const TellsThatItIsFolded: Story = {
  args: { unfolded: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  }
};

export const DrawsTracksThick: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.stroke')).toHaveStyle({ borderBlockStartWidth: '4px' });
  }
};

export const TellsMoreInWindow: Story = {
  args: {
    closable: {
      onToggle: (open: boolean): void => {
        toggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Learn more' }));
    await expect(canvas.getByRole('dialog', { name: 'Cycling map' })).toHaveTextContent('Deep green: bike tracks');
  }
};

export const TellsWhenItsWindowOpens: Story = {
  args: TellsMoreInWindow.args ?? {},
  play: async ({ canvas, userEvent }) => {
    toggles.length = 0;
    await userEvent.click(canvas.getByRole('button', { name: 'Learn more' }));
    expect(toggles).toEqual([true]);
  }
};
