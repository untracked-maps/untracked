import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import ClockIcon from './clock-icon.svelte';

const meta: Meta<typeof ClockIcon> = {
  component: ClockIcon
};

export default meta;

type Story = StoryObj<typeof ClockIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
