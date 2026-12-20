import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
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
  reviews: 0
};

const meta: Meta<typeof PointsGain> = {
  component: PointsGain,
  args: { gain: EARNED }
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
