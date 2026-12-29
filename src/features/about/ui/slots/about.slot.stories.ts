import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import About from './about.slot.svelte';

const imports: string[] = [];

const installs: string[] = [];

const sourcesShown = new BehaviorSubject(false);

const meta: Meta<typeof About> = {
  component: About,
  beforeEach: () => sourcesShown.next(false),
  args: {
    privacyHref: '/privacy',
    licensesHref: '/software-licenses',
    licenseTextsHref: '/licenses/LGPL-3.0-only.txt',
    pictogramsLicenseHref: '/licenses/Apache-2.0.txt',
    deliveredSourceHref: 'https://github.com/untracked-maps/untracked/tree/v1.2.3',
    releaseHref: 'https://github.com/untracked-maps/untracked/releases/tag/v1.2.3',
    version: '1.2.3',
    placesDate: of(undefined),
    sourcesShown,
    onSources: (shown: boolean): void => sourcesShown.next(shown),
    locale: 'en',
    onInstall: (): void => {
      installs.push('app');
    },
    onImport: (): void => {
      imports.push('Google');
    },
    languages: createRawSnippet(() => ({ render: (): string => '<nav aria-label="Language"></nav>' }))
  }
};

export default meta;

type Story = StoryObj<typeof About>;

const EVERY_SOURCE =
  /\(ODbL\) · OpenFreeMap · © OpenMapTiles · Orthophotos © IGN – BD ORTHO®, Géoplateforme · Transit lines © Île-de-France Mobilités \(Licence Ouverte 2[.]0\) · Cycling facilities from OpenStreetMap, completed by Île-de-France Mobilités \(ODbL\) · © Overture Maps Foundation · Transitous · Photon · Valhalla/u;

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

export const LeadsToThePageOfOpenStreetMapThatExplainsHowToReportMistakes: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Report a mistake on the map' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/fixthemap'
    );
  }
};

export const KeepsTheMapOpenWhileTheVisitorReportsMistake: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Report a mistake on the map' })).toHaveAttribute('target', '_blank');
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

export const SaysThePlacesStayOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Your places stay on this device')).toBeVisible();
  }
};

export const SaysBackupAndTransferNeedNoAccount: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Backup and transfer by link, without an account')).toBeVisible();
  }
};

export const DatesThePlacesWithTheDayOfTheirData: Story = {
  args: { placesDate: of('2026-12-14') },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'OpenStreetMap The free map, made by volunteers · places of December 14, 2026' })
    ).toBeVisible();
  }
};

export const DatesThePlacesInTheLanguageOfThePage: Story = {
  args: { placesDate: of('2026-12-14'), locale: 'fr' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('The free map, made by volunteers · places of 14 décembre 2026')).toBeVisible();
  }
};

export const LeadsToTheOtherOpenSources: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Other open sources Transit, addresses, opening hours, photos' })
    ).toBeVisible();
  }
};

export const AsksToImportTheGooglePlaces: Story = {
  play: async ({ canvas }) => {
    const before = imports.length;
    await userEvent.click(canvas.getByRole('button', { name: 'Import my Google places' }));
    await waitFor(() => expect(imports.length).toBe(before + 1));
  }
};

export const AsksToInstallTheApp: Story = {
  play: async ({ canvas }) => {
    const before = installs.length;
    await userEvent.click(canvas.getByRole('button', { name: 'Install the app on the home screen' }));
    await waitFor(() => expect(installs.length).toBe(before + 1));
  }
};

export const OffersNoInstallationWhereTheBrowserCannotInstall: Story = {
  args: { onInstall: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Install the app on the home screen' })).not.toBeInTheDocument();
  }
};

export const OffersNoImportWhenItCannotBeDone: Story = {
  args: { onImport: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Import my Google places' })).not.toBeInTheDocument();
  }
};

export const LeadsToAnEmailToTheTeam: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Write to us contact@untrackedmaps.app' })).toHaveAttribute(
      'href',
      'mailto:contact@untrackedmaps.app'
    );
  }
};

