import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, NEVER, of } from 'rxjs';
import { expect, userEvent } from 'storybook/test';
import type { Contributions } from '../../domain/my-contributions';
import ContributionsLine from './contributions-line.slot.svelte';

const SHOWN: Contributions = {
  total: 6,
  level: 'ferryman',
  progress: { level: 'lookout', missing: 14, share: 1 / 15 },
  counts: { review: 6, report: 0, correction: 0, hours: 0 },
  badges: [],
  fresh: false
};

const opened = new BehaviorSubject(0);

const meta: Meta<typeof ContributionsLine> = {
  component: ContributionsLine,
  args: { contributions: of(SHOWN), onOpen: (): void => opened.next(opened.getValue() + 1) },
  beforeEach: () => {
    opened.next(0);
  }
};

export default meta;

type Story = StoryObj<typeof ContributionsLine>;

export const SumsUpTheLevelAndTheReviews: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'My contributions Ferryman · 6 reviews' })).toBeVisible();
  }
};

export const TellsWhatIsNew: Story = {
  args: { contributions: of({ ...SHOWN, fresh: true }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('New')).toBeVisible();
  }
};

export const TellsNothingNewOnceSeen: Story = {
  play: ({ canvas }) => {
    expect(canvas.queryByText('New')).toBeNull();
  }
};

export const OpensTheContributions: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button'));
    expect(opened.getValue()).toBe(1);
  }
};

export const ShowsNothingBeforeTheyAreRead: Story = {
  args: { contributions: NEVER },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button')).toBeNull();
  }
};

export const DrawsStarBeforeTheContributions: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button').querySelectorAll('svg')).toHaveLength(1);
  }
};
