import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, delay, map, NEVER, type Observable, of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import type { Coordinates, PlaceList, SavedPlace, SharedList } from '../../../../domain/place-lists';
import type { ListInUse } from '../../domain/lists-in-use';
import type { ListEdit } from '../../domain/save-place';
import type { ListShared } from '../components/opened-list.presenter';
import type { TransferSent, TransferShown } from '../components/transfer.presenter';
import MyPlaces from './my-places.slot.svelte';

type Transfer = TransferShown['transfer'];

const FAVOURITES: PlaceList = { id: 'favourites', icon: 'heart', colour: '#D63A7A', places: [] };

const SUNDAY: PlaceList = {
  id: 'list-1',
  name: 'Restos du dimanche',
  icon: 'star',
  colour: '#E0862F',
  places: [
    { id: 'a', name: 'Chez A', coordinates: { longitude: 2.35, latitude: 48.86 }, kind: 'restaurant' },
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

const edits: ListEdit[] = [];

const placesOpened: SavedPlace[] = [];

const framings: (readonly Coordinates[])[] = [];

const closed: string[] = [];

const closings = new Subject<void>();

const SHORTCUT_ROW = `<ul aria-label="Shortcuts"></ul>`;

const meta: Meta<typeof MyPlaces> = {
  component: MyPlaces,
  args: {
    open: of(true),
    lists: of([{ list: FAVOURITES }, { list: SUNDAY, lastDone: { done: 'added', daysAgo: 1 } }]),
    onEdit: (edit: ListEdit): void => {
      edits.push(edit);
      if (edit.kind === 'made') {
        made.push(edit.name);
      }
    },
    position: of(undefined),
    views: of({ center: { longitude: 2.35, latitude: 48.875 } }),
    typeOf: (kind): string | undefined => (kind === 'restaurant' ? 'Eating place' : undefined),
    onOpenPlace: (place: SavedPlace): void => {
      placesOpened.push(place);
    },
    onFrame: (places: readonly Coordinates[]): void => {
      framings.push(places);
    },
    onClose: (): void => {
      closed.push('closed');
    },
    closings,
    customise: 'categories-editor',
    shortcuts: createRawSnippet(() => ({ render: () => SHORTCUT_ROW }))
  }
};

export default meta;

type Story = StoryObj<typeof MyPlaces>;

const screenOfMyPlaces = (): Promise<HTMLElement> => screen.findByRole('region', { name: 'My places' });

const rows = async (): Promise<readonly HTMLElement[]> => {
  const region = await screen.findByRole('region', { name: 'Lists' });
  return within(region).getAllByRole('listitem');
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

const middleOf = (element: Element | null | undefined): number => {
  const { top = Number.NaN, height = Number.NaN } = element?.getBoundingClientRect() ?? {};
  return Math.round(top + height / 2);
};

export const CentresTheNameOfListWithoutDateOnItsDot: Story = {
  play: async () => {
    const [row] = await rows();
    expect(middleOf(row?.querySelector('.name'))).toBe(middleOf(row?.querySelector('.dot')));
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

export const ShowsTheShortcutsAboveTheLists: Story = {
  play: async () => {
    const lists = await screen.findByRole('region', { name: 'Lists' });
    expect(screen.getByRole('list', { name: 'Shortcuts' }).compareDocumentPosition(lists)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  }
};

export const SaysTheCategoriesOpenInWindow: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Customise the categories' })).toHaveAttribute(
      'commandfor',
      'categories-editor'
    );
  }
};

export const OffersNoCategoriesWithoutTheirEditor: Story = {
  args: { customise: undefined },
  play: async () => {
    await screen.findByRole('region', { name: 'Your data' });
    expect(screen.queryByRole('button', { name: 'Customise the categories' })).toBeNull();
  }
};

export const OffersToCustomiseTheCategories: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Customise the categories' })).toBeVisible();
  }
};

export const ClosesFromTheSamePlaceAsThePlacesDoOnPhone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    const button = await screen.findByRole('button', { name: 'Close My places' });
    const sheet = button.closest('[data-sheet-open]') ?? document.body;
    await waitFor(() => {
      const { top, right } = button.getBoundingClientRect();
      const { top: sheetTop, right: sheetRight } = sheet.getBoundingClientRect();
      expect([top - sheetTop, sheetRight - right]).toEqual([14, 14]);
    });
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

const reopened = new BehaviorSubject(true);

const listsChanging = new BehaviorSubject<readonly ListInUse[]>([{ list: FAVOURITES }, { list: SUNDAY }]);

const SUNDAY_ROW = /^Restos du dimanche/u;

const FAVOURITES_ROW = /^Favourites/u;

const A_PLACE = /^Chez/u;

const PLACE_A = /^Chez A/u;

const openSunday = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: SUNDAY_ROW }));
};

const openFavourites = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: FAVOURITES_ROW }));
};

const editButton = (): Promise<HTMLElement> => screen.findByRole('button', { name: 'Edit' });

const editSunday = async (): Promise<void> => {
  await openSunday();
  await userEvent.click(await editButton());
};

const renamedTo = async (typed: string): Promise<HTMLElement> => {
  await editSunday();
  const name = await screen.findByRole('textbox', { name: 'New name of the list' });
  await userEvent.clear(name);
  await userEvent.type(name, typed);
  return name;
};

const askDeletion = async (): Promise<void> => {
  await editSunday();
  await userEvent.click(await screen.findByRole('button', { name: 'Delete the list “Restos du dimanche”' }));
};

