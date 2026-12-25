import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import ChevronIcon from './chevron-icon.svelte';

const meta: Meta<typeof ChevronIcon> = {
  component: ChevronIcon
};

export default meta;

type Story = StoryObj<typeof ChevronIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
