import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import type { Basemap } from '../../domain/choose-basemap';
import SatelliteCredit from './satellite-credit.slot.svelte';

const meta: Meta<typeof SatelliteCredit> = {
  component: SatelliteCredit
};

export default meta;

type Story = StoryObj<typeof SatelliteCredit>;

export const CreditsIgnForTheSatellitePhotos: Story = {
  args: { basemap: of<Basemap>('satellite') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© IGN BD ORTHO®' })).toHaveAttribute(
      'href',
      'https://geoservices.ign.fr/bdortho'
    );
  }
};

export const CreditsNobodyMoreOnThePlan: Story = {
  args: { basemap: of<Basemap>('plan') },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  }
};
