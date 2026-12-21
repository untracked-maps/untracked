import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import InstallIcon from './install-icon.svelte';

const meta: Meta<typeof InstallIcon> = {
  component: InstallIcon
};

export default meta;

type Story = StoryObj<typeof InstallIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const TwentyTwoPixelsWide: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('svg')?.getBoundingClientRect().width).toBe(22);
  }
};
