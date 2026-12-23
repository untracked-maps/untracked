import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CompassIcon from './compass-icon.svelte';

const meta: Meta<typeof CompassIcon> = {
  component: CompassIcon,
  args: { north: -30 }
};

export default meta;

type Story = StoryObj<typeof CompassIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const NeedleTowardsNorth: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveStyle({ rotate: '-30deg' });
  }
};
