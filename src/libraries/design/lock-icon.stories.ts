import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LockIcon from './lock-icon.svelte';

const meta: Meta<typeof LockIcon> = {
  component: LockIcon
};

export default meta;

type Story = StoryObj<typeof LockIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
