import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import SignpostIcon from './signpost-icon.svelte';

const meta: Meta<typeof SignpostIcon> = {
  component: SignpostIcon
};

export default meta;

type Story = StoryObj<typeof SignpostIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
