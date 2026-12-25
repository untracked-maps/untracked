import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, userEvent } from 'storybook/test';
import { commands } from 'vitest/browser';
import ReviewsLink from './reviews-link.slot.svelte';

const meta: Meta<typeof ReviewsLink> = {
  component: ReviewsLink,
  args: {
    reviews: of({ status: 'rated', id: 'cafe', average: 4.25, count: 4, ranks: true, reviews: [], invitation: 'section' })
  }
};

export default meta;

type Story = StoryObj<typeof ReviewsLink>;

const farDownThePage = (): (() => void) => {
  const section = document.createElement('section');
  section.id = 'place-reviews';
  section.setAttribute('style', 'block-size: 200vh; margin-block-start: 200vh');
  document.body.append(section);
  return (): void => section.remove();
};

const topOfTheSectionOnceTouched = (canvasElement: HTMLElement): number | undefined => {
  canvasElement.querySelector('button')?.click();
  return document.querySelector('#place-reviews')?.getBoundingClientRect().top;
};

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

export const SlidesToTheReviews: Story = {
  beforeEach: farDownThePage,
  play: ({ canvasElement }) => {
    expect(topOfTheSectionOnceTouched(canvasElement)).not.toBe(0);
  }
};

export const ReachesTheReviewsAtOnceWhenTheVisitorReducesMotion: Story = {
  beforeEach: farDownThePage,
  play: async ({ canvasElement }) => {
    await commands.reduceMotion(true);
    expect(topOfTheSectionOnceTouched(canvasElement)).toBe(0);
  }
};
