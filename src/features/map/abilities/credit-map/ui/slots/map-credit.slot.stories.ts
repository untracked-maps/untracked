import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import MapCredit from './map-credit.slot.svelte';

const meta: Meta<typeof MapCredit> = {
  component: MapCredit,
  args: { folded: of(false) }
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

export const ShowsTheCreditWhenTheMapOpens: Story = {
  globals: { viewport: { value: 'narrowPhone' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible();
  }
};

export const FoldsTheCreditAwayOnPhonesOnceTheVisitorMovesTheMap: Story = {
  args: { folded: of(true) },
  globals: { viewport: { value: 'narrowPhone' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('© OpenStreetMap')).not.toBeVisible();
  }
};

export const KeepsTheCreditOnLargeScreensOnceTheVisitorMovesTheMap: Story = {
  args: { folded: of(true) },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible();
  }
};