const openedPlaces = async (): Promise<readonly string[]> => {
  const list = await screen.findByRole('region', { name: 'Restos du dimanche' });
  await waitFor(() => expect(list.querySelectorAll('li')).toHaveLength(2));
  return [...list.querySelectorAll('.name')].map((name) => name.textContent);
};

export const PointsToEachList: Story = {
  play: async () => {
    expect((await rows())[0]?.querySelectorAll('.chevron svg')).toHaveLength(1);
  }
};

export const LeavesTheNameOfTheNewListWithoutBox: Story = {
  play: async () => {
    await expect(await field()).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' });
  }
};

export const TellsWhenListWasOpened: Story = {
  args: { lists: of([{ list: FAVOURITES, lastDone: { done: 'opened', daysAgo: 0 } }]) },
  play: async () => {
    await expect((await rows())[0]).toHaveTextContent('Favourites 0 places Opened today');
  }
};

export const OpensListWhenTouched: Story = {
  play: async () => {
    await openSunday();
    await expect(await screen.findByRole('heading', { level: 2, name: 'Restos du dimanche' })).toBeVisible();
  }
};

export const UsesTheListOpened: Story = {
  play: async () => {
    await openSunday();
    expect(edits.at(-1)).toStrictEqual({ kind: 'opened', list: 'list-1' });
  }
};

export const ShowsThePlacesNearestTheCentreOfTheMapFirst: Story = {
  play: async () => {
    await openSunday();
    expect(await openedPlaces()).toStrictEqual(['Chez B', 'Chez A']);
  }
};

export const SaysThePlacesAreByDistance: Story = {
  play: async () => {
    await openSunday();
    await expect(await screen.findByText('2 places, by distance')).toBeVisible();
  }
};

export const ShowsThePlacesNearestTheVisitorFirst: Story = {
  args: { position: of({ longitude: 2.35, latitude: 48.855 }) },
  play: async () => {
    await openSunday();
    expect(await openedPlaces()).toStrictEqual(['Chez A', 'Chez B']);
  }
};

export const SaysThePlacesAreNearestTheVisitorFirst: Story = {
  args: { position: of({ longitude: 2.35, latitude: 48.855 }) },
  play: async () => {
    await openSunday();
    await expect(await screen.findByText('2 places, nearest to you first')).toBeVisible();
  }
};

export const ShowsTheTypeOfPlace: Story = {
  play: async () => {
    await openSunday();
    await expect(await screen.findByText('Eating place')).toBeVisible();
  }
};

const CASTLE = /^Château/u;

const CASTLE_ALONE = /^Château \d/u;

export const TellsHowFarOnePlaceIs: Story = {
  args: { position: of({ longitude: 2.35, latitude: 48.855 }) },
  play: async () => {
    await openSunday();
    await expect(await screen.findByRole('button', { name: PLACE_A })).toHaveTextContent('560 m');
  }
};

export const TellsWhereOnePlaceIs: Story = {
  args: {
    lists: of([
      {
        list: {
          ...SUNDAY,
          places: [
            {
              id: 'flore',
              name: 'Café de Flore',
              kind: 'restaurant',
              coordinates: { longitude: 2.3326, latitude: 48.8541 },
              address: {
                houseNumber: '172',
                street: 'Boulevard Saint-Germain',
                postalCode: '75006',
                addressLocality: 'Paris',
                addressCountry: 'FR'
              }
            }
          ]
        }
      }
    ])
  },
  play: async () => {
    await openSunday();
    await expect(await screen.findByText('Eating place · 172 Boulevard Saint-Germain, 75006 Paris')).toBeVisible();
  }
};

export const TitlesTheOpenedListLikeEverySheet: Story = {
  play: async () => {
    await openSunday();
    await expect(await screen.findByRole('heading', { level: 2, name: 'Restos du dimanche' })).toHaveStyle({
      fontSize: '24px'
    });
  }
};

export const HidesTheTitleWhileTheListIsEdited: Story = {
  play: async () => {
    await editSunday();
    await screen.findByRole('textbox', { name: 'New name of the list' });
    expect(screen.queryByRole('heading', { level: 2, name: 'Restos du dimanche' })).toBeNull();
  }
};

export const ShowsTheNameOnlyOfOnePlaceOfAnUnknownType: Story = {
  args: {
    lists: of([
      {
        list: {
          ...SUNDAY,
          places: [{ id: 'c', name: 'Château', coordinates: { longitude: 2.35, latitude: 48.86 }, kind: 'castle' }]
        }
      }
    ])
  },
  play: async () => {
    await openSunday();
    await expect(await screen.findByRole('button', { name: CASTLE })).toHaveTextContent(CASTLE_ALONE);
  }
};

export const ShowsNoPlaceBeforeTheMapIsKnown: Story = {
  args: { views: NEVER },
  play: async () => {
    await openSunday();
    await screen.findByRole('heading', { level: 2, name: 'Restos du dimanche' });
    expect(screen.queryByRole('button', { name: A_PLACE })).toBeNull();
  }
};

export const FramesTheMapOnThePlacesOfTheList: Story = {
  play: async () => {
    await openSunday();
    await waitFor(() => expect(framings.at(-1)).toStrictEqual(SUNDAY.places.map(({ coordinates }) => coordinates)));
  }
};

export const FramesNothingForEmptyList: Story = {
  play: async () => {
    const before = framings.length;
    await openFavourites();
    await screen.findByRole('heading', { level: 2, name: 'Favourites' });
    expect(framings).toHaveLength(before);
  }
};

