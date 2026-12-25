import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import HoursButton from './hours-button.slot.svelte';

const meta: Meta<typeof HoursButton> = {
  component: HoursButton,
  args: { opens: 'correction-window', known: false }
};

export default meta;

type Story = StoryObj<typeof HoursButton>;

export const OpensTheHoursEditor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add the opening hours' })).toHaveAttribute('command', '--add-hours');
  }
};

export const OffersToCorrectTheHoursKnown: Story = {
  args: { known: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct the opening hours' })).toHaveAttribute('command', '--add-hours');
  }
};
