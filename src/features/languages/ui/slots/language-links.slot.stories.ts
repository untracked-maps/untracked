import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LanguageLinks from './language-links.slot.svelte';

const meta: Meta<typeof LanguageLinks> = {
  component: LanguageLinks,
  args: { path: '/privacy' }
};

export default meta;

type Story = StoryObj<typeof LanguageLinks>;

export const LeadsToThePageInFrench: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr/privacy');
  }
};

export const MarksTheLanguageOfThePage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'page');
  }
};
