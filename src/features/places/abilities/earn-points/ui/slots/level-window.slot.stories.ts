import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, screen, within } from 'storybook/test';
import type { Colour } from '../../domain/colour';
import type { Earned } from '../../domain/earn-points';
import LevelWindow from './level-window.slot.svelte';

const FERRYMAN: Earned = {
  status: 'earned',
  kind: 'review',
  points: 1,
  onTheSpot: false,
  total: 6,
  reached: 'ferryman',
  progress: { level: 'lookout', missing: 14, share: 1 / 15 },
  reviews: 6,
  badge: undefined
};

const colour = new BehaviorSubject<Colour>('classic');

const meta: Meta<typeof LevelWindow> = {
  component: LevelWindow,
  args: {
    opens: 'level-window',
    levels: of(FERRYMAN),
    colour,
    onChoose: (chosen: Colour): void => colour.next(chosen)
  },
  beforeEach: () => {
    colour.next('classic');
  }
};

export default meta;

type Story = StoryObj<typeof LevelWindow>;

const opened = (): Promise<HTMLElement> => screen.findByRole('dialog', { name: 'You are Ferryman!' });

const swatches = async (): Promise<HTMLElement> => {
  const dialog = await opened();
  within(dialog).getByRole('button', { name: 'Choose my colour' }).click();
  return within(dialog).findByRole('group', { name: 'Colour of your position' });
};

export const OpensOnTheLevelJustReached: Story = {
  play: async () => {
    await expect(await opened()).toBeVisible();
  }
};

export const ThanksForTheReviews: Story = {
  play: async () => {
    await expect(within(await opened()).getByText('Thank you for your 6 reviews.')).toBeVisible();
  }
};

export const ThanksForTheFirstReview: Story = {
  args: { levels: of({ ...FERRYMAN, total: 1, reached: 'scout', reviews: 1 }) },
  play: async () => {
    const dialog = await screen.findByRole('dialog', { name: 'You are Scout!' });
    await expect(within(dialog).getByText('Thank you for your review.')).toBeVisible();
  }
};

export const TellsOfTheNewColourUnlocked: Story = {
  play: async () => {
    await expect(within(await opened()).getByText('New colour unlocked for your position on the map.')).toBeVisible();
  }
};

export const ShowsTheLatestOfTwoLevelsReachedInTurn: Story = {
  args: { levels: of<Earned[]>({ ...FERRYMAN, total: 1, reached: 'scout', reviews: 1 }, FERRYMAN) },
  play: async () => {
    await expect(within(await opened()).getByText('Thank you for your 6 reviews.')).toBeVisible();
  }
};

export const ClosesLater: Story = {
  play: async ({ userEvent }) => {
    const dialog = await opened();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Later' }));
    await expect(dialog).not.toBeVisible();
  }
};

export const ShowsTheColoursToChoose: Story = {
  play: async () => {
    expect(within(await swatches()).getAllByRole('radio')).toHaveLength(5);
  }
};

export const ExplainsWhatTheColourPaints: Story = {
  play: async () => {
    await expect(await swatches()).toHaveAccessibleDescription('The “you are here” dot and the guidance arrow.');
  }
};

export const LocksTheColoursOfHigherLevels: Story = {
  play: async () => {
    await expect(within(await swatches()).getByRole('radio', { name: 'Lookout from 20 points' })).toBeDisabled();
  }
};

export const TellsTheFirstColourFromOnePoint: Story = {
  args: { levels: of({ ...FERRYMAN, total: 0 }) },
  play: async () => {
    await expect(within(await swatches()).getByRole('radio', { name: 'Scout from 1 point' })).toBeDisabled();
  }
};

export const ChecksTheColourChosen: Story = {
  play: async () => {
    await expect(within(await swatches()).getByRole('radio', { name: 'Classic' })).toBeChecked();
  }
};

export const ChoosesAnUnlockedColour: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(within(await swatches()).getByRole('radio', { name: 'Ferryman' }));
    expect(colour.value).toBe('orange');
  }
};