export const TellsHowToFillEmptyList: Story = {
  play: async () => {
    await openFavourites();
    await expect(await screen.findByText('No place yet: touch “Save” on the sheet of a place.')).toBeVisible();
  }
};

export const OpensPlaceOfTheList: Story = {
  play: async () => {
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: PLACE_A }));
    expect(placesOpened.at(-1)?.id).toBe('a');
  }
};

export const GoesBackToTheLists: Story = {
  play: async () => {
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Back to My places' }));
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const ClosesTheOpenedList: Story = {
  play: async () => {
    const before = closed.length;
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Close the list' }));
    expect(closed).toHaveLength(before + 1);
  }
};

export const ShowsTheListsAgainOnceReopened: Story = {
  args: { open: reopened },
  play: async () => {
    await openSunday();
    reopened.next(false);
    reopened.next(true);
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const ShowsTheListsOnceTheListOpenedIsGone: Story = {
  args: { lists: listsChanging },
  play: async () => {
    await openSunday();
    listsChanging.next([{ list: FAVOURITES }]);
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const HidesTheListOnTheMap: Story = {
  play: async () => {
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Hide on the map' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'hidden', list: 'list-1', hidden: true });
  }
};

export const ShowsHiddenListOnTheMap: Story = {
  args: { lists: of([{ list: { ...SUNDAY, hidden: true } }]) },
  play: async () => {
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Show on the map' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'hidden', list: 'list-1', hidden: false });
  }
};

export const EditsTheListWhenAsked: Story = {
  play: async () => {
    await editSunday();
    await expect(await screen.findByRole('textbox', { name: 'New name of the list' })).toHaveValue('Restos du dimanche');
  }
};

export const ShowsTheButtonsOfTheListInThePeekOnPhone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await openSunday();
    const hide = await screen.findByRole('button', { name: 'Hide on the map' });
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
    expect(hide.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  }
};

export const OpensTheSheetWholeWhileTheListIsEdited: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await editSunday();
    await expect(await screen.findByRole('button', { name: 'Reduce the sheet' })).toBeVisible();
  }
};

export const LowersTheSheetOnceTheEditingEnds: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await editSunday();
    await screen.findByRole('button', { name: 'Reduce the sheet' });
    await userEvent.click(await screen.findByRole('button', { name: 'Done' }));
    await expect(await screen.findByRole('button', { name: 'Enlarge the sheet' })).toBeVisible();
  }
};

export const RenamesTheList: Story = {
  play: async () => {
    await renamedTo('Brunchs{Enter}');
    expect(edits.at(-1)).toStrictEqual({ kind: 'renamed', list: 'list-1', name: 'Brunchs' });
  }
};

export const EndsTheEditingOnceRenamed: Story = {
  play: async () => {
    await editSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Done' }));
    await expect(await editButton()).toBeVisible();
  }
};

export const RefusesTheNameOfAnotherList: Story = {
  play: async () => {
    await expect(await renamedTo(' favourites {Enter}')).toHaveAccessibleDescription('A list already bears this name.');
  }
};

export const GivesTheListAnotherPictogram: Story = {
  play: async () => {
    await editSunday();
    await userEvent.click(await screen.findByRole('radio', { name: 'Book' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'restyled', list: 'list-1', icon: 'book', colour: '#E0862F' });
  }
};

export const GivesTheListAnotherColour: Story = {
  play: async () => {
    await editSunday();
    await userEvent.click(await screen.findByRole('radio', { name: 'Blue' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'restyled', list: 'list-1', icon: 'star', colour: '#2A5BD7' });
  }
};

export const TakesPlaceOutOfTheList: Story = {
  play: async () => {
    await editSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Take Chez A out of the list' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'takenOut', list: 'list-1', place: SUNDAY.places[0] });
  }
};

export const AsksBeforeDeletingTheList: Story = {
  play: async () => {
    await askDeletion();
    await expect(
      await screen.findByRole('dialog', { name: 'Delete the list “Restos du dimanche”?' })
    ).toHaveAccessibleDescription('Its 2 places will leave My places too, except those in another list.');
  }
};

export const DeletesTheList: Story = {
  play: async () => {
    await askDeletion();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'deleted', list: 'list-1' });
  }
};

export const KeepsTheListWhenTheDeletionIsCancelled: Story = {
  play: async () => {
    await askDeletion();
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(edits.at(-1)?.kind).toBe('opened');
  }
};

const swipedToTheEnd = async (label: string): Promise<void> => {
  const row = (await screen.findByRole('button', { name: label })).parentElement;
  row?.scrollTo({ left: row.scrollWidth, behavior: 'instant' });
};

export const TakesOutPlaceSwipedToTheEnd: Story = {
  play: async () => {
    await openSunday();
    await swipedToTheEnd('Take Chez A out of the list');
    await waitFor(() => expect(edits.at(-1)).toMatchObject({ kind: 'takenOut', list: 'list-1', place: { id: 'a' } }));
  }
};

export const AsksBeforeDeletingTheListSwipedToTheEnd: Story = {
  play: async () => {
    await swipedToTheEnd('Delete the list “Restos du dimanche”');
    await expect(await screen.findByRole('dialog', { name: 'Delete the list “Restos du dimanche”?' })).toBeVisible();
  }
};

export const LeavesFavouritesWithoutBin: Story = {
  play: async () => {
    expect(within((await rows())[0] ?? document.body).getAllByRole('button')).toHaveLength(1);
  }
};

export const LeavesTheListReceivedWithoutBin: Story = {
  args: { received: of({ name: 'Expos', icon: 'star', colour: '#2A5BD7', places: SUNDAY.places }) },
  play: async () => {
    const [place] = await within(await screen.findByRole('region', { name: 'Expos' })).findAllByRole('listitem');
    expect(within(place ?? document.body).getAllByRole('button')).toHaveLength(1);
  }
};

export const EditsFavouritesWithoutNameNorDeletion: Story = {
  play: async () => {
    await openFavourites();
    await userEvent.click(await editButton());
    await screen.findByRole('radio', { name: 'Heart' });
    expect(screen.queryByRole('textbox', { name: 'New name of the list' })).toBeNull();
  }
};

export const EndsTheEditingOfFavourites: Story = {
  play: async () => {
    await openFavourites();
    await userEvent.click(await editButton());
    await userEvent.click(await screen.findByRole('button', { name: 'Done' }));
    await expect(await editButton()).toBeVisible();
  }
};

const shared: ListShared[] = [];

const RECEIVED: SharedList = { name: 'Restos de Paul', icon: 'book', colour: '#2A5BD7', places: SUNDAY.places };

const openings = new Subject<string>();

export const SharesTheListOpened: Story = {
  args: {
    onShare: (list: ListShared): void => {
      shared.push(list);
    }
  },
  play: async () => {
    await openSunday();
    await userEvent.click(await screen.findByRole('button', { name: 'Share' }));
    expect(shared.at(-1)?.title).toBe('Restos du dimanche · 2 places');
  }
};

export const TitlesTheListReceivedByItsName: Story = {
  args: { received: of(RECEIVED) },
  play: async () => {
    await expect(await screen.findByRole('heading', { level: 2, name: 'Restos de Paul' })).toBeVisible();
  }
};

export const CountsThePlacesOfTheListReceived: Story = {
  args: { received: of(RECEIVED) },
  play: async () => {
    await expect(await screen.findByText('Shared list · 2 places')).toBeVisible();
  }
};

export const AddsTheListReceived: Story = {
  args: { received: of(RECEIVED) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add to My places' }));
    expect(edits.at(-1)).toStrictEqual({ kind: 'received', list: RECEIVED });
  }
};

export const OffersNoWayBackFromTheListReceived: Story = {
  args: { received: of(RECEIVED) },
  play: async () => {
    await screen.findByRole('button', { name: 'Add to My places' });
    expect(screen.queryByRole('button', { name: 'Back to My places' })).toBeNull();
  }
};

export const OpensTheListAsked: Story = {
  args: { openings },
  play: async () => {
    await screen.findByRole('region', { name: 'Lists' });
    openings.next('list-1');
    await expect(await screen.findByRole('heading', { level: 2, name: 'Restos du dimanche' })).toBeVisible();
  }
};

const TRANSFER_LINK = 'https://example.org/#transfer=abc';

const LONG_TRANSFER_LINK = `https://example.org/#transfer=${'a'.repeat(1500)}`;

const linkOf = (link: string | undefined) => (): Observable<string | undefined> => of(link);

const TOO_LONG = /^Too much for a QR code/u;

const WARNING = /^This link holds all your places/u;

const transfersSent: TransferSent[] = [];

const sendTransfer = (sent: TransferSent): void => {
  transfersSent.push(sent);
};

const transferToggles: boolean[] = [];

const TRANSFER: Transfer = { lists: [{ ...RECEIVED, favourites: true }], shortcuts: { own: [] } };

const TRANSFER_SHOWN: TransferShown = { transfer: TRANSFER, shortcuts: 'Home and 1 shortcut' };

const openTransfer = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Transfer to another device' }));
};

