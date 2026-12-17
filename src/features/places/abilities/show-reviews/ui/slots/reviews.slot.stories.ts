import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import type { ReviewsView } from '../../domain/show-reviews';
import Reviews from './reviews.slot.svelte';

const photos = createRawSnippet((paths: () => readonly string[]) => ({
  render: (): string => `<p class="photos">${paths().join(', ')}</p>`
}));

const OUT_OF_FIVE = /out of 5$/u;

const RATED: ReviewsView = {
  status: 'rated',
  id: 'cafe',
  average: 4.25,
  count: 4,
  ranks: true,
  reviews: [
    {
      rating: 5,
      published: '2026-11-02',
      text: 'A warm welcome.',
      author: 'Heron of the canal',
      photos: ['photos/cafe-01.svg']
    },
    { rating: 4, published: '2026-10-14', photos: [] },
    { rating: 4, published: '2026-09-30', text: 'Fine.', photos: [] },
    { rating: 1, published: '2026-06-01', author: 'Fox of the roofs', photos: [] }
  ],
  invitation: 'section'
};

const YOURS: ReviewsView = {
  ...RATED,
  count: 5,
  yours: { rating: 3, published: '2026-12-17', text: 'Rather good.', author: 'Blackbird of the park', photos: [] },
  invitation: 'none'
};

const filledIn = (element: Element | null): number => element?.querySelectorAll('svg.filled').length ?? -1;

const meta: Meta<typeof Reviews> = {
  component: Reviews,
  args: { reviews: of(RATED), opens: 'review-window', today: '2026-12-17', photos, locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof Reviews>;

export const NamesTheSectionReviews: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Reviews' })).toBeVisible();
  }
};

export const ReadsTheAverageOutOfFive: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Rating: 4.3 out of 5' })).toBeVisible();
  }
};

export const CountsTheReviews: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('4 reviews')).toBeVisible();
  }
};

export const CountsOneReview: Story = {
  args: { reviews: of({ ...RATED, average: 5, count: 1, reviews: [{ rating: 5, published: '2026-11-02', photos: [] }] }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 review')).toBeVisible();
  }
};

export const WritesTheAverage: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.average')?.textContent).toBe('4.3');
  }
};

export const FillsTheStarsOfTheAverage: Story = {
  play: ({ canvasElement }) => {
    expect(filledIn(canvasElement.querySelector('.summary'))).toBe(4);
  }
};

export const SaysTheReviewsAreSimulated: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Reviews simulated for the trial: ratings, texts, nicknames and photos are made up.')
    ).toBeVisible();
  }
};

export const ListsEveryReviewInTheGivenOrder: Story = {
  play: ({ canvas }) => {
    expect(
      canvas
        .getAllByRole('img')
        .slice(1)
        .map((stars) => stars.getAttribute('aria-label'))
    ).toEqual(['5 stars out of 5', '4 stars out of 5', '4 stars out of 5', '1 star out of 5']);
  }
};

export const WritesTheTextOfEachReview: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('A warm welcome.')).toBeVisible();
  }
};

export const NamesTheAuthorAndTheMonth: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Heron of the canal · November 2026')).toBeVisible();
  }
};

export const CallsUnnamedAuthorsAnonymous: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Anonymous · October 2026')).toBeVisible();
  }
};

export const ShowsThePhotosOfEachReview: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('photos/cafe-01.svg')).toBeVisible();
  }
};

export const ShowsNoPhotosWhereThereAreNone: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('.photos')).toHaveLength(1);
  }
};

export const IsAbsentWithoutReviews: Story = {
  args: { reviews: of({ status: 'none' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('section')).toBeNull();
  }
};

export const ListsReviewsWhenPhotosAreNotGiven: Story = {
  args: { reviews: of(RATED), photos: undefined },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('li')).toHaveLength(4);
  }
};

export const AsksWhetherTheVisitorHasBeenThere: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Have you been there?')).toBeVisible();
  }
};

export const TellsToTouchRating: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Touch a rating to give your review.')).toBeVisible();
  }
};

export const OffersFiveRatings: Story = {
  play: ({ canvas }) => {
    expect(canvas.getAllByRole('button', { name: OUT_OF_FIVE }).map((button) => button.getAttribute('aria-label'))).toEqual([
      '1 star out of 5',
      '2 stars out of 5',
      '3 stars out of 5',
      '4 stars out of 5',
      '5 stars out of 5'
    ]);
  }
};

export const OpensTheReviewWindowWithTheRatingTouched: Story = {
  play: ({ canvas }) => {
    const button = canvas.getByRole('button', { name: '4 stars out of 5' });
    expect([button.getAttribute('commandfor'), button.getAttribute('command'), button.dataset['rating']]).toEqual([
      'review-window',
      'show-modal',
      '4'
    ]);
  }
};

export const ShowsTheVisitorsReviewFirst: Story = {
  args: { reviews: of(YOURS) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('article', { name: 'Your review' })).toHaveTextContent('Rather good.');
  }
};

export const DatesTheVisitorsReviewToday: Story = {
  args: { reviews: of(YOURS) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Blackbird of the park · Today')).toBeVisible();
  }
};

export const EditsTheVisitorsReviewInTheWindow: Story = {
  args: { reviews: of(YOURS) },
  play: ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Edit' });
    expect([button.getAttribute('commandfor'), button.dataset['rating']]).toEqual(['review-window', undefined]);
  }
};

export const SaysTheVisitorsReviewStaysOnTheDevice: Story = {
  args: { reviews: of(YOURS) },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Reviews simulated for the trial: the others are made up, yours stays on this device.')
    ).toBeVisible();
  }
};

export const InvitesNoMoreOnceReviewed: Story = {
  args: { reviews: of(YOURS) },
  play: ({ canvas }) => {
    expect(canvas.queryByText('Have you been there?')).toBeNull();
  }
};

export const InvitesToBeTheFirst: Story = {
  args: { reviews: of({ status: 'unrated', id: 'cafe', invitation: 'section' }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Reviews' })).toHaveTextContent('Be the first to give your review.');
  }
};

export const InvitesNearbyOutsideTheSection: Story = {
  args: { reviews: of({ status: 'unrated', id: 'cafe', invitation: 'nearby' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('section')).toBeNull();
  }
};

export const DoesNotRepeatTheInvitationGivenOnTheSpot: Story = {
  args: { reviews: of({ ...RATED, invitation: 'nearby' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('group', { name: 'Your rating' })).toBeNull();
  }
};
