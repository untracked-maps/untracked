import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import PageHeading from './page-heading.svelte';

const meta: Meta<typeof PageHeading> = {
  component: PageHeading,
  args: { title: 'Good to know', backHref: '/start', backLabel: 'Back to the start' }
};

export default meta;

type Story = StoryObj<typeof PageHeading>;

export const TitlesThePage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Good to know' })).toBeVisible();
  }
};

export const LeadsBack: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back to the start' })).toHaveAttribute('href', '/start');
  }
};
