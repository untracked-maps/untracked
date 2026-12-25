import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { Subject } from 'rxjs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { ComponentProps } from 'svelte';
import type { Closable } from '#libraries/design/closable';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { OwnShortcut } from '../../../../domain/shortcuts';
import type { ShortcutEdit } from '../../domain/keep-shortcuts';
import type { WindowMode } from '../components/shortcuts.presenter';
import ShortcutWindow from './shortcut-window.slot.svelte';

const STADE: SavedPlace = {
  id: 'stade',
  name: 'Stade Sébastien Charléty, terrain synthétique numéro deux',
  kind: 'stadium',
  coordinates: { longitude: 2.3466, latitude: 48.8187 },
  address: {
    houseNumber: '99',
    street: 'Boulevard Kellermann',
    postalCode: '75013',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  }
};

const MUSEE: SavedPlace = { id: 'musee', name: 'Musée', coordinates: { longitude: 2.3376, latitude: 48.8606 } };

const FOOT: OwnShortcut = { id: 'shortcut-3', name: 'Foot', icon: 'sport', place: STADE };

type Recorded = {
  readonly edits: ShortcutEdit[];
  readonly toggles: boolean[];
  readonly requests: Subject<WindowMode>;
  readonly closings: Subject<void>;
  readonly args: {
    readonly requests: Subject<WindowMode>;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly closable: Closable;
  };
};

const recorded = (): Recorded => {
  const edits: ShortcutEdit[] = [];
  const toggles: boolean[] = [];
  const requests = new Subject<WindowMode>();
  const closings = new Subject<void>();
  return {
    edits,
    toggles,
    requests,
    closings,
    args: {
      requests,
      onEdit: (edit): void => {
        edits.push(edit);
      },
      closable: {
        onToggle: (open): void => {
          toggles.push(open);
        },
        closings
      }
    }
  };
};

const meta: Meta<typeof ShortcutWindow> = {
  component: ShortcutWindow,
  args: { id: 'shortcut-window', ...recorded().args }
};

export default meta;

type Story = StoryObj<typeof ShortcutWindow>;

type Context = StoryContext<ComponentProps<typeof ShortcutWindow>>;

const dialogIn = ({ canvasElement }: Context): Promise<HTMLElement> =>
  within(canvasElement).findByRole('dialog', { hidden: true });

const asked = async (context: Context, mode: WindowMode, requests: Subject<WindowMode>): Promise<HTMLElement> => {
  const dialog = await dialogIn(context);
  requests.next(mode);
  await within(dialog).findByRole('textbox', { name: 'Name' });
  return dialog;
};

const PARIS = /Paris/u;

const NEW: WindowMode = { kind: 'new' };

const ADD: WindowMode = { kind: 'add', place: STADE };

const EDIT: WindowMode = { kind: 'edit', shortcut: FOOT };

const titled = recorded();

export const IsTitledNewShortcut: Story = {
  args: titled.args,
  play: async (context) => {
    await expect(await asked(context, NEW, titled.requests)).toHaveAccessibleName('New shortcut');
  }
};

const empty = recorded();

export const OffersAnEmptyName: Story = {
  args: empty.args,
  play: async (context) => {
    await expect(within(await asked(context, NEW, empty.requests)).getByRole('textbox')).toHaveValue('');
  }
};

const example = recorded();

export const GivesExamplesOfNames: Story = {
  args: example.args,
  play: async (context) => {
    await expect(within(await asked(context, NEW, example.requests)).getByRole('textbox')).toHaveAttribute(
      'placeholder',
      'Football, Gym, Mum’s…'
    );
  }
};

const longest = recorded();

export const NamesHaveThirtyCharactersAtMost: Story = {
  args: longest.args,
  play: async (context) => {
    await expect(within(await asked(context, NEW, longest.requests)).getByRole('textbox')).toHaveAttribute('maxlength', '30');
  }
};

const icons = recorded();

export const OffersTwelveIcons: Story = {
  args: icons.args,
  play: async (context) => {
    expect(within(await asked(context, NEW, icons.requests)).getAllByRole('radio')).toHaveLength(12);
  }
};

const other = recorded();

export const ChoosesOtherAtFirst: Story = {
  args: other.args,
  play: async (context) => {
    await expect(within(await asked(context, NEW, other.requests)).getByRole('radio', { name: 'Other' })).toBeChecked();
  }
};

const next = recorded();

export const SaysTheAddressComesNext: Story = {
  args: next.args,
  play: async (context) => {
    await expect(within(await asked(context, NEW, next.requests)).getByText('You will choose the address next.')).toBeVisible();
  }
};

const unnamed = recorded();

export const WaitsForOneNameBeforeTheAddress: Story = {
  args: unnamed.args,
  play: async (context) => {
    await expect(
      within(await asked(context, NEW, unnamed.requests)).getByRole('button', { name: 'Choose the address' })
    ).toBeDisabled();
  }
};

const blank = recorded();

export const WaitsForOneNameOfMoreThanSpaces: Story = {
  args: blank.args,
  play: async (context) => {
    const dialog = await asked(context, NEW, blank.requests);
    await userEvent.type(within(dialog).getByRole('textbox'), '   ');
    await expect(within(dialog).getByRole('button', { name: 'Choose the address' })).toBeDisabled();
  }
};

const named = recorded();

const typedNew = async (context: Context): Promise<HTMLElement> => {
  const dialog = await asked(context, NEW, named.requests);
  await userEvent.type(within(dialog).getByRole('textbox'), 'Foot');
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Sport' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Choose the address' }));
  return dialog;
};