export const OpensTheTransferWindowFromItsRow: Story = {
  args: { transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByRole('region', { name: 'Transfer' })).toBeVisible();
  }
};

const TRANSFER_TOLD = {
  transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer },
  transferClosable: {
    onToggle: (open: boolean): void => {
      transferToggles.push(open);
    },
    closings: NEVER
  }
};

const transferClosings = new Subject<void>();

export const GoesBackToTheListsWhenTheTransferIsClosed: Story = {
  args: {
    transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer },
    transferClosable: { onToggle: (): undefined => undefined, closings: transferClosings }
  },
  play: async () => {
    await openTransfer();
    await screen.findByRole('region', { name: 'Transfer' });
    transferClosings.next();
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const TellsTheTransferIsLeft: Story = {
  args: TRANSFER_TOLD,
  play: async () => {
    await openTransfer();
    await userEvent.click(await screen.findByRole('button', { name: 'Back to My places' }));
    await waitFor(() => expect(transferToggles.at(-1)).toBe(false));
  }
};

export const MovesTheFocusToTheScreenOpened: Story = {
  args: { transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByRole('heading', { level: 2, name: 'Transfer' })).toHaveFocus();
  }
};

export const TellsTheWindowOfTransferIsOpen: Story = {
  args: TRANSFER_TOLD,
  play: async () => {
    await openTransfer();
    await waitFor(() => expect(transferToggles.at(-1)).toBe(true));
  }
};

export const DrawsTheCodeOfTheTransferLink: Story = {
  args: { transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByRole('img', { name: 'Transfer QR code' })).toBeVisible();
  }
};

export const TellsTheTransferLinkIsTooLongForItsCode: Story = {
  args: { transfer: { link: linkOf(LONG_TRANSFER_LINK), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByText(TOO_LONG)).toBeVisible();
  }
};

