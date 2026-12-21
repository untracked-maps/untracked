import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, NEVER, of } from 'rxjs';
import { expect, userEvent, within } from 'storybook/test';
import type { BadgeProgress } from '../../domain/badges';
import type { Colour } from '../../domain/colour';
import type { Contributions } from '../../domain/my-contributions';
import type { ToDo } from '../../domain/to-do-nearby';
import MyContributions from './my-contributions.slot.svelte';

const BADGES: readonly BadgeProgress[] = [
  { badge: 'guardian', count: 4, goal: 10, earned: false },
  { badge: 'coffee', count: 5, goal: 5, earned: true },
  { badge: 'explorer', count: 1, goal: 5, earned: false },
  { badge: 'neighbourhood', count: 5, goal: 5, earned: true, area: { city: 'Paris', arrondissement: 11 } }
];

const SHOWN: Contributions = {
  total: 6,
  level: 'ferryman',
  progress: { level: 'lookout', missing: 14, share: 1 / 15 },
  counts: { review: 6, report: 0, correction: 1, hours: 0 },
  badges: BADGES,
  fresh: false
};

const colour = new BehaviorSubject<Colour>('classic');

const CAFE_A = /Café A/u;

const touched = new BehaviorSubject<string>('none');

const TO_DO: readonly ToDo[] = [
  {
    place: { id: 'cafe-a', name: 'Café A', coordinates: { latitude: 48.85, longitude: 2.35 } },
    missing: 'hours',
    points: 5
  }
];

const NO_RANKING = /No ranking between users: everything is counted on this device/u;

const TITLE_ALONE = /^My contributions$/u;

const meta: Meta<typeof MyContributions> = {
  component: MyContributions,
  args: {
    contributions: of(SHOWN),
    colour,
    onChoose: (chosen: Colour): void => colour.next(chosen),
    toDo: of(undefined),
    reviews: of([]),
    onOpenPlace: (id: string): void => touched.next(id),
    onSeeReviews: (): void => touched.next('reviews')
  },
  beforeEach: () => {
    colour.next('classic');
    touched.next('none');
  }
};

export default meta;

type Story = StoryObj<typeof MyContributions>;

export const ShowsTheLevel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Level 2 of 4')).toBeVisible();
  }
};

export const ShowsThePoints: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('6 points')).toBeVisible();
  }
};

export const TellsThePointsMissing: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('14 more points to become Lookout')).toBeVisible();
  }
};

export const PromisesTheFirstLevelToTheFirstReview: Story = {
  args: { contributions: of({ ...SHOWN, total: 0, level: undefined, progress: { level: 'scout', missing: 1, share: 0 } }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Your first review will make you Scout')).toBeVisible();
  }
};

export const ShowsNoProgressAtTheHighestLevel: Story = {
  args: { contributions: of({ ...SHOWN, total: 53, level: 'lighthouse', progress: undefined }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('progressbar')).toBeNull();
  }
};

export const CountsTheContributions: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Your contributions' })).toHaveTextContent('6 reviews');
  }
};

export const ShowsHowToEarnPoints: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'How to earn points' })).toHaveTextContent('Add opening hours +5');
  }
};

export const ShowsTheGuardianOnItsWay: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Badges' })).getByText('4 / 10 opening hours')).toBeVisible();
  }
};

export const ShowsTheCoffeeBadgeEarned: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('region', { name: 'Badges' })).getByText('Earned')).toBeVisible();
  }
};

export const ShowsWhereTheNeighbourhoodWasEarned: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Earned · arr. 11')).toBeVisible();
  }
};

export const LetsChooseAnUnlockedColour: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Ferryman' }));
    expect(colour.getValue()).toBe('orange');
  }
};

export const SaysThereIsNoRanking: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(NO_RANKING)).toBeVisible();
  }
};

export const ShowsOnlyItsTitleBeforeItIsRead: Story = {
  args: { contributions: NEVER },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'My contributions' })).toHaveTextContent(TITLE_ALONE);
  }
};

export const ChecksTheClassicColourBeforeItIsRead: Story = {
  args: { colour: NEVER },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Classic' })).toBeChecked();
  }
};

export const ShowsWhatIsToDoNearby: Story = {
  args: { toDo: of(TO_DO) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'To do near you' })).toHaveTextContent('Café A Opening hours unknown +5');
  }
};

export const TellsNothingIsToDoNearby: Story = {
  args: { toDo: of([]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No place without a review within 300 m.')).toBeVisible();
  }
};

export const ShowsNothingToDoWithoutThePositionDot: Story = {
  play: ({ canvas }) => {
    expect(canvas.queryByRole('region', { name: 'To do near you' })).toBeNull();
  }
};

export const OpensThePlaceToDo: Story = {
  args: { toDo: of(TO_DO) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: CAFE_A }));
    expect(touched.getValue()).toBe('cafe-a');
  }
};

export const CountsThePlacesRated: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Map of my reviews' })).toHaveTextContent('0 places rated');
  }
};

export const CountsNoPlaceRatedBeforeTheyAreRead: Story = {
  args: { reviews: NEVER },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Map of my reviews' })).toHaveTextContent('0 places rated');
  }
};

export const LeadsToTheMapOfReviews: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'see on the map' }));
    expect(touched.getValue()).toBe('reviews');
  }
};
