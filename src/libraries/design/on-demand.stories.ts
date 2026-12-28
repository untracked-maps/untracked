import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { firstValueFrom, lastValueFrom, NEVER, of, timer } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { ComponentProps } from 'svelte';
import { m } from '#i18n/messages';
import OnDemand from './on-demand.story.svelte';

type Context = StoryContext<ComponentProps<typeof OnDemand>>;

const ONLY_THE_FALLBACK = /^\s*Restaurants\s*$/u;

const NOTHING = /^\s*$/u;

const never = (): Promise<string> => lastValueFrom(NEVER);

const LOADED = 'The reviews';

const here = (): Promise<string> => firstValueFrom(of(LOADED));

const missed = (): Promise<string> => Promise.reject(new Error('missed'));

const missedOnce = (): (() => Promise<string>) => {
  const answers = [missed, here];
  return () => (answers.shift() ?? here)();
};

const retry = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.click(await canvas.findByRole('button', { name: m.load_retry() }));
};

const settled = (): Promise<unknown> => lastValueFrom(timer(0));

const meta: Meta<typeof OnDemand> = {
  component: OnDemand,
  args: { load: here }
};

export default meta;

type Story = StoryObj<typeof OnDemand>;

export const ShowsWhatHasLoaded: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(LOADED)).toBeVisible();
  }
};

export const ShowsNothingWhileItLoads: Story = {
  args: { load: never },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(NOTHING);
  }
};

export const TellsWhatDidNotLoad: Story = {
  args: { load: missed },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent(m.load_missed());
  }
};

export const LoadsAgainWhenAsked: Story = {
  args: { load: missedOnce() },
  play: async (context) => {
    await retry(context);
    await expect(await context.canvas.findByText(LOADED)).toBeVisible();
  }
};

export const NoLongerTellsTheMissOnceLoaded: Story = {
  args: { load: missedOnce() },
  play: async (context) => {
    await retry(context);
    await waitFor(() => expect(context.canvas.queryByRole('alert')).toBeNull());
  }
};

export const TellsAgainWhatIsMissedAgain: Story = {
  args: { load: missed },
  play: async (context) => {
    await retry(context);
    await expect(await context.canvas.findByRole('alert')).toBeVisible();
  }
};

export const OffersAnActionAgain: Story = {
  args: { load: missedOnce(), look: 'tile' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: `${m.load_missed()} ${m.load_retry()}` }));
    await expect(await canvas.findByText(LOADED)).toBeVisible();
  }
};

export const KeepsQuietAboutSmallPieces: Story = {
  args: { load: missed, look: 'none' },
  play: async ({ canvasElement }) => {
    await settled();
    await expect(canvasElement).toHaveTextContent(NOTHING);
  }
};

export const ShowsTheFallbackWhileItLoads: Story = {
  args: { load: never, fallback: 'Restaurants' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Restaurants')).toBeVisible();
  }
};

export const KeepsTheFallbackOfWhatDidNotLoad: Story = {
  args: { load: missed, fallback: 'Restaurants' },
  play: async ({ canvasElement }) => {
    await settled();
    await expect(canvasElement).toHaveTextContent(ONLY_THE_FALLBACK);
  }
};