export const SendsTheTransferLink: Story = {
  args: {
    transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer }
  },
  play: async () => {
    await openTransfer();
    await userEvent.click(await screen.findByRole('button', { name: 'Send the link' }));
    expect(transfersSent.at(-1)).toStrictEqual({ title: 'My places', url: TRANSFER_LINK, copied: 'Link copied' });
  }
};

export const WarnsTheTransferLinkHoldsEveryPlace: Story = {
  args: { transfer: { link: linkOf(TRANSFER_LINK), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByText(WARNING)).toBeVisible();
  }
};

export const TellsThereIsNoPlaceToTransfer: Story = {
  args: { transfer: { link: linkOf(undefined), onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByText('No place to transfer yet.')).toBeVisible();
  }
};

export const TellsTheTransferLinkIsBeingPrepared: Story = {
  args: { transfer: { link: (): Observable<string | undefined> => NEVER, onSend: sendTransfer } },
  play: async () => {
    await openTransfer();
    await expect(await screen.findByText('Preparing…')).toBeVisible();
  }
};

export const OffersNoTransferWithoutItsLink: Story = {
  play: async () => {
    await screen.findByRole('region', { name: 'Lists' });
    expect(screen.queryByRole('button', { name: 'Transfer to another device' })).toBeNull();
  }
};

export const TitlesTheTransferReceived: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    await expect(await screen.findByRole('heading', { level: 2, name: 'Get your places back' })).toBeVisible();
  }
};

const editOnceAdded = async (): Promise<(typeof edits)[number] | undefined> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Add to this device' }));
  return edits.at(-1);
};

export const CountsThePlacesTransferred: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    await expect(await screen.findByText('2 places in 1 list')).toBeVisible();
  }
};

export const NamesTheShortcutsTransferred: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    await expect(await screen.findByText('Home and 1 shortcut')).toBeVisible();
  }
};

export const NamesNoShortcutWhenNoneIsTransferred: Story = {
  args: { transferred: of({ ...TRANSFER_SHOWN, shortcuts: undefined }) },
  play: async () => {
    await screen.findByText('2 places in 1 list');
    expect(screen.queryByText('Home and 1 shortcut')).toBeNull();
  }
};

export const CountsTheCategoriesTransferred: Story = {
  args: { transferred: of({ ...TRANSFER_SHOWN, categories: '2 categories to add to the bar' }) },
  play: async () => {
    await expect(await screen.findByText('2 categories to add to the bar')).toBeVisible();
  }
};

export const TellsWhenCategoriesComeWithoutShortcuts: Story = {
  args: { transferred: of({ ...TRANSFER_SHOWN, shortcuts: undefined, categories: '2 categories to add to the bar' }) },
  play: async () => {
    expect(await editOnceAdded()).toStrictEqual({ kind: 'transferred', lists: TRANSFER.lists, besides: true });
  }
};

export const AddsTheListsTransferred: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    expect(await editOnceAdded()).toStrictEqual({ kind: 'transferred', lists: TRANSFER.lists, besides: true });
  }
};

export const AddsNoShortcutWhenNoneIsTransferred: Story = {
  args: { transferred: of({ ...TRANSFER_SHOWN, shortcuts: undefined }) },
  play: async () => {
    expect(await editOnceAdded()).toStrictEqual({ kind: 'transferred', lists: TRANSFER.lists, besides: false });
  }
};

export const ClosesWhenTheTransferIsIgnored: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    const before = closed.length;
    await userEvent.click(await screen.findByRole('button', { name: 'Ignore' }));
    expect(closed.length).toBe(before + 1);
  }
};

type Backup = NonNullable<ComponentProps<typeof MyPlaces>['backup']>;

type Answer = ReturnType<Backup['restore']> extends Observable<infer A> ? A : never;

type Imported = ReturnType<Backup['importPlaces']> extends Observable<infer A> ? A : never;

const BACKUP_FILE = new File(['{}'], 'untracked-maps-my-places-2026-12-06.json', { type: 'application/json' });

const PASSWORD = 'rue des Martyrs';

const WRONG = 'rue de Rivoli';

const FILE_FIELD = 'input[type=file]';

const BACK_UP = /^Back up/u;

const HOLDS = /^A file with your lists, your notes, Home, Work, your shortcuts and the categories you added/u;

const NOBODY_READS = /^Without this password, nobody can read the file/u;

const WHAT_IS_RESTORED = /^Choose an Untracked Maps backup file/u;

const passwordsUsed: (string | undefined)[] = [];

const filesShared: File[] = [];

const backupsSaved: string[] = [];

const passwordsTried: (string | undefined)[] = [];

const backupToggles: boolean[] = [];

const restoreToggles: boolean[] = [];

const importToggles: boolean[] = [];

const filesImported: File[] = [];

const TAKEOUT_FILE = new File(['PK'], 'takeout-20261031T192046Z-1-001.zip', { type: 'application/zip' });

const backupWith = (changed: Partial<Backup> = {}): Backup => ({
  last: of('Last backup 12 days ago'),
  holdsPlaces: () => of(true),
  backUp: (password): Observable<File> => {
    passwordsUsed.push(password);
    return of(BACKUP_FILE);
  },
  share: (file): Observable<'shared'> => {
    filesShared.push(file);
    return of('shared');
  },
  onSaved: (): void => {
    backupsSaved.push('saved');
  },
  restore: ({ content, password }): Observable<Answer> =>
    content().pipe(
      map((): Answer => {
        passwordsTried.push(password);
        return 'restored';
      })
    ),
  importPlaces: (files): Observable<Imported> => {
    filesImported.push(...files);
    return of('imported');
  },
  ...changed
});

