import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import WarningIcon from './warning-icon.svelte';

const meta: Meta<typeof WarningIcon> = {
  component: WarningIcon
};

export default meta;

type Story = StoryObj<typeof WarningIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