export const GivesTheVersionOfTheApp: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Version 1.2.3 ·', { exact: false })).toBeVisible();
  }
};

export const LeadsToWhatIsNewInThisVersion: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'What’s new' })).toHaveAttribute(
      'href',
      'https://github.com/untracked-maps/untracked/releases/tag/v1.2.3'
    );
  }
};

type Canvas = ReturnType<typeof within>;

const OTHER_SOURCES = /^Other open sources/u;

const openSources = async (canvas: Canvas): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: OTHER_SOURCES }));
  await canvas.findByRole('button', { name: 'Back' });
};

export const TellsItsWindowTheOpenSourcesAreShown: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    expect(sourcesShown.value).toBe(true);
  }
};

export const SaysEverythingComesFromFreeSources: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByText('Everything the map shows comes from free sources.')).toBeVisible();
  }
};

export const LeavesTheFirstScreenForTheOpenSources: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.queryByRole('heading', { name: 'Your privacy' })).not.toBeInTheDocument();
  }
};

export const MovesTheFocusToTheBackButton: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('button', { name: 'Back' })).toHaveFocus();
  }
};

export const ListsSixteenRowsUnderData: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    expect(within(canvas.getByRole('region', { name: 'Data' })).getAllByRole('listitem')).toHaveLength(16);
  }
};

export const ListsThreeServices: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    expect(within(canvas.getByRole('region', { name: 'Services' })).getAllByRole('listitem')).toHaveLength(3);
  }
};

export const SaysWhatEachSourceGives: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'Mangrove Free reviews (CC BY 4.0)' })).toBeVisible();
  }
};

export const LeadsToEachSource: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(
      canvas.getByRole('link', { name: 'Overture Maps Missing websites, phone numbers and addresses' })
    ).toHaveAttribute('href', 'https://overturemaps.org');
  }
};

export const LeadsToBothSourcesOfTheSameLine: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'Wikimedia Commons' }).closest('li')).toHaveTextContent(
      'Panoramax, Wikimedia Commons Photos of places and shop fronts'
    );
  }
};

export const NamesTheWebsitesOfThePlacesWithoutLink: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    expect(canvas.getByText('Websites of the places').closest('a')).toBeNull();
  }
};

export const LeadsToEachService: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'Transitous Public transport routes' })).toHaveAttribute(
      'href',
      'https://transitous.org'
    );
  }
};

export const SaysTheOpeningHoursAreReadByOpeningHoursUnderTheLgpl: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(
      canvas.getByText('Opening hours are read by opening_hours, © the opening_hours.js contributors, under the LGPL 3.0')
    ).toBeVisible();
  }
};

export const LeadsToTheLicencesOfTheSoftware: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Licenses' })).toHaveAttribute('href', '/software-licenses');
  }
};

export const LeadsToTheTextsOfTheLicences: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'License texts' })).toHaveAttribute('href', '/licenses/LGPL-3.0-only.txt');
  }
};

export const SaysThePictogramsAreUnderTheApacheLicense: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(
      canvas.getByText('The pictograms of the categories are Google’s Material Symbols, under the Apache License 2.0')
    ).toBeVisible();
  }
};

export const LeadsToTheTextOfTheApacheLicense: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'Text of the Apache License' })).toHaveAttribute(
      'href',
      '/licenses/Apache-2.0.txt'
    );
  }
};

export const LeadsToTheSourceCodeOfTheDeliveredVersion: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await expect(canvas.getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/untracked-maps/untracked/tree/v1.2.3'
    );
  }
};

export const ComesBackToTheFirstScreen: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(canvas.getByRole('heading', { level: 3, name: 'Your privacy' })).toBeVisible();
  }
};

export const GivesTheFocusBackToTheOtherOpenSources: Story = {
  play: async ({ canvas }) => {
    await openSources(canvas);
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(canvas.getByRole('button', { name: OTHER_SOURCES })).toHaveFocus();
  }
};

export const LeavesTheFocusAloneAtFirst: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: OTHER_SOURCES })).not.toHaveFocus();
  }
};