const answering =
  (answers: ReadonlyMap<string | undefined, Answer>): Backup['restore'] =>
  ({ password }): Observable<Answer> =>
    of(answers.get(password) ?? 'not a backup').pipe(delay(1));

const LOCKED: Backup['restore'] = answering(
  new Map<string | undefined, Answer>([
    [undefined, 'protected'],
    [PASSWORD, 'restored'],
    [WRONG, 'wrong password']
  ])
);

const openBackup = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: BACK_UP }));
};

const typePassword = async (password: string, confirmation: string): Promise<void> => {
  await userEvent.type(await screen.findByLabelText('Password (optional, to encrypt the file)'), password);
  await userEvent.type(screen.getByLabelText('Confirm the password'), confirmation);
};

const createBackup = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Create the backup' }));
};

const openRestore = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Restore a backup' }));
};

const fileInput = async (name = 'Restore'): Promise<HTMLInputElement> => {
  const shown = await screen.findByRole('region', { name });
  return waitFor(() => {
    const input = shown.querySelector(FILE_FIELD);
    return input instanceof HTMLInputElement ? input : Promise.reject(new Error('No file to choose'));
  });
};

const choose = async (files: readonly File[], window = 'Restore'): Promise<void> => {
  const input = await fileInput(window);
  const chosen = new DataTransfer();
  files.map((file) => chosen.items.add(file));
  input.files = chosen.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

const IMPORT_WINDOW = 'Your Google Maps places';

const openImport = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Import from Google Maps' }));
};

const imported = async (files: readonly File[]): Promise<void> => {
  await openImport();
  await choose(files, IMPORT_WINDOW);
};

const unlockWith = async (password: string): Promise<void> => {
  await userEvent.type(await screen.findByLabelText('This file is protected: password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
};

export const TellsTheDayOfTheLastBackup: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await expect(await screen.findByText('Last backup 12 days ago')).toBeVisible();
  }
};

export const OpensTheBackupWindowFromItsRow: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await expect(await screen.findByRole('region', { name: 'Back up' })).toBeVisible();
  }
};

export const TellsTheWindowOfBackupIsOpen: Story = {
  args: {
    backup: backupWith(),
    backupClosable: {
      onToggle: (open: boolean): void => {
        backupToggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await openBackup();
    await waitFor(() => expect(backupToggles.at(-1)).toBe(true));
  }
};

export const TellsWhatTheBackupHolds: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await expect(await screen.findByText(HOLDS)).toBeVisible();
  }
};

export const TellsThereIsNoPlaceToBackUp: Story = {
  args: { backup: backupWith({ holdsPlaces: () => of(false) }) },
  play: async () => {
    await openBackup();
    await expect(await screen.findByText('No place to back up yet.')).toBeVisible();
  }
};

export const TellsTheBackupIsBeingChecked: Story = {
  args: { backup: backupWith({ holdsPlaces: () => NEVER }) },
  play: async () => {
    await openBackup();
    await expect(await screen.findByText('Preparing…')).toBeVisible();
  }
};

export const WarnsNobodyReadsTheBackupWithoutItsPassword: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await expect(await screen.findByText(NOBODY_READS)).toBeVisible();
  }
};

export const AdvisesSeveralWordsAsPassword: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await expect(await screen.findByText('A phrase of several words is safer.')).toBeVisible();
  }
};

export const CreatesTheBackupWithoutPassword: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await createBackup();
    expect(passwordsUsed.at(-1)).toBeUndefined();
  }
};

export const LocksTheBackupWithThePasswordTypedTwice: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await typePassword(PASSWORD, PASSWORD);
    await createBackup();
    expect(passwordsUsed.at(-1)).toBe(PASSWORD);
  }
};

export const TellsThePasswordIsTooShort: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await typePassword('Martyrs', 'Martyrs');
    await expect(await screen.findByText('8 characters at least')).toBeVisible();
  }
};

export const WaitsForEightCharacters: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await typePassword('Martyrs', 'Martyrs');
    await expect(screen.getByRole('button', { name: 'Create the backup' })).toBeDisabled();
  }
};

export const TellsTheConfirmationDiffers: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await typePassword(PASSWORD, WRONG);
    await expect(await screen.findByText('The two passwords differ.')).toBeVisible();
  }
};

export const MarksTheConfirmationThatDiffersAsInvalid: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await typePassword(PASSWORD, WRONG);
    await expect(screen.getByLabelText('Confirm the password')).toBeInvalid();
  }
};

export const TellsTheBackupIsBeingMade: Story = {
  args: { backup: backupWith({ backUp: () => NEVER }) },
  play: async () => {
    await openBackup();
    await createBackup();
    await expect(await screen.findByText('Preparing…')).toBeVisible();
  }
};

export const SharesTheFileOfTheBackup: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await createBackup();
    expect(filesShared.at(-1)).toBe(BACKUP_FILE);
  }
};

export const HandsOverTheBackupSaved: Story = {
  args: { backup: backupWith() },
  play: async () => {
    const before = backupsSaved.length;
    await openBackup();
    await createBackup();
    expect(backupsSaved.length).toBe(before + 1);
  }
};

export const ClosesTheWindowOnceTheBackupIsSaved: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openBackup();
    await createBackup();
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Back up' })).toBeNull());
  }
};

export const KeepsTheWindowWhenTheShareIsClosed: Story = {
  args: { backup: backupWith({ share: () => of('cancelled') }) },
  play: async () => {
    await openBackup();
    await createBackup();
    await expect(await screen.findByRole('button', { name: 'Create the backup' })).toBeVisible();
  }
};

