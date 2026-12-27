import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { NEVER, of, Subject } from 'rxjs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import type { Closable } from '#libraries/design/closable';
import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
import type { ListEdit } from '../../domain/save-place';
import SaveWindow from './save-window.slot.svelte';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [PALAIS] };

const SUNDAY: PlaceList = { id: 'list-1', name: 'Restos du dimanche', icon: 'star', colour: '#E0862F', places: [] };

const FAVOURITES_LINE = /Favourites/u;

const SUNDAY_LINE = /Restos/u;

const edits: ListEdit[] = [];

const toggles: boolean[] = [];

const closings = new Subject<void>();

const recorded: Closable = {
  onToggle: (open: boolean): void => {
    toggles.push(open);
  },
  closings
};

const meta: Meta<typeof SaveWindow> = {
  component: SaveWindow,
  args: {
    id: 'save-window',
    lists: of([FAVOURITES, SUNDAY]),
    place: PALAIS,
    onEdit: (edit: ListEdit): void => {
      edits.push(edit);
    },
    closable: recorded
  }
};

export default meta;

type Story = StoryObj<typeof SaveWindow>;

type Context = StoryContext<ComponentProps<typeof SaveWindow>>;

const dialogIn = async ({ canvasElement }: Context): Promise<HTMLDialogElement> => {
  await waitFor(() => expect(canvasElement.querySelector('dialog')).not.toBeNull());
  const dialog = canvasElement.querySelector('dialog');
  if (dialog === null) {
    throw new Error('The window is not drawn.');
  }
  return dialog;
};

const opened = async (context: Context): Promise<HTMLDialogElement> => {
  const dialog = await dialogIn(context);
  dialog.showModal();
  await within(dialog).findByRole('button', { name: FAVOURITES_LINE });
  return dialog;
};

export const IsTitledSaveTo: Story = {
  play: async (context) => {
    await expect(await opened(context)).toHaveAccessibleName('Save to');
  }
};

export const NamesThePlaceSaved: Story = {
  play: async (context) => {
    await expect(await opened(context)).toHaveAccessibleDescription('Grand Palais');
  }
};

export const LeavesTheMapClearOnPhone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async (context) => {
    expect(getComputedStyle(await opened(context), '::backdrop').backgroundColor).toBe('rgba(0, 0, 0, 0)');
  }
};

export const ListsTheListsUnderTheirTitle: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('region', { name: 'In a list' })).toBeVisible();
  }
};

export const TellsWhereTheListsAreFoundAgain: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByText('Found again in “My places”.')).toBeVisible();
  }
};

export const NamesEachListWithItsCount: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('button', { name: 'Restos du dimanche 0 places' })).toBeVisible();
  }
};

export const ChecksTheListsThatHoldThePlace: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('button', { name: 'Favourites 1 place' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  }
};

export const LeavesTheOtherListsUnchecked: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('button', { name: SUNDAY_LINE })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  }
};

export const TouchingOneListSavesThePlaceInIt: Story = {
  play: async (context) => {
    await userEvent.click(within(await opened(context)).getByRole('button', { name: SUNDAY_LINE }));
    expect(edits.at(-1)).toEqual({ kind: 'touched', list: 'list-1', place: PALAIS });
  }
};

