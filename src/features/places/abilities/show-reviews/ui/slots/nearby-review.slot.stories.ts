import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import NearbyReview from './nearby-review.slot.svelte';

const meta: Meta<typeof NearbyReview> = {
  component: NearbyReview,
  args: { reviews: of({ status: 'unrated', id: 'cafe', invitation: 'nearby' }), opens: 'review-window' }
};

export default meta;

type Story = StoryObj<typeof NearbyReview>;

export const SaysTheVisitorIsNearby: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Your review of this place · You are nearby' })).toBeVisible();
  }
};

export const OpensTheReviewWindowWithTheRatingTouched: Story = {
  play: ({ canvas }) => {
    const button = canvas.getByRole('button', { name: '2 stars out of 5' });
    expect([button.getAttribute('commandfor'), button.dataset['rating']]).toEqual(['review-window', '2']);
  }
};

export const InvitesAtReviewedPlaceNearby: Story = {
  args: {
    reviews: of({ status: 'rated', id: 'cafe', average: 4, count: 2, ranks: false, reviews: [], invitation: 'nearby' })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Your rating' })).toBeVisible();
  }
};

export const IsAbsentFarFromThePlace: Story = {
  args: { reviews: of({ status: 'unrated', id: 'cafe', invitation: 'section' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('section')).toBeNull();
  }
};

export const IsAbsentWhenTheServiceGivesNothing: Story = {
  args: { reviews: of({ status: 'none' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('region')).toBeNull();
  }
};
