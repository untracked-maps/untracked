import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CloseButton from './close-button.svelte';

const meta: Meta<typeof CloseButton> = {
  component: CloseButton
};

export default meta;

type Story = StoryObj<typeof CloseButton>;

export const ClosesTheElementItControls: Story = {
  args: { label: 'Close', closes: 'about' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close' })).toHaveAttribute('commandfor', 'about');
  }
};
