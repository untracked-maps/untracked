import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, userEvent } from 'storybook/test';
import ReviewsLink from './reviews-link.slot.svelte';

const meta: Meta<typeof ReviewsLink> = {
  component: ReviewsLink,
  args: {
    reviews: of({ status: 'rated', id: 'cafe', average: 4.25, count: 4, ranks: true, reviews: [], invitation: 'section' })
  }
};

export default meta;

type Story = StoryObj<typeof ReviewsLink>;

export const CountsTheReviews: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Reviews · 4' })).toBeVisible();
  }
};

export const StaysWhenTouchedWithoutSection: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reviews · 4' }));
    await expect(canvas.getByRole('button', { name: 'Reviews · 4' })).toBeVisible();
  }
};

export const IsAbsentWithoutReviews: Story = {
  args: { reviews: of({ status: 'none' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('button')).toBeNull();
  }
};