export const DownloadsTheFileWhenItCannotBeShared: Story = {
  args: { backup: backupWith({ share: () => of('refused') }) },
  play: async () => {
    const before = backupsSaved.length;
    await openBackup();
    await createBackup();
    expect(backupsSaved.length).toBe(before + 1);
  }
};

export const SavesNothingWhenNothingIsLeftToBackUp: Story = {
  args: { backup: backupWith({ backUp: () => of(undefined) }) },
  play: async () => {
    const before = backupsSaved.length;
    await openBackup();
    await createBackup();
    expect(backupsSaved.length).toBe(before);
  }
};

export const OffersNoBackupWithoutIt: Story = {
  play: async () => {
    await screen.findByRole('region', { name: 'Lists' });
    expect(screen.queryByRole('button', { name: 'Restore a backup' })).toBeNull();
  }
};

export const OpensTheRestoreWindowFromItsRow: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openRestore();
    await expect(await screen.findByRole('region', { name: 'Restore' })).toBeVisible();
  }
};

export const TellsTheWindowOfRestoreIsOpen: Story = {
  args: {
    backup: backupWith(),
    restoreClosable: {
      onToggle: (open: boolean): void => {
        restoreToggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await openRestore();
    await waitFor(() => expect(restoreToggles.at(-1)).toBe(true));
  }
};

export const TellsWhatIsRestored: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openRestore();
    await expect(await screen.findByText(WHAT_IS_RESTORED)).toBeVisible();
  }
};

const choiceOfFileOpened = async (window: string): Promise<unknown> => {
  const input = await fileInput(window);
  const clicks = new Promise((resolve) => {
    input.addEventListener('click', (event) => resolve(event.preventDefault()), { once: true });
  });
  await userEvent.click(
    within(await screen.findByRole('region', { name: window })).getByRole('button', { name: 'Choose the file' })
  );
  return clicks;
};

export const OpensTheChoiceOfFileFromItsButton: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openRestore();
    await expect(choiceOfFileOpened('Restore')).resolves.toBeUndefined();
  }
};

export const RestoresTheFileChosen: Story = {
  args: { backup: backupWith() },
  play: async () => {
    const before = passwordsTried.length;
    await openRestore();
    await choose([BACKUP_FILE]);
    await waitFor(() => expect(passwordsTried.length).toBe(before + 1));
  }
};

export const ClosesTheWindowOnceRestored: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Restore' })).toBeNull());
  }
};

export const ReadsNothingWhenTheChoiceIsClosed: Story = {
  args: { backup: backupWith() },
  play: async () => {
    const before = passwordsTried.length;
    await openRestore();
    await choose([]);
    expect(passwordsTried.length).toBe(before);
  }
};

export const TellsTheFileIsBeingRead: Story = {
  args: { backup: backupWith({ restore: () => NEVER }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await expect(await screen.findByText('Preparing…')).toBeVisible();
  }
};

export const AsksForThePasswordOfTheProtectedFile: Story = {
  args: { backup: backupWith({ restore: LOCKED }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await expect(await screen.findByLabelText('This file is protected: password')).toBeVisible();
  }
};

export const RestoresTheFileWithItsPassword: Story = {
  args: { backup: backupWith({ restore: LOCKED }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await unlockWith(PASSWORD);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Restore' })).toBeNull());
  }
};

export const TellsThePasswordIsWrong: Story = {
  args: { backup: backupWith({ restore: LOCKED }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await unlockWith(WRONG);
    await expect(await screen.findByText('Wrong password')).toBeVisible();
  }
};

export const MarksTheWrongPasswordAsInvalid: Story = {
  args: { backup: backupWith({ restore: LOCKED }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await unlockWith(WRONG);
    await waitFor(() => expect(screen.getByLabelText('This file is protected: password')).toBeInvalid());
  }
};

export const RefusesAnotherFile: Story = {
  args: { backup: backupWith({ restore: () => of('not a backup') }) },
  play: async () => {
    await openRestore();
    await choose([BACKUP_FILE]);
    await expect(await screen.findByText('This file is not an Untracked Maps backup')).toBeVisible();
  }
};

export const TellsTheDayOfTheBackupRestored: Story = {
  args: { transferred: of({ ...TRANSFER_SHOWN, from: 'From a backup of December 6, 2026' }) },
  play: async () => {
    await expect(await screen.findByText('From a backup of December 6, 2026')).toBeVisible();
  }
};

export const TellsTheTransferComesFromAnotherDevice: Story = {
  args: { transferred: of(TRANSFER_SHOWN) },
  play: async () => {
    await expect(await screen.findByText('From another device')).toBeVisible();
  }
};

export const OpensTheImportWindowFromItsRow: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openImport();
    await expect(await screen.findByRole('region', { name: IMPORT_WINDOW })).toBeVisible();
  }
};

export const OpensTheImportWindowWhenAskedTo: Story = {
  args: { backup: backupWith(), importOpenings: of(undefined) },
  play: async () => {
    await expect(await screen.findByRole('region', { name: IMPORT_WINDOW })).toBeVisible();
  }
};

export const TellsTheWindowOfImportIsOpen: Story = {
  args: {
    backup: backupWith(),
    importClosable: {
      onToggle: (open: boolean): void => {
        importToggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await openImport();
    await waitFor(() => expect(importToggles.at(-1)).toBe(true));
  }
};

export const LinksToTheExportOfGoogle: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openImport();
    await expect(await screen.findByRole('link', { name: 'takeout.google.com' })).toHaveAttribute(
      'href',
      'https://takeout.google.com/'
    );
  }
};

export const PutsNoSpaceBeforeTheCommaAfterTheLink: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openImport();
    await expect((await screen.findByRole('link', { name: 'takeout.google.com' })).closest('li')).toHaveTextContent(
      'Open takeout.google.com, tap'
    );
  }
};

export const TellsTheFileIsReadOnTheDevice: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openImport();
    await expect(await screen.findByText('The file is read on your phone: it is sent nowhere.')).toBeVisible();
  }
};

