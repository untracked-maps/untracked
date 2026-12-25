import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import type { WeekDay } from '../../domain/opening-hours';
import type { HoursView } from '../../domain/show-opening-hours';
import OpeningHours from './opening-hours.slot.svelte';

const NINE_TO_SEVEN = { kind: 'open', ranges: [{ from: { hour: 9, minute: 0 }, to: { hour: 19, minute: 0 } }] } as const;

const WEEK: readonly WeekDay[] = [
  { weekday: 'monday', today: false, hours: NINE_TO_SEVEN },
  { weekday: 'tuesday', today: true, hours: NINE_TO_SEVEN },
  { weekday: 'wednesday', today: false, hours: NINE_TO_SEVEN },
  { weekday: 'thursday', today: false, hours: NINE_TO_SEVEN },
  { weekday: 'friday', today: false, hours: NINE_TO_SEVEN },
  { weekday: 'saturday', today: false, hours: { kind: 'all day' } },
  { weekday: 'sunday', today: false, hours: { kind: 'closed' } }
];

const KNOWN: HoursView = { status: 'known', week: WEEK, now: { state: 'open' } };

const sectionIn = (canvasElement: HTMLElement): Element | null => canvasElement.querySelector('section');

const rowsIn = (canvasElement: HTMLElement): readonly string[] =>
  [...(sectionIn(canvasElement)?.querySelectorAll('tr') ?? [])].map((row) =>
    [...row.children].map((cell) => cell.textContent).join(' | ')
  );

const todayIn = (canvasElement: HTMLElement): Element | null | undefined =>
  sectionIn(canvasElement)?.querySelector('[aria-current="date"]');

const weightOf = (element: Element | null | undefined): string | undefined =>
  element === null || element === undefined ? undefined : getComputedStyle(element).fontWeight;

const meta: Meta<typeof OpeningHours> = {
  component: OpeningHours,
  args: { hours: of(KNOWN) }
};

export default meta;

type Story = StoryObj<typeof OpeningHours>;

export const ShowItsWeekFromMondayToSunday: Story = {
  play: ({ canvasElement }) => {
    expect(rowsIn(canvasElement)).toEqual([
      'Monday | 9:00 – 19:00',
      'Tuesday | 9:00 – 19:00',
      'Wednesday | 9:00 – 19:00',
      'Thursday | 9:00 – 19:00',
      'Friday | 9:00 – 19:00',
      'Saturday | Open 24 hours',
      'Sunday | Closed'
    ]);
  }
};

export const MarkToday: Story = {
  play: ({ canvasElement }) => {
    expect(todayIn(canvasElement)?.textContent).toContain('Tuesday');
  }
};

export const WriteTodayInBold: Story = {
  play: ({ canvasElement }) => {
    expect(weightOf(todayIn(canvasElement)?.querySelector('th'))).toBe('600');
  }
};

export const WriteTheOtherDaysInNormalWeight: Story = {
  play: ({ canvasElement }) => {
    expect(weightOf(sectionIn(canvasElement)?.querySelector('th'))).toBe('400');
  }
};

export const SayTheyAreNotKnownYet: Story = {
  args: { hours: of({ status: 'unknown' }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Opening hours' })).toHaveTextContent('Not known yet.');
  }
};

const edit = createRawSnippet((known: () => boolean) => ({
  render: (): string => `<button type="button">${known() ? 'Correct' : 'Add'} the opening hours</button>`
}));

export const AskForThemWhenTheyCanBeAdded: Story = {
  args: { hours: of({ status: 'unknown' }), edit },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Opening hours' })).toHaveTextContent(
      'Not known yet. Do you know them? Add them.'
    );
  }
};

export const OfferToAddThem: Story = {
  args: { hours: of({ status: 'unknown' }), edit },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add the opening hours' })).toBeVisible();
  }
};

export const OfferToCorrectThemOnceKnown: Story = {
  args: { edit },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct the opening hours' })).toBeVisible();
  }
};

export const OfferNoCorrectionWhenTheyCannotBeEdited: Story = {
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button')).toBeNull();
  }
};

export const ShowNothingWhenThePlaceHasNoneToShow: Story = {
  args: { hours: of({ status: 'none' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('region', { name: 'Opening hours' })).toBeNull();
  }
};

export const ShowNothingWhenTheyCannotBeRead: Story = {
  args: { hours: of({ status: 'unreadable' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('region', { name: 'Opening hours' })).toBeNull();
  }
};
