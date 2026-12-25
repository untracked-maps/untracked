import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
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

export const NamesItsTabAfterItself: Story = {
  play: async () => {
    await waitFor(() => expect(document.title).toBe('Page not found · Untracked Maps'));
  }
};

export const TellsItsLanguageWhateverThePageServed: Story = {
  beforeEach: () => {
    document.documentElement.lang = 'fr';
  },
  play: async () => {
    await waitFor(() => expect(document.documentElement).toHaveAttribute('lang', 'en'));
  }
};