export const OpensTheChoiceOfFilesToImportFromItsButton: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await openImport();
    await expect(choiceOfFileOpened(IMPORT_WINDOW)).resolves.toBeUndefined();
  }
};

export const ImportsEveryFileChosen: Story = {
  args: { backup: backupWith() },
  play: async () => {
    const before = filesImported.length;
    await imported([TAKEOUT_FILE, TAKEOUT_FILE]);
    await waitFor(() => expect(filesImported.length).toBe(before + 2));
  }
};

export const ClosesTheImportWindowOnceImported: Story = {
  args: { backup: backupWith() },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await waitFor(() => expect(screen.queryByRole('region', { name: IMPORT_WINDOW })).toBeNull());
  }
};

export const ImportsNothingWhenTheChoiceIsClosed: Story = {
  args: { backup: backupWith() },
  play: async () => {
    const before = filesImported.length;
    await imported([]);
    expect(filesImported.length).toBe(before);
  }
};

export const TellsTheExportIsBeingRead: Story = {
  args: { backup: backupWith({ importPlaces: () => NEVER }) },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await expect(await screen.findByText('Reading the file…')).toBeVisible();
  }
};

export const WaitsForTheExportBeingRead: Story = {
  args: { backup: backupWith({ importPlaces: () => NEVER }) },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Choose the file' })).toBeDisabled());
  }
};

export const TellsTheFileCouldNotBeRead: Story = {
  args: { backup: backupWith({ importPlaces: () => of('unreadable') }) },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await expect(await screen.findByText('This file could not be read. Choose the .zip archive Google sent.')).toBeVisible();
  }
};

export const TellsTheExportHoldsNoPlace: Story = {
  args: { backup: backupWith({ importPlaces: () => of('empty') }) },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await expect(await screen.findByText('No place found in this file. Choose the Google Maps Takeout archive.')).toBeVisible();
  }
};

export const TellsTheExportIsTooLarge: Story = {
  args: { backup: backupWith({ importPlaces: () => of('too large') }) },
  play: async () => {
    await imported([TAKEOUT_FILE]);
    await expect(
      await screen.findByText('This file is too large: export only “Saved” and “Maps (your places)”.')
    ).toBeVisible();
  }
};

export const TellsWhatTheImportLeftOut: Story = {
  args: {
    transferred: of({ ...TRANSFER_SHOWN, from: 'From Google Maps', told: ['1 place not found, not added: Chez Janou'] })
  },
  play: async () => {
    await expect(await screen.findByText('1 place not found, not added: Chez Janou')).toBeVisible();
  }
};

const CONTRIBUTIONS_LINE = createRawSnippet(() => ({ render: () => '<button type="button">My contributions</button>' }));

const CONTRIBUTIONS_SCREEN = createRawSnippet((onBack: () => () => void) => ({
  render: (): string => '<button type="button">Level 2 of 4</button>',
  setup: (button): void => button.addEventListener('click', onBack())
}));

export const ShowsTheContributionsUnderTheLists: Story = {
  args: { contributions: CONTRIBUTIONS_LINE },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'My contributions' })).toBeVisible();
  }
};

export const OpensTheContributionsWhenAsked: Story = {
  args: { contributions: CONTRIBUTIONS_LINE, contributionsScreen: CONTRIBUTIONS_SCREEN, contributionOpenings: of('opened') },
  play: async () => {
    await expect(await screen.findByText('Level 2 of 4')).toBeVisible();
  }
};

export const LeavesTheContributionsForTheLists: Story = {
  args: { contributions: CONTRIBUTIONS_LINE, contributionsScreen: CONTRIBUTIONS_SCREEN, contributionOpenings: of('opened') },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Level 2 of 4' }));
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const ShowsTheListsOnceMyPlacesIsReopened: Story = {
  args: {
    open: of(true, false, true).pipe(delay(0)),
    contributionsScreen: CONTRIBUTIONS_SCREEN,
    contributionOpenings: of('opened')
  },
  play: async () => {
    await expect(await screen.findByRole('region', { name: 'Lists' })).toBeVisible();
  }
};

export const KeepsTheWayOutWhenNoContributionCanBeShown: Story = {
  args: { contributionOpenings: of('opened') },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Close My places' })).toBeVisible();
  }
};

export const KeepsTheWayOutWhenNothingCanBeImported: Story = {
  args: { importOpenings: of(undefined) },
  play: async () => {
    await expect(await screen.findByRole('region', { name: IMPORT_WINDOW })).toBeVisible();
  }
};

const NOTED_PLACE: SavedPlace = {
  id: 'c',
  name: 'Chez C',
  coordinates: { longitude: 2.35, latitude: 48.86 },
  note: 'Réserver la terrasse'
};

export const ShowsTheNoteOfPlace: Story = {
  args: { lists: of([{ list: { ...SUNDAY, places: [NOTED_PLACE] } }]) },
  play: async () => {
    await openSunday();
    await expect(await screen.findByText('Réserver la terrasse')).toBeVisible();
  }
};
