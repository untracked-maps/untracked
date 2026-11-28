import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import NotFound from './not-found.svelte';

const meta: Meta<typeof NotFound> = {
  component: NotFound
};

export default meta;

type Story = StoryObj<typeof NotFound>;

export const SaysThatThePageDoesNotExist: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
  }
};

export const LeadsBackHome: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/');
  }
};
