import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor, within } from 'storybook/test';
import WhoSeesWhat from './who-sees-what.svelte';

const meta: Meta<typeof WhoSeesWhat> = {
  component: WhoSeesWhat
};

export default meta;

type Story = StoryObj<typeof WhoSeesWhat>;

const termsOf = (canvasElement: HTMLElement, service: string): readonly (string | null)[] =>
  within(canvasElement)
    .getAllByRole('term')
    .filter((term) => term.closest('section')?.querySelector('h2')?.textContent === service)
    .map((term) => term.textContent);

export const IsTitledAfterTheQuestionItAnswers: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Who sees what');
  }
};

export const LeadsBackToTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Back to the map' })).toHaveAttribute('href', '/');
  }
};

export const NamesTheProviderOfTheBasemap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'OpenFreeMap' })).toBeVisible();
  }
};

export const SaysWhatTheProviderOfTheBasemapSees: Story = {
  play: async ({ canvas }) => {
    await expect(
      within(canvas.getByRole('region', { name: 'OpenFreeMap' })).getByText(
        'Your IP address and the area of the map you look at.'
      )
    ).toBeVisible();
  }
};

export const SaysWhatTheAppKeepsAboutTheVisitor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Untracked Maps keeps nothing about you.', { exact: false })).toBeVisible();
  }
};

export const HeadsWhatEachServiceSeesAndWhyTheAppCallsIt: Story = {
  play: ({ canvasElement }) => {
    expect(termsOf(canvasElement, 'OpenFreeMap')).toEqual(['What it sees', 'Why']);
  }
};

export const SaysWhyTheAppCallsTheProviderOfTheBasemap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('To draw the basemap.')).toBeVisible();
  }
};

export const NamesTheProviderOfTheSatellitePhotos: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'IGN Géoplateforme' })).toBeVisible();
  }
};

export const SaysThatIgnIsAskedForNothingUntilTheVisitorChoosesWhatItDraws: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Only once you choose the satellite view; otherwise', { exact: false })).toBeVisible();
  }
};

export const SaysThatIgnPublishesNothingAboutItsAccessLogs: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('IGN publishes no statement on how long it keeps access logs.')).toBeVisible();
  }
};

export const HeadsWhenTheAppCallsEachServiceAndWhatItSaysAboutItsAccessLogs: Story = {
  play: ({ canvasElement }) => {
    expect(termsOf(canvasElement, 'IGN Géoplateforme')).toEqual(['What it sees', 'Why', 'When', 'Access logs']);
  }
};

export const NamesTheProviderOfTheTransitLinesAndTheBikeLanes: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Île-de-France Mobilités' })).toBeVisible();
  }
};

export const SaysThatIleDeFranceMobilitesSeesTheAreaOfTheCyclingMap: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('squares of about 6 km, which tell the area you are looking at', { exact: false })
    ).toBeVisible();
  }
};

export const SaysThatIleDeFranceMobilitesIsAskedForNothingUntilTheVisitorShowsWhatItDraws: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Only once you show the transit lines, the cycling map or directions by bike', { exact: false })
    ).toBeVisible();
  }
};

export const SaysThatIleDeFranceMobilitesPublishesNothingAboutItsAccessLogs: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('run by Opendatasoft, keeps access logs', { exact: false })).toBeVisible();
  }
};

const NOTHING_SENT = /nothing is sent/u;

const CLEARING = /Clearing the site’s data in the browser deletes them/u;

export const SaysTheVoiceOfTheGuidanceStaysOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Guidance voice' })).getByText(NOTHING_SENT)).toBeVisible();
  }
};

export const SaysTheReviewsStayOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your reviews' })).getByText(NOTHING_SENT)).toBeVisible();
  }
};

export const SaysClearingTheSiteDataDeletesTheReviews: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your reviews' })).getByText(CLEARING)).toBeVisible();
  }
};

const ARRIVAL_KEPT = /keeps that place and the time of arrival on this device/u;

export const SaysTheArrivalsStayOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your arrivals' })).getByText(ARRIVAL_KEPT)).toBeVisible();
  }
};

export const SaysClearingTheSiteDataDeletesTheArrivals: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your arrivals' })).getByText(CLEARING)).toBeVisible();
  }
};

const TRIAL_ACCOUNT = /The OpenStreetMap account is a simulated trial account/u;

const CORRECTIONS_KEPT = /Your corrections stay on this device for 7 days: nothing is sent, not even to OpenStreetMap/u;

export const SaysTheCorrectionsStayOnTheDeviceForSevenDays: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your corrections' })).getByText(CORRECTIONS_KEPT)).toBeVisible();
  }
};

export const SaysTheOpenStreetMapAccountIsSimulated: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your corrections' })).getByText(TRIAL_ACCOUNT)).toBeVisible();
  }
};

const REPORTS_KEPT =
  /Your reports stay on this device for 30 days: nothing is sent, neither to OpenStreetMap nor to volunteers/u;

export const SaysTheReportsStayOnTheDeviceForThirtyDays: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your reports' })).getByText(REPORTS_KEPT)).toBeVisible();
  }
};

const keptIn = (canvasElement: HTMLElement): HTMLElement =>
  within(canvasElement).getByRole('region', { name: 'What your browser keeps' });

export const SaysTheAppSetsNoCookie: Story = {
  play: async ({ canvasElement }) => {
    await expect(keptIn(canvasElement)).toHaveTextContent('The app sets no cookie.');
  }
};

export const SaysTheSavedPlacesStayOnTheDevice: Story = {
  play: async ({ canvasElement }) => {
    await expect(keptIn(canvasElement)).toHaveTextContent('stay in the storage of your browser, on this device');
  }
};

export const SaysHowToKeepThePlacesBeforeErasingThem: Story = {
  play: async ({ canvasElement }) => {
    await expect(keptIn(canvasElement)).toHaveTextContent('back them up first from “My places”');
  }
};

const POINTS_KEPT =
  /Your points, your badges and the colour of your position stay on this device: nothing is sent, there is no ranking/u;

export const SaysThePointsStayOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your points' })).getByText(POINTS_KEPT)).toBeVisible();
  }
};

const PLACE_KEPT = /For the badges, each contribution counted keeps the category and the address of the place/u;

export const SaysWhatTheBadgesKeep: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your points' })).getByText(PLACE_KEPT)).toBeVisible();
  }
};

const POSITION_NOT_KEPT = /compares your position, if you shared it, with that of the place, without keeping it/u;

export const SaysThePositionIsNotKeptForTheBonus: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Your points' })).getByText(POSITION_NOT_KEPT)).toBeVisible();
  }
};

export const SaysTheToDoNearbyStaysOnTheDevice: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Your points' })).toHaveTextContent('you” is made on this device');
  }
};

const INVITATION_KEPT = /keeps on this device the days you opened it, three at most, .* Nothing is sent/u;

export const SaysWhatTheInvitationToInstallKeeps: Story = {
  play: async ({ canvas }) => {
    await expect(
      within(canvas.getByRole('region', { name: 'Invitation to install' })).getByText(INVITATION_KEPT)
    ).toBeVisible();
  }
};

export const SaysWhatHappensToSharedText: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Texts shared to the app' })).toHaveTextContent('reads it on this device');
  }
};

export const SaysWhoIsAskedForNewVersions: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'New versions' })).toHaveTextContent('asks this site, and no one else');
  }
};

export const NamesItsTabAfterItself: Story = {
  play: async () => {
    await waitFor(() => expect(document.title).toBe('Who sees what · Untracked Maps'));
  }
};
