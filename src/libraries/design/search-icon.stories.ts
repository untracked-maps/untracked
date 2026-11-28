import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import SearchIcon from './search-icon.svelte';

const meta: Meta<typeof SearchIcon> = {
  component: SearchIcon
};

export default meta;

type Story = StoryObj<typeof SearchIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
