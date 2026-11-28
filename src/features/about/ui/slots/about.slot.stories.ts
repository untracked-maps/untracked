import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import About from './about.slot.svelte';

const meta: Meta<typeof About> = {
  component: About,
  args: {
    privacyHref: '/privacy',
    licenseTextsHref: '/licenses/LGPL-3.0-only.txt',
    deliveredSourceHref: 'https://github.com/untracked-maps/untracked/tree/v1.2.3',
    languages: createRawSnippet(() => ({ render: (): string => '<nav aria-label="Language"></nav>' }))
  }
};

export default meta;

type Story = StoryObj<typeof About>;

const EVERY_SOURCE =
  /\(ODbL\) · OpenFreeMap · © OpenMapTiles · Orthophotos © IGN – BD ORTHO®, Géoplateforme · Transit lines © Île-de-France Mobilités \(Licence Ouverte 2[.]0\) · Bike lanes from OpenStreetMap \(January 2024\), served by IGN/u;

export const SaysWhatUntrackedMapsKeepsAboutTheVisitor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Untracked Maps keeps nothing about you', { exact: false })).toBeVisible();
  }
};

export const LeadsToThePageThatSaysWhoSeesWhat: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Who sees what 0 trackers, 0 cookies: check for yourself' })).toHaveAttribute(
      'href',
      '/privacy'
    );
  }
};

export const NamesOpenStreetMapAsTheSourceOfTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'OpenStreetMap The free map, made by volunteers' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org'
    );
  }
};

export const NamesOpenFreeMapAsTheSourceOfTheBasemap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'OpenFreeMap The basemap' })).toHaveAttribute(
      'href',
      'https://openfreemap.org'
    );
  }
};

export const NamesIgnAsTheSourceOfTheSatellitePhotosAndTheBikeLanes: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'IGN Géoplateforme Satellite photos and bike lanes, when you show them' })
    ).toHaveAttribute('href', 'https://geoservices.ign.fr');
  }
};

export const NamesIleDeFranceMobilitesAsTheSourceOfTheTransitLines: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Île-de-France Mobilités Transit lines of Île-de-France, when you show them' })
    ).toHaveAttribute('href', 'https://data.iledefrance-mobilites.fr');
  }
};

export const LeadsToThePageOfOpenStreetMapThatExplainsHowToReportMistakes: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Report a mistake on the map' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/fixthemap'
    );
  }
};

export const LeadsToTheSourceCode: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Open source code' })).toHaveAttribute(
      'href',
      'https://github.com/untracked-maps/untracked'
    );
  }
};

export const SaysTheOpeningHoursAreReadByOpeningHoursUnderTheLgpl: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Opening hours are read by opening_hours, © the opening_hours.js contributors, under the LGPL 3.0', {
        exact: false
      })
    ).toBeVisible();
  }
};

export const LeadsToTheTextsOfTheLicences: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'License texts' })).toHaveAttribute('href', '/licenses/LGPL-3.0-only.txt');
  }
};

export const LeadsToTheSourceCodeOfTheDeliveredVersion: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/untracked-maps/untracked/tree/v1.2.3'
    );
  }
};

export const HoldsTheLanguageLinksItIsGiven: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Language' })).toBeInTheDocument();
  }
};

export const CreditsTheContributorsOfOpenStreetMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© OpenStreetMap contributors' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright'
    );
  }
};

export const CreditsEverySourceOfTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(EVERY_SOURCE)).toBeVisible();
  }
};

export const HeadsItsSections: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 3, name: 'Your privacy' })).toBeVisible();
  }
};

export const HeadsTheSourcesOfTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 3, name: 'Where the information comes from' })).toBeVisible();
  }
};

export const HeadsTheWaysToHelp: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 3, name: 'Help' })).toBeVisible();
  }
};

export const SaysTheMapNeedsNoAccountAndShowsNoAdvertising: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No account, no advertising')).toBeVisible();
  }
};
