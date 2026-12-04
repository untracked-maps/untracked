import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import type { PlaceList } from '../../../../domain/place-lists';
import type { ListInUse } from '../../domain/lists-in-use';
import MyPlaces from './my-places.slot.svelte';

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const SUNDAY: PlaceList = {
  id: 'list-1',
  name: 'Restos du dimanche',
  icon: 'star',
  colour: '#E0862F',
  places: [
    { id: 'a', name: 'Chez A', coordinates: { longitude: 2.35, latitude: 48.86 } },
    { id: 'b', name: 'Chez B', coordinates: { longitude: 2.35, latitude: 48.87 } }
  ]
};

const listNumbered = (number: number): ListInUse => ({
  list: { id: `list-${number}`, name: `Liste ${number}`, icon: 'star', colour: '#2A5BD7', places: [] }
});

const listsOf = (count: number): readonly ListInUse[] => [
  { list: FAVOURITES },
  ...Array.from({ length: count - 1 }, (_, index) => listNumbered(index + 2))
];

const made: string[] = [];

const closed: string[] = [];

const closings = new Subject<void>();

const meta: Meta<typeof MyPlaces> = {
  component: MyPlaces,
  args: {
    open: of(true),
    lists: of([{ list: FAVOURITES }, { list: SUNDAY, addedDaysAgo: 1 }]),
    onMake: (name: string): void => {
      made.push(name);
    },
    onClose: (): void => {
      closed.push('closed');
    },
    closings,
    customise: createRawSnippet(() => ({ render: () => '<button type="button">Customise the categories</button>' }))
  }
};

export default meta;

type Story = StoryObj<typeof MyPlaces>;

const screenOfMyPlaces = (): Promise<HTMLElement> => screen.findByRole('region', { name: 'My places' });

const rows = async (): Promise<readonly HTMLElement[]> => {
  await screen.findByRole('region', { name: 'Lists' });
  return screen.getAllByRole('listitem');
};

const field = (): Promise<HTMLElement> => screen.findByRole('textbox', { name: 'Name of the new list' });

export const StaysHiddenWhileClosed: Story = {
  args: { open: of(false) },
  play: () => {
    expect(screen.queryByRole('region', { name: 'My places' })).toBeNull();
  }
};

export const IsTitledMyPlaces: Story = {
  play: async () => {
    await expect(await screenOfMyPlaces()).toBeVisible();
  }
};

export const NamesEachListWithItsCount: Story = {
  play: async () => {
    await expect((await rows())[0]).toHaveTextContent('Favourites 0 places');
  }
};

export const TellsWhenItsLastPlaceWasAdded: Story = {
  play: async () => {
    await expect((await rows())[1]).toHaveTextContent('Restos du dimanche 2 places Place added yesterday');
  }
};

export const ShowsFiveListsWhole: Story = {
  args: { lists: of(listsOf(5)) },
  play: async () => {
    expect(await rows()).toHaveLength(5);
  }
};

export const ShowsFourOfSixLists: Story = {
  args: { lists: of(listsOf(6)) },
  play: async () => {
    expect(await rows()).toHaveLength(4);
  }
};

export const OffersToSeeTheOtherLists: Story = {
  args: { lists: of(listsOf(6)) },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'See the 2 other lists' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  }
};

export const ShowsTheOtherListsWhenAsked: Story = {
  args: { lists: of(listsOf(6)) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'See the 2 other lists' }));
    expect(await rows()).toHaveLength(6);
  }
};

export const ShowsLessWhenAsked: Story = {
  args: { lists: of(listsOf(6)) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'See the 2 other lists' }));
    await userEvent.click(await screen.findByRole('button', { name: 'See less' }));
    expect(await rows()).toHaveLength(4);
  }
};

export const MakesListUnderTheNameTyped: Story = {
  play: async () => {
    await userEvent.type(await field(), 'Week-end Lyon{Enter}');
    expect(made.at(-1)).toBe('Week-end Lyon');
  }
};

export const EmptiesTheFieldOnceTheListIsMade: Story = {
  play: async () => {
    await userEvent.type(await field(), 'Bars{Enter}');
    await expect(await field()).toHaveValue('');
  }
};

export const KeepsTheNameOfListThatExists: Story = {
  play: async () => {
    await userEvent.type(await field(), ' favourites {Enter}');
    await expect(await field()).toHaveValue(' favourites ');
  }
};

export const MakesNothingWithoutName: Story = {
  play: async () => {
    const before = made.length;
    await userEvent.type(await field(), '   {Enter}');
    expect(made).toHaveLength(before);
  }
};

export const TellsNameIsTaken: Story = {
  play: async () => {
    await userEvent.type(await field(), ' favourites {Enter}');
    await expect(await field()).toHaveAccessibleDescription('A list already bears this name.');
  }
};

export const MarksTakenNameAsInvalid: Story = {
  play: async () => {
    await userEvent.type(await field(), ' favourites {Enter}');
    await expect(await field()).toHaveAttribute('aria-invalid', 'true');
  }
};

export const MakesNoListUnderTakenName: Story = {
  play: async () => {
    const before = made.length;
    await userEvent.type(await field(), ' favourites {Enter}');
    expect(made).toHaveLength(before);
  }
};

export const AsksForNameWithoutOne: Story = {
  play: async () => {
    await userEvent.type(await field(), '   {Enter}');
    await expect(await field()).toHaveAccessibleDescription('Give the list a name.');
  }
};

export const ForgetsRefusalOnceNameChanges: Story = {
  play: async () => {
    await userEvent.type(await field(), ' favourites {Enter}s');
    await expect(await field()).not.toHaveAccessibleDescription();
  }
};

export const TellsThePlacesStayOnTheDevice: Story = {
  play: async () => {
    await expect(await screen.findByText('Your places stay on this device: no account, no server.')).toBeVisible();
  }
};

export const OffersToCustomiseTheCategories: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Customise the categories' })).toBeVisible();
  }
};

export const ClosesWithItsButton: Story = {
  play: async () => {
    const before = closed.length;
    await userEvent.click(await screen.findByRole('button', { name: 'Close My places' }));
    expect(closed).toHaveLength(before + 1);
  }
};

export const ClosesWhenAsked: Story = {
  play: async () => {
    const before = closed.length;
    await screenOfMyPlaces();
    closings.next();
    await waitFor(() => expect(closed).toHaveLength(before + 1));
  }
};

export const ShowsNoListBeforeTheyAreRead: Story = {
  args: { lists: new Subject<readonly ListInUse[]>() },
  play: async () => {
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const CanBeReducedOnceEnlarged: Story = {
  globals: { viewport: { value: 'phone' } },
  args: { lists: of(listsOf(6)) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'See the 2 other lists' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
    await expect(await screen.findByRole('button', { name: 'Reduce the sheet' })).toBeVisible();
  }
};