export const AsksTheAddressOfTheNewShortcut: Story = {
  args: named.args,
  play: async (context) => {
    await typedNew(context);
    expect(named.edits).toEqual([{ kind: 'asked', waiting: { kind: 'new', name: 'Foot', icon: 'sport' } }]);
  }
};

const closedOnceNamed = recorded();

export const ClosesOnceTheAddressIsAsked: Story = {
  args: closedOnceNamed.args,
  play: async (context) => {
    const dialog = await asked(context, NEW, closedOnceNamed.requests);
    await userEvent.type(within(dialog).getByRole('textbox'), 'Foot');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Choose the address' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

const adding = recorded();

export const IsTitledAddToTheShortcutsFromThePlace: Story = {
  args: adding.args,
  play: async (context) => {
    await expect(await asked(context, ADD, adding.requests)).toHaveAccessibleName('Add to the shortcuts');
  }
};

const proposed = recorded();

export const ProposesThirtyCharactersOfThePlaceName: Story = {
  args: proposed.args,
  play: async (context) => {
    await expect(within(await asked(context, ADD, proposed.requests)).getByRole('textbox')).toHaveValue(
      'Stade Sébastien Charléty, terr'
    );
  }
};

const typed = recorded();

export const ChoosesTheIconOfTheTypeOfPlace: Story = {
  args: typed.args,
  play: async (context) => {
    await expect(within(await asked(context, ADD, typed.requests)).getByRole('radio', { name: 'Sport' })).toBeChecked();
  }
};

const recalled = recorded();

export const RecallsTheAddressOfThePlace: Story = {
  args: recalled.args,
  play: async (context) => {
    await expect(
      await within(await asked(context, ADD, recalled.requests)).findByText('99 Boulevard Kellermann, 75013 Paris')
    ).toBeVisible();
  }
};

const nowhere = recorded();

export const RecallsNoAddressWhenThePlaceHasNone: Story = {
  args: nowhere.args,
  play: async (context) => {
    const dialog = await asked(context, { kind: 'add', place: MUSEE }, nowhere.requests);
    expect(within(dialog).queryByText(PARIS)).toBeNull();
  }
};

const added = recorded();

export const AddsThePlaceToTheShortcuts: Story = {
  args: added.args,
  play: async (context) => {
    const dialog = await asked(context, { kind: 'add', place: MUSEE }, added.requests);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(added.edits).toEqual([{ kind: 'added', name: 'Musée', icon: 'other', place: MUSEE }]);
  }
};

const editing = recorded();

export const IsTitledChangeTheShortcut: Story = {
  args: editing.args,
  play: async (context) => {
    await expect(await asked(context, EDIT, editing.requests)).toHaveAccessibleName('Change the shortcut');
  }
};

const kept = recorded();

export const ShowsTheNameOfTheShortcut: Story = {
  args: kept.args,
  play: async (context) => {
    await expect(within(await asked(context, EDIT, kept.requests)).getByRole('textbox')).toHaveValue('Foot');
  }
};

const changed = recorded();

export const SavesTheNewNameAndIcon: Story = {
  args: changed.args,
  play: async (context) => {
    const dialog = await asked(context, EDIT, changed.requests);
    await userEvent.clear(within(dialog).getByRole('textbox'));
    await userEvent.type(within(dialog).getByRole('textbox'), 'Rugby');
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Nature' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(changed.edits).toEqual([{ kind: 'changed', id: 'shortcut-3', name: 'Rugby', icon: 'nature' }]);
  }
};

const busy = recorded();

export const KeepsTheWindowAskedFirstWhileOpen: Story = {
  args: busy.args,
  play: async (context) => {
    const dialog = await asked(context, NEW, busy.requests);
    busy.requests.next(EDIT);
    await expect(dialog).toHaveAccessibleName('New shortcut');
  }
};

const again = recorded();

export const StartsAfreshEachTime: Story = {
  args: again.args,
  play: async (context) => {
    const dialog = await asked(context, EDIT, again.requests);
    again.closings.next();
    await waitFor(() => expect(within(dialog).queryByRole('textbox')).toBeNull());
    await asked(context, NEW, again.requests);
    await expect(within(dialog).getByRole('textbox')).toHaveValue('');
  }
};

const toggled = recorded();

export const TellsWhenItOpens: Story = {
  args: toggled.args,
  play: async (context) => {
    await asked(context, NEW, toggled.requests);
    expect(toggled.toggles.at(-1)).toBe(true);
  }
};

const closed = recorded();

export const ClosesWhenAsked: Story = {
  args: closed.args,
  play: async (context) => {
    const dialog = await asked(context, NEW, closed.requests);
    closed.closings.next();
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
  }
};

export const DrawsNoFormWhileClosed: Story = {
  play: async (context) => {
    expect(within(await dialogIn(context)).queryByRole('textbox', { hidden: true })).toBeNull();
  }
};

const unasked = recorded();

export const OpensWhenNothingAsksItToClose: Story = {
  args: { ...unasked.args, closable: undefined },
  play: async (context) => {
    await expect(await asked(context, NEW, unasked.requests)).toHaveAttribute('open');
  }
};

const wide = recorded();

export const SpreadsItsButtonOverTheWindow: Story = {
  args: wide.args,
  play: async (context) => {
    const dialog = await asked(context, NEW, wide.requests);
    const submit = within(dialog).getByRole('button', { name: 'Choose the address' });
    expect(submit.offsetWidth).toBe(submit.closest('form')?.offsetWidth);
  }
};
