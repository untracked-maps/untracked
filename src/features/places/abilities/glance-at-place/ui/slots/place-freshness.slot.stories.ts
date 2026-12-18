import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of, Subject } from 'rxjs';
import { expect, screen, waitFor } from 'storybook/test';
import type { Glance } from '../../domain/glance-at-place';
import PlaceFreshness from './place-freshness.slot.svelte';

const VERIFIED: Glance = { columns: [], freshness: { state: 'verified', checked: { year: 2026, month: 3 } } };

const OLD: Glance = { columns: [], freshness: { state: 'not verified', checked: { year: 2023, month: 6 } } };

const EXPLAIN = 'What does “verified” mean?';

const lineIn = (canvasElement: HTMLElement): Element | null => canvasElement.querySelector('div');

const closings = new Subject<void>();

const meta: Meta<typeof PlaceFreshness> = {
  component: PlaceFreshness,
  args: { glance: of(VERIFIED), locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof PlaceFreshness>;

export const TellsWhenTheInformationWasVerified: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('Info verified in Mar 2026')).toBeVisible());
  }
};

export const DrawsCheckBeforeVerifiedInformation: Story = {
  play: ({ canvasElement }) => {
    expect(lineIn(canvasElement)?.querySelector('path')?.getAttribute('d')).toBe('m5 12.5 4.5 4.5L19 7.5');
  }
};

export const WritesVerifiedInformationInGreen: Story = {
  play: ({ canvasElement }) => {
    expect(getComputedStyle(lineIn(canvasElement) ?? canvasElement).color).toBe('rgb(24, 132, 61)');
  }
};

export const TellsSinceWhenOldInformationHasNotBeenVerified: Story = {
  args: { glance: of(OLD) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('Info not verified since 2023')).toBeVisible());
  }
};

export const DrawsNoCheckBeforeOldInformation: Story = {
  args: { glance: of(OLD) },
  play: ({ canvasElement }) => {
    expect(lineIn(canvasElement)?.querySelector(':scope > svg')).toBeNull();
  }
};

export const WritesOldInformationInGrey: Story = {
  args: { glance: of(OLD) },
  play: ({ canvasElement }) => {
    expect(getComputedStyle(lineIn(canvasElement) ?? canvasElement).color).toBe('rgb(103, 107, 114)');
  }
};

export const IsAbsentWhenThePlaceWasNeverChecked: Story = {
  args: { glance: of({ columns: [] }) },
  play: ({ canvasElement }) => {
    expect(lineIn(canvasElement)).toBeNull();
  }
};

export const ExplainsWhatVerifiedMeans: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await expect(
      screen.getByText(
        'A contributor to OpenStreetMap, the free map we use, confirmed the information of this place on that date (hours, address, phone…), most often by going there.'
      )
    ).toBeVisible();
  }
};

export const SaysVerifiedIsNoJudgementOfThePlace: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await waitFor(() =>
      expect(screen.getByText('It tells how fresh the information is, not how good the place is.')).toBeVisible()
    );
  }
};

export const TheExplanationIsTitled: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Verified info' })).toBeVisible());
  }
};

export const TheExplanationCanBeClosed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toBeVisible());
  }
};

export const TheExplanationClosesWhenTheAppAsksItTo: Story = {
  args: { closable: { onToggle: (): void => undefined, closings } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await screen.findByRole('heading', { name: 'Verified info' });
    closings.next();
    await waitFor(() => expect(canvasElement.querySelector('dialog')?.open).toBe(false));
  }
};

export const PointsToCorrectWhenSomethingLooksWrong: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await expect(screen.getByText('Does some information look wrong? Touch “Correct”, under the photos.')).toBeVisible();
  }
};

export const PointsToCorrectWhenOldInformationMayHaveChanged: Story = {
  args: { glance: of(OLD) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: EXPLAIN }));
    await expect(
      screen.getByText(
        'Nobody has confirmed it since: it may have changed. Touch “Correct”, under the photos, if you see a mistake.'
      )
    ).toBeVisible();
  }
};
