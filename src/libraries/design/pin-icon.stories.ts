import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import PinIcon from './pin-icon.svelte';

const meta: Meta<typeof PinIcon> = {
  component: PinIcon
};

export default meta;

type Story = StoryObj<typeof PinIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
