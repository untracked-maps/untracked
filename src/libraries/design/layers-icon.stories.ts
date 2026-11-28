import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LayersIcon from './layers-icon.svelte';

const meta: Meta<typeof LayersIcon> = {
  component: LayersIcon
};

export default meta;

type Story = StoryObj<typeof LayersIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
