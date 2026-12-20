import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import AddHoursButton from './add-hours-button.slot.svelte';

const meta: Meta<typeof AddHoursButton> = {
  component: AddHoursButton,
  args: { opens: 'correction-window' }
};

export default meta;

type Story = StoryObj<typeof AddHoursButton>;

export const OpensTheHoursEditor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add the opening hours' })).toHaveAttribute('command', '--add-hours');
  }
};
