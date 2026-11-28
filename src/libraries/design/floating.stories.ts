import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import Floating from './floating.svelte';

const meta: Meta<typeof Floating> = {
  component: Floating,
  args: { children: createRawSnippet(() => ({ render: (): string => '<p>Over the map</p>' })) }
};

export default meta;

type Story = StoryObj<typeof Floating>;

export const ShowsItsContent: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Over the map')).toBeVisible();
  }
};

export const RoundsItsCornersLikeTheOtherCardsOverTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Over the map').parentElement).toHaveStyle({ borderRadius: '16px' });
  }
};

export const SitsOnTheSurfaceColourByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Over the map')).toHaveStyle({ color: 'rgb(28, 29, 31)' });
  }
};

export const SitsOnTheInverseSurfaceWhenAsked: Story = {
  args: { tone: 'inverse' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Over the map')).toHaveStyle({ color: 'rgb(255, 255, 255)' });
  }
};
