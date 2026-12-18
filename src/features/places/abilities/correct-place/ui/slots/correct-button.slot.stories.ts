import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CorrectButton from './correct-button.slot.svelte';

const meta: Meta<typeof CorrectButton> = {
  component: CorrectButton,
  args: { opens: 'correction-window' }
};

export default meta;

type Story = StoryObj<typeof CorrectButton>;

export const OpensTheCorrectionWindow: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct' })).toHaveAttribute('commandfor', 'correction-window');
  }
};
