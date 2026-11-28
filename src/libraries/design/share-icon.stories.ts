import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import ShareIcon from './share-icon.svelte';

const meta: Meta<typeof ShareIcon> = {
  component: ShareIcon
};

export default meta;

type Story = StoryObj<typeof ShareIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const SeventeenPixelsWide: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('svg')?.getBoundingClientRect().width).toBe(17);
  }
};
