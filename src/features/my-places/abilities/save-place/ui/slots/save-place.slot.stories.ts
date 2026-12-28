import type { Meta, StoryObj } from '@storybook/sveltekit';
import { defer, NEVER, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import SavePlace from './save-place.slot.svelte';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const meta: Meta<typeof SavePlace> = {
  component: SavePlace,
  args: { look: 'button', lists: of([FAVOURITES]), place: PALAIS, opens: 'save-window' }
};

export default meta;

type Story = StoryObj<typeof SavePlace>;

export const OffersToSaveWhenNoListHoldsThePlace: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save to a list' })).toHaveTextContent('Save');
  }
};

export const SaysThePlaceIsSavedOnceOneListHoldsIt: Story = {
  args: { lists: of([{ ...FAVOURITES, places: [PALAIS] }]) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Saved: change the lists' })).toHaveTextContent('Saved');
  }
};

export const OffersToSaveUntilTheListsAreRead: Story = {
  args: { lists: NEVER },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save to a list' })).toBeEnabled();
  }
};

export const OpensTheWindowToSave: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save to a list' })).toHaveAttribute('commandfor', 'save-window');
  }
};

export const SaysItOpensTheWindow: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save to a list' })).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

const SAVED: PlaceList = { ...FAVOURITES, places: [PALAIS] };

const SUNDAY: PlaceList = { id: 'list-1', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [PALAIS] };

const PILL = { look: 'pill', lists: of([SAVED, SUNDAY]) } as const;

export const NamesTheListsThatHoldThePlace: Story = {
  args: PILL,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'In Favourites, Restos du dimanche' })).toBeVisible();
  }
};

export const ShowsOneDotOfTheColourOfEachList: Story = {
  args: PILL,
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('button');
    expect([...canvasElement.querySelectorAll('[data-colour]')].map((dot) => getComputedStyle(dot).backgroundColor)).toEqual([
      'rgb(214, 58, 122)',
      'rgb(224, 134, 47)'
    ]);
  }
};

export const LeavesOutTheListsWithoutThePlace: Story = {
  args: { look: 'pill', lists: of([SAVED, { ...SUNDAY, places: [] }]) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'In Favourites' })).toBeVisible();
  }
};

export const OpensTheWindowToChangeTheLists: Story = {
  args: PILL,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button')).toHaveAttribute('commandfor', 'save-window');
  }
};

export const ShowsNothingWhenNoListHoldsThePlace: Story = {
  args: { look: 'pill', lists: of([FAVOURITES]) },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('button')).toBeNull());
  }
};

const listsAsked: string[] = [];

export const ShowsNothingUntilTheListsAreRead: Story = {
  args: {
    look: 'pill',
    lists: defer(() => {
      listsAsked.push('pill');
      return NEVER;
    })
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(listsAsked).not.toHaveLength(0));
    expect(canvasElement.querySelector('button')).toBeNull();
  }
};

const AS_HOME = of((): readonly string[] => ['Shortcut “Home”']);

export const SaysThePlaceIsSavedOnceOneShortcutHoldsIt: Story = {
  args: { shortcuts: AS_HOME },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Saved: change the lists' })).toHaveTextContent('Saved');
  }
};

export const NamesTheListsThenTheShortcutsThatHoldThePlace: Story = {
  args: { look: 'pill', lists: of([SAVED]), shortcuts: AS_HOME },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'In Favourites · Shortcut “Home”' })).toBeVisible();
  }
};

export const NamesTheShortcutsAloneWhenNoListHoldsThePlace: Story = {
  args: { look: 'pill', shortcuts: AS_HOME },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Shortcut “Home”' })).toBeVisible();
  }
};

export const OffersToSaveUntilTheShortcutsAreRead: Story = {
  args: { shortcuts: NEVER },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save to a list' })).toBeEnabled();
  }
};

export const NamesTheListsUntilTheShortcutsAreRead: Story = {
  args: { look: 'pill', lists: of([SAVED]), shortcuts: NEVER },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'In Favourites' })).toBeVisible();
  }
};

const NOTED: PlaceList = { ...FAVOURITES, places: [{ ...PALAIS, note: 'Fermé le mardi' }] };

export const TellsTheNoteOfThePlace: Story = {
  args: { look: 'pill', lists: of([NOTED]) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Your note: Fermé le mardi')).toBeVisible();
  }
};

export const TellsNoNoteWithoutOne: Story = {
  args: { look: 'pill', lists: of([SAVED]) },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('button');
    expect(canvasElement.querySelector('p')).toBeNull();
  }
};
