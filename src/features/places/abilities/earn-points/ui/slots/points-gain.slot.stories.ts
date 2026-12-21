import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject } from 'rxjs';
import { expect, userEvent } from 'storybook/test';
import type { Earned } from '../../domain/earn-points';
import PointsGain from './points-gain.slot.svelte';

const EARNED: Earned = {
  status: 'earned',
  kind: 'correction',
  points: 3,
  onTheSpot: false,
  total: 3,
  reached: undefined,
  progress: { level: 'ferryman', missing: 2, share: 0.5 },
  reviews: 0,
  badge: undefined
};

const badgesSeen = new BehaviorSubject(0);

const meta: Meta<typeof PointsGain> = {
  component: PointsGain,
  args: { gain: EARNED, onBadges: (): void => badgesSeen.next(badgesSeen.getValue() + 1) },
  beforeEach: () => {
    badgesSeen.next(0);
  }
};

export default meta;

type Story = StoryObj<typeof PointsGain>;

export const TellsThePointsEarned: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('+3 points');
  }
};

export const TellsWhatEarnedThem: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Information corrected')).toBeVisible();
  }
};

export const TellsThePointsWereDoubledOnTheSpot: Story = {
  args: { gain: { ...EARNED, kind: 'hours', points: 10, onTheSpot: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Opening hours added · × 2 on the spot')).toBeVisible();
  }
};

export const ShowsTheProgressToTheNextLevel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Progress to the next level' })).toHaveAttribute('value', '0.5');
  }
};

export const TellsThePointsMissing: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 more points to become Ferryman')).toBeVisible();
  }
};

export const AnnouncesTheLevelJustReached: Story = {
  args: { gain: { ...EARNED, kind: 'report', points: 2, total: 6, reached: 'ferryman' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('You are Ferryman!')).toBeVisible();
  }
};

export const AnnouncesNoLevelWhenNoneIsReached: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).not.toHaveTextContent('You are');
  }
};

export const ShowsNoProgressAtTheHighestLevel: Story = {
  args: { gain: { ...EARNED, total: 53, progress: undefined } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).not.toContainHTML('progress');
  }
};

export const ShowsNothingBeyondTheLimitOfTheDay: Story = {
  args: { gain: { status: 'uncounted', kind: 'correction' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const ShowsNothingBeforeThePointsAreCounted: Story = {
  args: { gain: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

const GUARDIAN = { badge: 'guardian', count: 4, goal: 10, earned: false } as const;

export const TellsTheBadgeOnItsWay: Story = {
  args: { gain: { ...EARNED, kind: 'hours', badge: { status: 'progress', progress: GUARDIAN } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Keeper of hours · 4 / 10 opening hours')).toBeVisible();
  }
};

const EARNED_BADGE: Earned = {
  ...EARNED,
  kind: 'hours',
  badge: { status: 'earned', progress: { ...GUARDIAN, count: 10, earned: true } }
};

export const AnnouncesTheBadgeEarned: Story = {
  args: { gain: EARNED_BADGE },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Badge “Keeper of hours”')).toBeVisible();
  }
};

export const ThanksForTheBadgeEarned: Story = {
  args: { gain: EARNED_BADGE },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('10 opening hours added or corrected.')).toBeVisible();
  }
};

export const LeadsToTheBadges: Story = {
  args: { gain: EARNED_BADGE },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'See my badges' }));
    expect(badgesSeen.getValue()).toBe(1);
  }
};

export const LeadsNowhereWithoutTheBadges: Story = {
  args: { gain: EARNED_BADGE, onBadges: undefined },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button')).toBeNull();
  }
};
