import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, NEVER, of } from 'rxjs';
import { expect, userEvent } from 'storybook/test';
import type { RatedPlace } from '../../domain/my-reviews';
import MyReviews from './my-reviews.slot.svelte';

const RATED: readonly RatedPlace[] = [
  { place: { id: 'cafe-a', name: 'Café A', coordinates: { latitude: 48.85, longitude: 2.35 } }, rating: 4 },
  { place: { id: 'cafe-b', name: 'Café B', coordinates: { latitude: 48.86, longitude: 2.36 } }, rating: 5 }
];

const CAFE_A = /Café A/u;

const CAFE_B = /Café B/u;

const touched = new BehaviorSubject<string>('none');

const meta: Meta<typeof MyReviews> = {
  component: MyReviews,
  args: {
    reviews: of(RATED),
    onBack: (): void => touched.next('back'),
    onOpenPlace: (id: string): void => touched.next(id)
  },
  beforeEach: () => {
    touched.next('none');
  }
};

export default meta;

type Story = StoryObj<typeof MyReviews>;

export const CountsThePlacesRated: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 places rated')).toBeVisible();
  }
};

export const ShowsTheRatingGiven: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: CAFE_A })).toHaveTextContent('Your rating: 4 out of 5');
  }
};

export const TellsWhereRatedPlacesWillShow: Story = {
  args: { reviews: of([]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('The places you rate will show here.')).toBeVisible();
  }
};

export const TellsWhereRatedPlacesWillShowBeforeTheyAreRead: Story = {
  args: { reviews: NEVER },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('The places you rate will show here.')).toBeVisible();
  }
};

export const OpensThePlaceRated: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: CAFE_B }));
    expect(touched.getValue()).toBe('cafe-b');
  }
};

export const GoesBackToMyContributions: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Back to My contributions' }));
    expect(touched.getValue()).toBe('back');
  }
};
