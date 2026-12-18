import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { Place, Question } from '../../domain/ask-how-it-was';
import HowWasIt from './how-was-it.slot.svelte';

const LILAS: Place = { identifier: 'fake-paris-0047', name: 'Café des Lilas' };

const ASKED: Question = { kind: 'asked', place: LILAS };

const meta: Meta<typeof HowWasIt> = {
  component: HowWasIt,
  args: { question: of(ASKED), onRate: (): void => undefined, onClose: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof HowWasIt>;

const STAR = /out of 5$/u;

const rated = new BehaviorSubject<{ readonly place: Place; readonly rating: number } | undefined>(undefined);

const closing = new BehaviorSubject<Question>(ASKED);

export const AsksHowThePlaceWas: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'How was Café des Lilas?' })).toBeVisible();
  }
};

export const OffersFiveStars: Story = {
  play: ({ canvas }) => {
    expect(canvas.getAllByRole('button', { name: STAR })).toHaveLength(5);
  }
};

export const SaysThatOneRatingIsEnough: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('one rating is enough')).toBeVisible();
  }
};

export const GivesTheRatingOfTheStarTouched: Story = {
  args: { onRate: (place, rating): void => rated.next({ place, rating }) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: '4 stars out of 5' }));
    expect(rated.value).toEqual({ place: LILAS, rating: 4 });
  }
};

export const DisappearsOnceClosed: Story = {
  args: { question: closing, onClose: (): void => closing.next({ kind: 'none' }) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(canvas.queryByRole('region')).not.toBeInTheDocument());
  }
};

export const ShowsNothingWhenNothingIsAsked: Story = {
  args: { question: of({ kind: 'none' }) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('region')).not.toBeInTheDocument();
  }
};
