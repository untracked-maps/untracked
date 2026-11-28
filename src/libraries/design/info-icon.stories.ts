import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import InfoIcon from './info-icon.svelte';

const meta: Meta<typeof InfoIcon> = {
  component: InfoIcon
};

export default meta;

type Story = StoryObj<typeof InfoIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
