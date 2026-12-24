import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, screen, userEvent } from 'storybook/test';
import type { Mode } from '../../../../domain/mode';
import DirectionsButton from './directions-button.slot.svelte';

const BIKE_DRAWING = /^M6 11a4 4 0 1 1 0 8/u;

const ONLY_DIRECTIONS = /^\s*Directions\s*$/u;

const meta: Meta<typeof DirectionsButton> = {
  component: DirectionsButton,
  args: { suggestion: of({ kind: 'unknown' }), onOpen: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof DirectionsButton>;

export const IsNamedDirectionsWithoutThePosition: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions' })).toBeVisible();
  }
};

export const IsNamedDirectionsNextToThePlace: Story = {
  args: { suggestion: of({ kind: 'near' }) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions' })).toHaveTextContent(ONLY_DIRECTIONS);
  }
};

export const ShowsTheTimeOnFoot: Story = {
  args: { suggestion: of({ kind: 'estimated', mode: 'walk', minutes: 13 }) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions on foot, 13 min' })).toHaveTextContent('13 min');
  }
};

export const ShowsAnEstimateByTransit: Story = {
  args: { suggestion: of({ kind: 'estimated', mode: 'transit', minutes: 18 }) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions by transit, ≈\u00a018 min' })).toBeVisible();
  }
};

export const ShowsHoursByCar: Story = {
  args: { suggestion: of({ kind: 'estimated', mode: 'car', minutes: 65 }) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions by car, ≈\u00a01 h 05' })).toBeVisible();
  }
};

export const DrawsTheModeSuggested: Story = {
  args: { suggestion: of({ kind: 'estimated', mode: 'bike', minutes: 16 }) },
  play: () => {
    expect(screen.getByRole('button').querySelector('.pictogram path')?.getAttribute('d')).toMatch(BIKE_DRAWING);
  }
};

const opened: (Mode | undefined)[] = [];

export const OpensTheDirectionsByTheModeSuggested: Story = {
  args: {
    suggestion: of({ kind: 'estimated', mode: 'bike', minutes: 16 }),
    onOpen: (mode: Mode | undefined): void => {
      opened.push(mode);
    }
  },
  play: async () => {
    opened.length = 0;
    await userEvent.click(screen.getByRole('button'));
    expect(opened).toEqual(['bike']);
  }
};

export const OpensTheDirectionsWithoutMode: Story = {
  args: {
    onOpen: (mode: Mode | undefined): void => {
      opened.push(mode);
    }
  },
  play: async () => {
    opened.length = 0;
    await userEvent.click(screen.getByRole('button', { name: 'Directions' }));
    expect(opened).toEqual([undefined]);
  }
};

export const TakesTheFocusBackWhenAsked: Story = {
  args: { focusings: of('closed') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Directions' })).toHaveFocus();
  }
};
