import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import type { HoursView } from '../../domain/show-opening-hours';
import OpeningStatus from './opening-status.slot.story.svelte';

const OPEN: HoursView = {
  status: 'known',
  week: [],
  now: { state: 'open', closes: { day: 'today', at: { hour: 19, minute: 0 } } }
};

const CLOSED: HoursView = { status: 'known', week: [], now: { state: 'closed' } };

const UNCERTAIN: HoursView = { status: 'known', week: [], now: { state: 'uncertain' } };

const textsOf = (canvas: HTMLElement): readonly (string | null)[] =>
  [...canvas.querySelectorAll('dt, dd')].map((element) => element.textContent);

const colourOf = (canvas: HTMLElement): string | undefined => {
  const value = canvas.querySelector('dt + dd');
  return value === null ? undefined : getComputedStyle(value).color;
};

const meta: Meta<typeof OpeningStatus> = {
  component: OpeningStatus,
  args: { locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof OpeningStatus>;

export const SaysWhetherThePlaceIsOpenThenWhenItChanges: Story = {
  args: { hours: of(OPEN) },
  play: ({ canvasElement }) => {
    expect(textsOf(canvasElement)).toEqual(['Opening hours', 'Open', 'closes at 19:00']);
  }
};

export const SaysClosedPlaceWithNoChangeAheadInOneWord: Story = {
  args: { hours: of(CLOSED) },
  play: ({ canvasElement }) => {
    expect(textsOf(canvasElement)).toEqual(['Opening hours', 'Closed']);
  }
};

export const WritesAnOpenPlaceInGreen: Story = {
  args: { hours: of(OPEN) },
  play: ({ canvasElement }) => {
    expect(colourOf(canvasElement)).toBe('rgb(24, 132, 61)');
  }
};

export const WritesClosedPlaceInRed: Story = {
  args: { hours: of(CLOSED) },
  play: ({ canvasElement }) => {
    expect(colourOf(canvasElement)).toBe('rgb(197, 34, 31)');
  }
};

export const WritesUncertainHoursInTheColourOfTheText: Story = {
  args: { hours: of(UNCERTAIN) },
  play: ({ canvasElement }) => {
    expect(colourOf(canvasElement)).toBe('rgb(28, 29, 31)');
  }
};

export const ShowsNoColumnWithoutHours: Story = {
  args: { hours: of({ status: 'none' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('div')).toBeNull();
  }
};
