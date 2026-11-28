import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CloseIcon from './close-icon.svelte';

const meta: Meta<typeof CloseIcon> = {
  component: CloseIcon
};

export default meta;

type Story = StoryObj<typeof CloseIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
