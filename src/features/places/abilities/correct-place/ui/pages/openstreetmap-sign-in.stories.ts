import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import OpenStreetMapSignIn from './openstreetmap-sign-in.svelte';

const meta: Meta<typeof OpenStreetMapSignIn> = {
  component: OpenStreetMapSignIn
};

export default meta;

type Story = StoryObj<typeof OpenStreetMapSignIn>;

export const NamesTheTrialAccount: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Trial OpenStreetMap account');
  }
};

export const SaysTheSignInIsSimulated: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('For the trial, signing in is simulated: no account is used and nothing is sent to OpenStreetMap.')
    ).toBeVisible();
  }
};

export const ContinuesBackToTheMapSignedIn: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/?openstreetmap=granted');
  }
};

export const CancelsBackToTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/?openstreetmap=denied');
  }
};

export const NamesItsTabAfterItself: Story = {
  play: async () => {
    await waitFor(() => expect(document.title).toBe('Trial OpenStreetMap account · Untracked Maps'));
  }
};
