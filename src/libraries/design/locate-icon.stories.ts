import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LocateIcon from './locate-icon.svelte';

const meta: Meta<typeof LocateIcon> = {
  component: LocateIcon
};

export default meta;

type Story = StoryObj<typeof LocateIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
