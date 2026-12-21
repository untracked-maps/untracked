import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of, ReplaySubject, throwError } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { Installation } from '../../domain/install-app';
import type { Way } from '../../domain/way';
import InstallSteps from './install-steps.slot.svelte';

const explaining = (way: Way): Installation => ({ way, happened: 'explained' });

const meta: Meta<typeof InstallSteps> = {
  component: InstallSteps,
  args: { explained: of(explaining('share button')), system: 'iphone', hasPlaces: of(false), copyLink: () => of(undefined) }
};

export default meta;

type Story = StoryObj<typeof InstallSteps>;

const WITHOUT_PLACES = /^The installed app starts without the places/u;

const askedAgain = new ReplaySubject<Installation>(1);

const askedElsewhere = new ReplaySubject<Installation>(1);

export const OpensOnceAsked: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('dialog', { name: 'Install on the iPhone' })).toBeVisible();
  }
};

export const SaysHowManyStepsThereAre: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('dialog')).toHaveAccessibleDescription('Three steps, only once.');
  }
};

export const ListsEachStep: Story = {
  play: ({ canvas }) => {
    expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  }
};

export const WritesWhatToTouchInBold: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Share', { selector: 'strong' })).toBeVisible();
  }
};

export const OpensAgainWhenAskedAgain: Story = {
  args: { explained: askedAgain },
  play: async ({ canvas, userEvent }) => {
    askedAgain.next(explaining('firefox menu'));
    await userEvent.click(await canvas.findByRole('button', { name: 'Close' }));
    askedAgain.next(explaining('firefox menu'));
    await waitFor(() => expect(canvas.getByRole('dialog', { name: 'Install from Firefox' })).toBeVisible());
  }
};

export const WarnsThatTheInstalledAppStartsWithoutThePlaces: Story = {
  args: { hasPlaces: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(WITHOUT_PLACES)).toBeVisible();
  }
};

export const WarnsOfNothingWithoutPlaces: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(WITHOUT_PLACES)).not.toBeInTheDocument();
  }
};

export const WarnsOfNothingWhereTheAppKeepsThePlaces: Story = {
  args: { explained: of(explaining('firefox menu')), system: 'android', hasPlaces: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(WITHOUT_PLACES)).not.toBeInTheDocument();
  }
};

export const SendsToAnotherBrowserWhenThisOneCannotInstall: Story = {
  args: { explained: of(explaining('open elsewhere')), system: 'android' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('open this page in Chrome or Firefox', { exact: false })).toBeVisible();
  }
};

export const SaysThatTheLinkIsCopied: Story = {
  args: { explained: of(explaining('open in safari')) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy the link' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Link copied');
  }
};

export const ForgetsTheCopyOnceAskedAgain: Story = {
  args: { explained: askedElsewhere },
  play: async ({ canvas, userEvent }) => {
    askedElsewhere.next(explaining('open elsewhere'));
    await userEvent.click(await canvas.findByRole('button', { name: 'Copy the link' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    askedElsewhere.next(explaining('open elsewhere'));
    await waitFor(() => expect(canvas.getByRole('status').textContent).toBe(''));
  }
};

export const SaysThatTheLinkCouldNotBeCopied: Story = {
  args: { explained: of(explaining('open in safari')), copyLink: () => throwError(() => new Error('Not allowed.')) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy the link' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('The link could not be copied');
  }
};

export const ShowsNothingUntilAsked: Story = {
  args: { explained: NEVER },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('dialog', { hidden: true })).not.toBeInTheDocument();
  }
};
