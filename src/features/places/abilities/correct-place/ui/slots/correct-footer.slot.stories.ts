import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CorrectFooter from './correct-footer.slot.svelte';

const DATED = /Information of November 12\./u;

const meta: Meta<typeof CorrectFooter> = {
  component: CorrectFooter,
  args: { opens: 'correction-window', dateModified: '2026-11-12', locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof CorrectFooter>;

export const DatesTheInformation: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(DATED)).toBeVisible();
  }
};

export const OpensTheCorrectionWindow: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct it here' })).toHaveAttribute('commandfor', 'correction-window');
  }
};

export const PutsNoSpaceBeforeTheColon: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct it here' }).closest('p')).toHaveTextContent(
      'Correct it here: it will help everyone.'
    );
  }
};