export const TouchingOneListClosesTheWindow: Story = {
  play: async (context) => {
    const dialog = await opened(context);
    await userEvent.click(within(dialog).getByRole('button', { name: SUNDAY_LINE }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

const named = async (context: Context, name: string): Promise<HTMLDialogElement> => {
  const dialog = await opened(context);
  await userEvent.type(within(dialog).getByRole('textbox', { name: 'Name of the new list' }), name);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Create' }));
  return dialog;
};

export const MakesOneNewListWithThePlace: Story = {
  play: async (context) => {
    await named(context, '  Musées ');
    expect(edits.at(-1)).toEqual({ kind: 'made', name: 'Musées', place: PALAIS });
  }
};

export const ClosesOnceTheListIsMade: Story = {
  play: async (context) => {
    const dialog = await named(context, 'Musées');
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

export const MakesNoListWithoutName: Story = {
  play: async (context) => {
    const before = edits.length;
    await named(context, '   ');
    expect(edits.length).toBe(before);
  }
};

export const StaysOpenWithoutName: Story = {
  play: async (context) => {
    await expect(await named(context, '   ')).toHaveAttribute('open');
  }
};

export const AsksForNameWithoutOne: Story = {
  play: async (context) => {
    await expect(
      within(await named(context, '   ')).getByRole('textbox', { name: 'Name of the new list' })
    ).toHaveAccessibleDescription('Give the list a name.');
  }
};

export const NamesHaveFortyCharactersAtMost: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('textbox', { name: 'Name of the new list' })).toHaveAttribute(
      'maxlength',
      '40'
    );
  }
};

export const InvitesToMakeOneNewList: Story = {
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('textbox', { name: 'Name of the new list' })).toHaveAttribute(
      'placeholder',
      'New list…'
    );
  }
};

export const TellsWhenItOpens: Story = {
  play: async (context) => {
    await opened(context);
    expect(toggles.at(-1)).toBe(true);
  }
};

export const ClosesWhenAsked: Story = {
  play: async (context) => {
    const dialog = await opened(context);
    closings.next();
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

export const DrawsNoListWhileClosed: Story = {
  play: async (context) => {
    expect(within(await dialogIn(context)).queryByRole('button', { name: FAVOURITES_LINE, hidden: true })).toBeNull();
  }
};

export const DrawsNoListWithoutPlace: Story = {
  args: { place: undefined },
  play: async (context) => {
    const dialog = await dialogIn(context);
    dialog.showModal();
    expect(within(dialog).queryByRole('button', { name: FAVOURITES_LINE })).toBeNull();
  }
};

export const ShowsNoListUntilTheListsAreRead: Story = {
  args: { lists: NEVER },
  play: async (context) => {
    const dialog = await dialogIn(context);
    dialog.showModal();
    await expect(await within(dialog).findByRole('button', { name: 'Create' })).toBeVisible();
  }
};

export const OpensWhenNothingAsksItToClose: Story = {
  args: { closable: undefined },
  play: async (context) => {
    await expect(await opened(context)).toHaveAttribute('open');
  }
};

export const AddsWhatElseCanHoldThePlace: Story = {
  args: {
    also: createRawSnippet((place: () => SavedPlace) => ({ render: (): string => `<p>Also for ${place().name}</p>` }))
  },
  play: async (context) => {
    await expect(within(await opened(context)).getByText('Also for Grand Palais')).toBeVisible();
  }
};

export const WritesTheNameOfListsIn16PxSoThatThePhoneDoesNotZoomIn: Story = {
  play: async (context) => {
    const dialog = await opened(context);
    dialog.style.fontSize = 'var(--font-size-body)';
    await expect(within(dialog).getByRole('textbox', { name: 'Name of the new list' })).toHaveStyle({ fontSize: '16px' });
  }
};

const NOTED = of([{ ...FAVOURITES, places: [{ ...PALAIS, note: 'Fermé le mardi' }] }]);

export const ShowsTheNoteToChange: Story = {
  args: { lists: NOTED },
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('textbox', { name: 'Your note' })).toHaveValue('Fermé le mardi');
  }
};

export const TellsTheNoteIsNeverShared: Story = {
  args: { lists: NOTED },
  play: async (context) => {
    await expect(within(await opened(context)).getByRole('textbox', { name: 'Your note' })).toHaveAccessibleDescription(
      'It stays yours: sharing a list never sends it.'
    );
  }
};

export const SavesTheNoteWritten: Story = {
  args: { lists: NOTED },
  play: async (context) => {
    const dialog = within(await opened(context));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Your note' }), ' et le 1er mai');
    await userEvent.click(dialog.getByRole('button', { name: 'Save the note' }));
    expect(edits.at(-1)).toEqual({ kind: 'noted', place: PALAIS, note: 'Fermé le mardi et le 1er mai' });
  }
};

export const ClosesOnceTheNoteIsSaved: Story = {
  args: { lists: NOTED },
  play: async (context) => {
    const dialog = await opened(context);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save the note' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

export const AsksForNoNoteOnPlaceNotSaved: Story = {
  args: { lists: of([{ ...FAVOURITES, places: [] }]) },
  play: async (context) => {
    expect(within(await opened(context)).queryByRole('textbox', { name: 'Your note' })).toBeNull();
  }
};

const FAVOURITES_ROW = /^Favourites/u;

export const KeepsTheNoteWrittenWhenListIsTouched: Story = {
  args: { lists: NOTED },
  play: async (context) => {
    const dialog = within(await opened(context));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Your note' }), ', gratuit');
    await userEvent.click(dialog.getByRole('button', { name: FAVOURITES_ROW }));
    expect(edits.slice(-2).map(({ kind }) => kind)).toEqual(['noted', 'touched']);
  }
};
