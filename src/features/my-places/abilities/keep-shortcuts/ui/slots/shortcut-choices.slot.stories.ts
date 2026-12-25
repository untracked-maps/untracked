import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of } from 'rxjs';
import { expect, userEvent, waitFor } from 'storybook/test';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { ShortcutEdit } from '../../domain/keep-shortcuts';
import ShortcutChoices from './shortcut-choices.slot.svelte';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const OTHER_SHORTCUT = /Other shortcut/u;

type Told = ShortcutEdit | SavedPlace;

type Recorded = {
  readonly told: Told[];
  readonly args: { readonly onEdit: (edit: ShortcutEdit) => void; readonly onOther: (place: SavedPlace) => void };
};

const recorded = (): Recorded => {
  const told: Told[] = [];
  return {
    told,
    args: {
      onEdit: (edit): void => {
        told.push(edit);
      },
      onOther: (place): void => {
        told.push(place);
      }
    }
  };
};

const meta: Meta<typeof ShortcutChoices> = {
  component: ShortcutChoices,
  args: { place: PALAIS, shortcuts: of({ home: PALAIS, own: [] }), dialog: 'save-window', ...recorded().args }
};

export default meta;

type Story = StoryObj<typeof ShortcutChoices>;

export const TitlesTheSection: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('region', { name: 'As a shortcut' })).toBeVisible();
  }
};

export const TellsWhatOneShortcutIsFor: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Directions in one gesture from the home screen.')).toBeVisible();
  }
};

export const ChecksTheShortcutsOfThePlace: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Home Grand Palais' })).toHaveAttribute('aria-pressed', 'true');
  }
};

export const LeavesTheOtherShortcutsUnchecked: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Work Not set yet' })).toHaveAttribute('aria-pressed', 'false');
  }
};

export const ClosesTheWindowOnceTouched: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Work Not set yet' })).toHaveAttribute('commandfor', 'save-window');
  }
};

export const DrawsWhatOneShortcutIsInTheInkOfTheText: Story = {
  play: async ({ canvas }) => {
    const choice = await canvas.findByRole('button', { name: 'Work Not set yet' });
    expect(getComputedStyle(choice.querySelector('svg') ?? choice).stroke).toBe(getComputedStyle(choice).color);
  }
};

export const SeparatesTheChoices: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Work Not set yet' })).toHaveStyle({ borderBlockEndWidth: '1px' });
  }
};

export const DescribesOneShortcutOfTheirOwn: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Other shortcut Name and icon of your choice' })).toBeVisible();
  }
};

const touched = recorded();

export const MakesThePlaceTheirWork: Story = {
  args: touched.args,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Work Not set yet' }));
    expect(touched.told).toEqual([{ kind: 'touched', shortcut: 'work', place: PALAIS }]);
  }
};

const other = recorded();

export const OpensTheWindowOfOneShortcutOfTheirOwn: Story = {
  args: other.args,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: OTHER_SHORTCUT }));
    expect(other.told).toEqual([PALAIS]);
  }
};

export const OffersNoOtherShortcutBeyondThirtyOfTheirOwn: Story = {
  args: {
    shortcuts: of({
      own: Array.from({ length: 30 }, (_, index) => ({
        id: `shortcut-${index + 1}`,
        name: 'Lieu',
        icon: 'other' as const,
        place: PALAIS
      }))
    })
  },
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Work Not set yet' });
    expect(canvas.queryByRole('button', { name: OTHER_SHORTCUT })).toBeNull();
  }
};

export const ShowsNothingUntilTheShortcutsAreRead: Story = {
  args: { shortcuts: NEVER },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('section')).toBeNull());
  }
};
