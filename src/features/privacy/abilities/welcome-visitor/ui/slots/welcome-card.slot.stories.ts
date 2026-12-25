import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { welcomeVisitor } from '../../domain/welcome-visitor';
import WelcomeCard from './welcome-card.slot.svelte';

const meta: Meta<typeof WelcomeCard> = {
  component: WelcomeCard,
  args: { welcome: of(true), privacyHref: '/privacy', onAcknowledge: (): void => undefined, ready: true }
};

export default meta;

type Story = StoryObj<typeof WelcomeCard>;

const LEARN_MORE = /^Learn more:/u;

const answer = new BehaviorSubject('none');

const acknowledged = new BehaviorSubject(false);

export const NamesItsRegionAfterItsTitle: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'A map that does not track you' })).toBeVisible();
  }
};

export const SaysThatUntrackedMapsKeepsNothingAboutTheVisitor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No account, no ads: Untracked Maps keeps nothing about you.')).toBeVisible();
  }
};

export const ListsWhatTheMapDoesWithout: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveTextContent('0 trackers 0 cookies Open source');
  }
};

export const LeavesItsPillsOutOfSmallScreenThatWouldCutThem: Story = {
  globals: { viewport: { value: 'sidewaysSmallPhone' } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('ul')).not.toBeVisible());
  }
};

export const InvitesTheVisitorToLearnMore: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(LEARN_MORE)).toBeVisible();
  }
};

export const LeadsToThePageThatSaysWhoSeesWhat: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Who sees what' })).toHaveAttribute('href', '/privacy');
  }
};

export const ShowsNothingOnceTheVisitorHasBeenWelcomed: Story = {
  args: { welcome: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region')).not.toBeInTheDocument();
  }
};

export const DisappearsOnceAcknowledged: Story = {
  args: {
    welcome: welcomeVisitor({ acknowledged: () => acknowledged })(),
    onAcknowledge: (): void => acknowledged.next(true)
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Got it' }));
    await waitFor(() => expect(canvas.queryByRole('region')).not.toBeInTheDocument());
  }
};

export const KeepsItsAcknowledgementUnavailableUntilThePageCanAnswerIt: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Got it' })).toBeDisabled();
  }
};

const INSTALLABLE = { onAcknowledge: (): void => answer.next('later'), onInstall: (): void => answer.next('install') };

export const InstallsTheAppWhereTheBrowserCan: Story = {
  args: INSTALLABLE,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Install the app' }));
    expect(answer.value).toBe('install');
  }
};

export const CanPutOffTheInstallation: Story = {
  args: INSTALLABLE,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Later' }));
    expect(answer.value).toBe('later');
  }
};

export const LeavesTheLinkToAboutThisMapWhenItInstalls: Story = {
  args: INSTALLABLE,
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link', { name: 'Who sees what' })).not.toBeInTheDocument();
  }
};
