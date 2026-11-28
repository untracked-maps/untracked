import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import MapCredit from './map-credit.slot.svelte';

const meta: Meta<typeof MapCredit> = {
  component: MapCredit
};

export default meta;

type Story = StoryObj<typeof MapCredit>;

export const CreditsTheContributorsOfOpenStreetMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© OpenStreetMap' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright'
    );
  }
};

export const CreditsOpenFreeMapWhichServesTheBasemap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'OpenFreeMap' })).toHaveAttribute('href', 'https://openfreemap.org');
  }
};

export const CreditsOpenMapTilesWhoseSchemaTheBasemapFollows: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© OpenMapTiles' })).toHaveAttribute('href', 'https://openmaptiles.org');
  }
};

export const AddsTheCreditsOfWhatElseTheMapShows: Story = {
  args: {
    children: createRawSnippet(() => ({ render: (): string => '<a href="https://example.org">© Example</a>' }))
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© Example' })).toBeVisible();
  }
};
