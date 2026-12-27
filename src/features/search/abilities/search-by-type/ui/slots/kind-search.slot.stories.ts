import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, NEVER, of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import { type CategoryChoice, type CategoryKey, ROW_KEYS } from '../../../../domain/categories';
import type { Place } from '../../../../domain/place';
import type { KindSearch } from '../../domain/search-by-type';
import KindSearchPanel from './kind-search.slot.svelte';

type Story = StoryObj<typeof KindSearchPanel>;

const GARCIA: Place = {
  id: 'cafe-garcia',
  name: 'Café Garcia',
  kind: 'cafe',
  address: { houseNumber: '97', street: 'Rue de Paris', postalCode: '75019', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.86 },
  fame: 0
};

const NOEL: Place = { ...GARCIA, id: 'cafe-noel', name: 'Café Noel' };

const FOUND: KindSearch = { status: 'found', category: 'cafes', places: [GARCIA, NOEL], framed: true };

const CLOSED: KindSearch = { status: 'closed' };

const recordedIn = (events: string[]): Partial<ComponentProps<typeof KindSearchPanel>> => ({
  onChoose: (category?: CategoryKey): void => {
    events.push(category ?? 'closed');
  },
  onChoosePlace: (place: Place): void => {
    events.push(place.id);
  }
});

const chip = (name: string): HTMLElement => screen.getByRole('button', { name });

const GARCIA_BUTTON = /^Café Garcia/u;

const cafes = (): HTMLElement => screen.getByRole('region', { name: 'Cafés' });

const insetsInSheet = (closeButton: HTMLElement): readonly (number | undefined)[] => {
  const button = closeButton.getBoundingClientRect();
  const sheet = closeButton.closest('[data-sheet-open]')?.getBoundingClientRect();
  return [button.top - (sheet?.top ?? 0), (sheet?.right ?? 0) - button.right];
};

export const ClosesFromTheSamePlaceAsThePlacesDoOnPhone: Story = {
  args: { search: of(FOUND) },
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await waitFor(() => expect(insetsInSheet(screen.getByRole('button', { name: 'Close the list' }))).toEqual([14, 14]));
  }
};

export const ChipsOfferMyPlacesRestaurantsCafesMetroAndPharmaciesInThatOrder: Story = {
  play: async () => {
    await expect(screen.getByRole('list', { name: 'Kinds of places' })).toHaveTextContent(
      'My places Restaurants Cafés Metro Pharmacies'
    );
  }
};

export const ChipsStayWithinNarrowPhoneScreen: Story = {
  globals: { viewport: { value: 'narrowPhone' } },
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('list', { name: 'Kinds of places' }).getBoundingClientRect().right).toBeLessThanOrEqual(
        document.documentElement.clientWidth
      )
    );
  }
};

export const ChipsWaitForThePageToBeReady: Story = {
  args: { ready: false },
  play: async () => {
    await expect(chip('Cafés')).toHaveAttribute('aria-disabled', 'true');
  }
};

const touchedBeforeReady: string[] = [];

export const ChipsDoNothingBeforeThePageIsReady: Story = {
  args: {
    ready: false,
    ...recordedIn(touchedBeforeReady),
    onMyPlaces: (): void => {
      touchedBeforeReady.push('my places');
    }
  },
  play: async () => {
    await userEvent.click(chip('Cafés'));
    await userEvent.click(chip('My places'));
    expect(touchedBeforeReady).toEqual([]);
  }
};

const myPlacesTouched: string[] = [];

export const ChipOfMyPlacesOpensTheScreenOfMyPlaces: Story = {
  args: {
    ...recordedIn(myPlacesTouched),
    onMyPlaces: (): void => {
      myPlacesTouched.push('my places');
    }
  },
  play: async () => {
    await userEvent.click(chip('My places'));
    expect(myPlacesTouched).toEqual(['my places']);
  }
};

export const ChipOfMyPlacesShowsTheScreenIsOpen: Story = {
  args: { myPlaces: of(true) },
  play: async () => {
    await expect(chip('My places')).toHaveAttribute('aria-pressed', 'true');
  }
};

export const ChipsAreNotPressedWhileNoCategoryIsShown: Story = {
  play: async () => {
    await expect(chip('Cafés')).toHaveAttribute('aria-pressed', 'false');
  }
};

export const ChipsShowWhichCategoryIsShown: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(chip('Cafés')).toHaveAttribute('aria-pressed', 'true');
  }
};

export const ChipsTakeDarkerShadeOfTheColourOfTheCategoryShown: Story = {
  args: { search: of(FOUND) },
  play: () => {
    expect(getComputedStyle(chip('Cafés')).backgroundColor).toBe('color(srgb 0.691451 0.345726 0.140078)');
  }
};

export const ChipsWriteTheCategoryShownInWhite: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(chip('Cafés')).toHaveStyle({ color: 'rgb(255, 255, 255)' });
  }
};

const chosenCategory: string[] = [];

export const ChipsChooseTheCategoryPressed: Story = {
  args: recordedIn(chosenCategory),
  play: async () => {
    await userEvent.click(chip('Pharmacies'));
    expect(chosenCategory).toEqual(['pharmacies']);
  }
};

const closedCategory: string[] = [];

export const ChipsCloseTheCategoryShownWhenPressedAgain: Story = {
  args: { search: of(FOUND), ...recordedIn(closedCategory) },
  play: async () => {
    await userEvent.click(chip('Cafés'));
    expect(closedCategory).toEqual(['closed']);
  }
};

export const PlacesAreNotShownWhileNoCategoryIsChosen: Story = {
  play: async () => {
    await expect(screen.queryByRole('region')).not.toBeInTheDocument();
  }
};

export const PlacesAreListedUnderTheNameOfTheCategory: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await waitFor(() => expect(within(cafes()).getByRole('list')).toHaveTextContent('Café Garcia Café Café Noel Café'));
  }
};

const ADD_BUTTON = /Add/u;

const NAMED: KindSearch = {
  status: 'found',
  category: 'named',
  name: 'café garcia',
  fromYou: false,
  places: [GARCIA, NOEL],
  framed: true
};

export const PlacesOfNameAreListedUnderTheTextEntered: Story = {
  args: { search: of(NAMED) },
  play: async () => {
    await expect(await screen.findByRole('region', { name: 'café garcia' })).toHaveTextContent('By distance');
  }
};

export const PlacesOfNameOfferNoCategoryToAdd: Story = {
  args: { search: of(NAMED) },
  play: async () => {
    await expect(
      within(await screen.findByRole('region', { name: 'café garcia' })).queryByRole('button', { name: ADD_BUTTON })
    ).not.toBeInTheDocument();
  }
};

export const PlacesGiveTheKindOfEachPlaceWithoutItsAddress: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: GARCIA_BUTTON })).toHaveAccessibleName('Café Garcia Café'));
  }
};

export const PlacesTellTheVisitorHowManyAreFound: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('2 places near the centre of the map, the nearest first.');
  }
};

export const PlacesTellTheVisitorTheSearchIsOnItsWayWithoutList: Story = {
  args: { search: of<KindSearch>({ status: 'searching', category: 'cafes' }) },
  play: async () => {
    await expect(within(await screen.findByRole('region', { name: 'Cafés' })).queryByRole('list')).not.toBeInTheDocument();
  }
};

export const PlacesKeepTheStatusInThePageWhileClosedSoThatItIsAnnouncedWhenItChanges: Story = {
  play: async () => {
    await expect(screen.getByRole('status')).toBeInTheDocument();
  }
};

const chosenPlace: string[] = [];

export const PlacesStayOpenUnderThePlaceChosenToComeBackOnceItsSheetIsClosed: Story = {
  args: { search: of(FOUND), ...recordedIn(chosenPlace) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: GARCIA_BUTTON }));
    expect(chosenPlace).toEqual(['cafe-garcia']);
  }
};

export const PlacesGiveTheFocusBackToTheChipOfTheCategoryOncePlaceIsChosen: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: GARCIA_BUTTON }));
    await expect(chip('Cafés')).toHaveFocus();
  }
};

const closing = new BehaviorSubject<KindSearch>(FOUND);

export const PlacesCloseOnceTheSearchIsClosed: Story = {
  args: { search: closing },
  play: async () => {
    await screen.findByRole('region', { name: 'Cafés' });
    closing.next(CLOSED);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Cafés' })).not.toBeInTheDocument());
  }
};

const HUBERT: Place = {
  id: 'pharmacie-hubert',
  name: 'Pharmacie Hubert',
  kind: 'pharmacy',
  address: { houseNumber: '11', street: 'Impasse Lepic', postalCode: '75019', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.33, latitude: 48.88 },
  fame: 0
};

const CLOSING_FOUND: KindSearch = { status: 'found', category: 'pharmacies', places: [HUBERT], framed: true };

const HUBERT_BUTTON = /^Pharmacie Hubert/u;

const closingRecordedIn = (choices: string[]): Partial<ComponentProps<typeof KindSearchPanel>> => ({
  onChoose: (category?: CategoryKey): void => {
    choices.push(category ?? 'closed');
  },
  onChoosePlace: ({ id }: Place): void => {
    choices.push(id);
  }
});

const shadowOf = (element: Element | null): string => (element === null ? '' : getComputedStyle(element).boxShadow);

const CLOSING_ARGS: Partial<ComponentProps<typeof KindSearchPanel>> = { search: of(CLOSING_FOUND) };

export const TheCardIsDrawnOnLargeScreenWhileCategoryIsShown: Story = {
  args: { ...CLOSING_ARGS },
  globals: { viewport: { value: 'desktop' } },
  play: async () => {
    const pharmacies = await screen.findByRole('region', { name: 'Pharmacies' });
    expect(shadowOf(pharmacies.closest('.sheet'))).not.toBe('none');
  }
};

export const TheCardIsNotDrawnOnLargeScreenWhileNothingIsShown: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { ...CLOSING_ARGS, search: of<KindSearch>({ status: 'closed' }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.sheet')).toBeNull();
  }
};

const closedByButton: string[] = [];

export const ClosingIsOfferedByButton: Story = {
  args: { ...CLOSING_ARGS, ...closingRecordedIn(closedByButton) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Close the list' }));
    expect(closedByButton).toEqual(['closed']);
  }
};

export const ClosingGivesTheFocusBackToTheChipOfTheCategory: Story = {
  args: { ...CLOSING_ARGS },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Close the list' }));
    await expect(chip('Pharmacies')).toHaveFocus();
  }
};

const askedToClose = new Subject<void>();

const closedWhenAsked: string[] = [];

export const ClosingIsDoneWhenAskedTo: Story = {
  args: { ...CLOSING_ARGS, closings: askedToClose, ...recordedIn(closedWhenAsked) },
  play: async () => {
    await screen.findByRole('region', { name: 'Pharmacies' });
    askedToClose.next();
    expect(closedWhenAsked).toEqual(['closed']);
  }
};

const askedWhileInTheList = new Subject<void>();

export const ClosingGivesTheFocusBackToTheChipWhenAskedToWhileTheFocusIsInTheList: Story = {
  args: { ...CLOSING_ARGS, closings: askedWhileInTheList },
  play: async () => {
    (await screen.findByRole('button', { name: HUBERT_BUTTON })).focus();
    askedWhileInTheList.next();
    await waitFor(() => expect(chip('Pharmacies')).toHaveFocus());
  }
};

const askedWhileElsewhere = new Subject<void>();

export const ClosingLeavesTheFocusWhereItIsWhenAskedToWhileTheFocusIsElsewhere: Story = {
  args: { ...CLOSING_ARGS, closings: askedWhileElsewhere },
  play: async () => {
    await screen.findByRole('region', { name: 'Pharmacies' });
    chip('Cafés').focus();
    askedWhileElsewhere.next();
    await expect(chip('Cafés')).toHaveFocus();
  }
};

const askedWhileNothingIsShown = new Subject<void>();

const closedWhileNothingIsShown: string[] = [];

export const ClosingIsNotDoneWhenAskedToWhileNothingIsShown: Story = {
  args: {
    ...CLOSING_ARGS,
    search: of<KindSearch>({ status: 'closed' }),
    closings: askedWhileNothingIsShown,
    ...recordedIn(closedWhileNothingIsShown)
  },
  play: () => {
    askedWhileNothingIsShown.next();
    expect(closedWhileNothingIsShown).toEqual([]);
  }
};

const closedWithoutChip: string[] = [];

export const ClosingIsOfferedForCategoryWithoutChip: Story = {
  args: {
    ...CLOSING_ARGS,
    search: of<KindSearch>({ status: 'none-near', category: 'hospitals' }),
    ...recordedIn(closedWithoutChip)
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Close the list' }));
    expect(closedWithoutChip).toEqual(['closed']);
  }
};

const bakery = (index: number): Place => ({
  id: `bakery-${index}`,
  name: `Boulangerie ${index}`,
  kind: 'bakery',
  address: { houseNumber: '97', street: 'Rue de Paris', postalCode: '75019', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.35, latitude: 48.86 },
  fame: 0
});

const BAKERIES: KindSearch & { readonly status: 'found' } = {
  status: 'found',
  category: 'bakeries',
  places: [bakery(0), ...Array.from({ length: 24 }, (_, index) => bakery(index + 1))],
  framed: true
};

const sheetIn = async (canvasElement: HTMLElement): Promise<Element> => {
  await screen.findByRole('region', { name: 'Bakeries' });
  return canvasElement.querySelector('.sheet') ?? canvasElement;
};

const enlarged = async (): Promise<void> => {
  await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
};

const onPhone = (args: Partial<ComponentProps<typeof KindSearchPanel>> = {}): Story => ({
  globals: { viewport: { value: 'phone' } },
  args: { search: of<KindSearch>(BAKERIES), ...args }
});

export const OpenAsPeekOf150PxAlongTheBottomTheMapStayingVisible: Story = {
  ...onPhone(),
  play: async ({ canvasElement }) => {
    const sheet = await sheetIn(canvasElement);
    await waitFor(() => expect(sheet).toHaveStyle({ position: 'fixed', blockSize: '150px' }));
  }
};

export const BuildNoSheetUntilKindIsShownSoThatThePageStartsLighter: Story = {
  ...onPhone({ search: of<KindSearch>({ status: 'closed' }) }),
  play: async ({ canvasElement }) => {
    await userEvent.hover(screen.getByRole('button', { name: 'Cafés' }));
    expect(canvasElement.querySelector('.sheet')).toBeNull();
  }
};

export const SayInTheSheetWhereThePlacesListedAre: Story = {
  ...onPhone(),
  play: async ({ canvasElement }) => {
    const sheet = await sheetIn(canvasElement);
    expect(sheet.querySelector('p')?.textContent).toBe('Around the centre of the map');
  }
};

export const CanBeEnlargedWithTheGrip: Story = {
  ...onPhone(),
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Enlarge the sheet' })).toBeVisible();
  }
};

export const CanBeReducedOnceFull: Story = {
  ...onPhone(),
  play: async () => {
    await enlarged();
    await expect(await screen.findByRole('button', { name: 'Reduce the sheet' })).toBeVisible();
  }
};

const anotherKind = new BehaviorSubject<KindSearch>(BAKERIES);

export const GoBackToPeekWhenAnotherKindIsShown: Story = {
  ...onPhone({ search: anotherKind }),
  play: async ({ canvasElement }) => {
    await enlarged();
    anotherKind.next({ ...BAKERIES, category: 'pharmacies' });
    const sheet = canvasElement.querySelector('.sheet') ?? canvasElement;
    await waitFor(() => expect(sheet).toHaveStyle({ blockSize: '150px' }));
  }
};

export const HideBehindTheSheetThatCoversThem: Story = {
  ...onPhone({ covered: true }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.sheet')).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const HideTheTypesWithThem: Story = {
  args: { covered: true },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('list', { name: 'Kinds of places' })).toBeNull();
  }
};

export const ShowWhenNothingCoversThem: Story = {
  ...onPhone(),
  play: async ({ canvasElement }) => {
    const sheet = await sheetIn(canvasElement);
    await waitFor(() => expect(sheet).toHaveStyle({ visibility: 'visible' }));
  }
};

const heights: number[] = [];

export const TellTheHeightOfTheirSheet: Story = {
  ...onPhone({
    onSheetHeight: (height: number): void => {
      heights.push(height);
    }
  }),
  play: async () => {
    await waitFor(() => expect(heights.at(-1)).toBe(150));
  }
};

export const AreNotDrawnAsCardInsideTheSheet: Story = {
  ...onPhone(),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('region', { name: 'Bakeries' })).toHaveStyle({ boxShadow: 'none' }));
  }
};

export const ScrollWithTheSheetRatherThanOnTheirOwn: Story = {
  ...onPhone(),
  play: async () => {
    await waitFor(() =>
      expect(within(screen.getByRole('region', { name: 'Bakeries' })).getByRole('list')).toHaveStyle({ overflowY: 'visible' })
    );
  }
};

const POST_OFFICES: KindSearch = {
  status: 'found',
  category: 'post-offices',
  places: [{ ...GARCIA, id: 'poste-garcia', name: 'Poste Garcia', kind: 'post-office' }],
  framed: true
};

const dotOf = (name: RegExp): Element => screen.getByRole('button', { name }).querySelector('.dot') ?? document.body;

const POST_OFFICE_BUTTON = /^Poste Garcia/u;

export const DotOfPlaceIsHiddenFromAssistiveTechnologies: Story = {
  args: { search: of(POST_OFFICES) },
  play: async () => {
    await expect(dotOf(POST_OFFICE_BUTTON)).toHaveAttribute('aria-hidden', 'true');
  }
};

export const DotOfPlaceIs12PixelsWide: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    const place = await within(cafes()).findByRole('button', { name: GARCIA_BUTTON });
    expect(place.querySelector('.dot')?.getBoundingClientRect().width).toBe(12);
  }
};

export const NameOfPlaceIsWrittenIn16PixelsAndMediumWeight: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(await within(cafes()).findByText('Café Garcia')).toHaveStyle({ fontSize: '16px', fontWeight: '500' });
  }
};

export const DotOfPlaceTakesTheColourOfTheCategoryListed: Story = {
  args: { search: of(POST_OFFICES) },
  play: () => {
    expect(getComputedStyle(dotOf(POST_OFFICE_BUTTON)).backgroundColor).toBe('rgb(199, 151, 43)');
  }
};

const FROM_THE_VISITOR: KindSearch = { ...FOUND, position: { longitude: 2.35, latitude: 48.85 } };

export const PlacesTellTheirDistanceFromTheVisitor: Story = {
  args: { search: of(FROM_THE_VISITOR), locale: 'en' },
  play: async () => {
    await expect(screen.getByRole('button', { name: GARCIA_BUTTON })).toHaveTextContent('1.1 km');
  }
};

export const PlacesTellTheirDistanceInTheLanguageOfThePage: Story = {
  args: { search: of(FROM_THE_VISITOR), locale: 'fr' },
  play: async () => {
    await expect(screen.getByRole('button', { name: GARCIA_BUTTON })).toHaveTextContent('1,1 km');
  }
};

export const PlacesTellNoDistanceWithoutThePositionOfTheVisitor: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(screen.getByRole('button', { name: GARCIA_BUTTON })).not.toHaveTextContent('km');
  }
};

const TERRACE_OFFERED: KindSearch = {
  ...FOUND,
  filters: { when: undefined, active: [], apartShown: false, offered: ['terrace'], matching: 2, apart: [], apartCount: 0 }
};

const WITH_TERRACE: KindSearch = {
  ...FOUND,
  places: [GARCIA],
  filters: { when: undefined, active: ['terrace'], apartShown: false, offered: [], matching: 1, apart: [], apartCount: 1 }
};

const OPEN_NOW: KindSearch = {
  ...FOUND,
  places: [GARCIA],
  filters: { when: { kind: 'now' }, active: [], apartShown: false, offered: [], matching: 1, apart: [], apartCount: 1 }
};

const OPEN_TONIGHT: KindSearch = {
  ...FOUND,
  places: [GARCIA],
  filters: {
    when: { kind: 'at', daysAhead: 0, minutes: 1200 },
    active: [],
    apartShown: true,
    offered: [],
    matching: 1,
    apart: [NOEL],
    apartCount: 1
  }
};

const MONDAY_MORNING = of({ weekday: 1, minutes: 600 });

const filtersRecordedIn = (events: unknown[]): Partial<ComponentProps<typeof KindSearchPanel>> => ({
  clock: MONDAY_MORNING,
  onToggle: (filter): void => {
    events.push(filter);
  },
  onMoment: (choice): void => {
    events.push(choice ?? 'none');
  },
  onApart: (shown): void => {
    events.push(shown);
  }
});

const filtersRow = async (): Promise<HTMLElement> => await screen.findByRole('group', { name: 'Filters' });

export const FiltersOfferOpenNowOpenAtAndTheTableFiltersFound: Story = {
  args: { search: of(TERRACE_OFFERED) },
  play: async () => {
    await expect(await filtersRow()).toHaveTextContent('Open now Open at… Terrace');
  }
};

export const FiltersAreWholeInThePeekOnPhone: Story = {
  args: { search: of(TERRACE_OFFERED), choice: of([{ category: 'cafes', hidden: true }]) },
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    const filter = within(await filtersRow()).getByRole('button', { name: 'Open now' });
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
    expect(filter.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  }
};

export const FiltersAreNotOfferedForListWithoutThem: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await screen.findByRole('region', { name: 'Cafés' });
    await expect(screen.queryByRole('group', { name: 'Filters' })).not.toBeInTheDocument();
  }
};

const toggled: unknown[] = [];

export const FiltersToggleTheTableFilterPressed: Story = {
  args: { search: of(TERRACE_OFFERED), ...filtersRecordedIn(toggled) },
  play: async () => {
    await userEvent.click(within(await filtersRow()).getByRole('button', { name: 'Terrace' }));
    expect(toggled).toEqual(['terrace']);
  }
};

export const FiltersOfferToRemoveTheActiveOne: Story = {
  args: { search: of(WITH_TERRACE) },
  play: async () => {
    await expect(within(await filtersRow()).getByRole('button', { name: 'Remove the filter Terrace' })).toBeVisible();
  }
};

const removed: unknown[] = [];

export const FiltersRemoveTheActiveOneWhenPressed: Story = {
  args: { search: of(WITH_TERRACE), ...filtersRecordedIn(removed) },
  play: async () => {
    await userEvent.click(within(await filtersRow()).getByRole('button', { name: 'Remove the filter Terrace' }));
    expect(removed).toEqual(['terrace']);
  }
};

export const FiltersCountThePlacesThatMatch: Story = {
  args: { search: of(WITH_TERRACE), clock: MONDAY_MORNING },
  play: async () => {
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 place with a terrace'));
  }
};

const opened: unknown[] = [];

export const FiltersChooseOpenNow: Story = {
  args: { search: of(TERRACE_OFFERED), ...filtersRecordedIn(opened) },
  play: async () => {
    await userEvent.click(within(await filtersRow()).getByRole('button', { name: 'Open now' }));
    expect(opened).toEqual(['now']);
  }
};

const removedNow: unknown[] = [];

export const FiltersRemoveOpenNowWhenPressedAgain: Story = {
  args: { search: of(OPEN_NOW), ...filtersRecordedIn(removedNow) },
  play: async () => {
    await userEvent.click(within(await filtersRow()).getByRole('button', { name: 'Open now' }));
    expect(removedNow).toEqual(['none']);
  }
};

export const FiltersShowTheMomentChosen: Story = {
  args: { search: of(OPEN_TONIGHT), clock: MONDAY_MORNING },
  play: async () => {
    await expect(within(await filtersRow()).getByRole('button', { name: 'Tonight 20:00' })).toBeVisible();
  }
};

const removedMoment: unknown[] = [];

export const FiltersRemoveTheMomentByItsCross: Story = {
  args: { search: of(OPEN_TONIGHT), ...filtersRecordedIn(removedMoment) },
  play: async () => {
    await userEvent.click(within(await filtersRow()).getByRole('button', { name: 'Remove the hours filter' }));
    expect(removedMoment).toEqual(['none']);
  }
};

const optionsOf = (select: HTMLElement): readonly string[] =>
  [...select.querySelectorAll('option')].map(({ textContent }) => textContent.trim());

const SHOW_UNKNOWN_HOURS = /^Show the place with unknown hours/u;

const openMenu = async (label = 'Open at…'): Promise<HTMLElement> => {
  await userEvent.click(within(await filtersRow()).getByRole('button', { name: label }));
  return await screen.findByRole('dialog', { name: 'Choose a moment' });
};

export const MomentsOpenOnTheFirstQuickChoice: Story = {
  args: { search: of(TERRACE_OFFERED), clock: MONDAY_MORNING },
  play: async () => {
    await openMenu();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lunch' })).toHaveFocus());
  }
};

const quick: unknown[] = [];

export const MomentsChooseTonightAndClose: Story = {
  args: { search: of(TERRACE_OFFERED), ...filtersRecordedIn(quick) },
  play: async () => {
    await openMenu();
    await userEvent.click(screen.getByRole('button', { name: 'Tonight' }));
    expect(quick).toEqual(['tonight']);
  }
};

export const MomentsCloseOnceQuickChoiceIsMade: Story = {
  args: { search: of(TERRACE_OFFERED), clock: MONDAY_MORNING },
  play: async () => {
    await openMenu();
    await userEvent.click(screen.getByRole('button', { name: 'Tomorrow night' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Choose a moment' })).not.toBeInTheDocument());
  }
};

export const MomentsOfferTodayTomorrowThenTheWeekdays: Story = {
  args: { search: of(TERRACE_OFFERED), clock: MONDAY_MORNING },
  play: async () => {
    await openMenu();
    expect(optionsOf(screen.getByRole('combobox', { name: 'Day' }))).toEqual([
      'Today',
      'Tomorrow',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday'
    ]);
  }
};

const day: unknown[] = [];

export const MomentsChooseTheDayAtTheHourShown: Story = {
  args: { search: of(OPEN_TONIGHT), ...filtersRecordedIn(day) },
  play: async () => {
    await openMenu('Tonight 20:00');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Day' }), 'Thursday');
    expect(day).toEqual([{ day: 3, minutes: 1200 }]);
  }
};

const hour: unknown[] = [];

export const MomentsChooseTheHourOnTheDayShown: Story = {
  args: { search: of(OPEN_TONIGHT), ...filtersRecordedIn(hour) },
  play: async () => {
    await openMenu('Tonight 20:00');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Time' }), '21:30');
    expect(hour).toEqual([{ day: 0, minutes: 1290 }]);
  }
};

const wholeDay: unknown[] = [];

export const MomentsChooseTheWholeDay: Story = {
  args: { search: of(OPEN_TONIGHT), ...filtersRecordedIn(wholeDay) },
  play: async () => {
    await openMenu('Tonight 20:00');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Time' }), 'All day');
    expect(wholeDay).toEqual([{ day: 0 }]);
  }
};

const OPEN_TODAY: KindSearch = {
  ...FOUND,
  places: [GARCIA],
  filters: {
    when: { kind: 'day', daysAhead: 0 },
    active: [],
    apartShown: true,
    offered: [],
    matching: 1,
    apart: [NOEL],
    apartCount: 1
  }
};

const otherDay: unknown[] = [];

export const MomentsKeepTheWholeDayOnTheDayChosen: Story = {
  args: { search: of(OPEN_TODAY), ...filtersRecordedIn(otherDay) },
  play: async () => {
    await openMenu('Today');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Day' }), 'Thursday');
    expect(otherDay).toEqual([{ day: 3 }]);
  }
};

export const FiltersShowTheWholeDayChosenAsActive: Story = {
  args: { search: of(OPEN_TODAY), clock: MONDAY_MORNING },
  play: async () => {
    await expect(within(await filtersRow()).getByRole('button', { name: 'Today' })).toHaveClass('on');
  }
};

const OPEN_AT_A_QUARTER_PAST: KindSearch = {
  ...OPEN_TONIGHT,
  filters: {
    when: { kind: 'at', daysAhead: 0, minutes: 1275 },
    active: [],
    apartShown: false,
    offered: [],
    matching: 1,
    apart: [],
    apartCount: 0
  }
};

export const MomentsShowAnHourTypedBetweenTwoHalfHours: Story = {
  args: { search: of(OPEN_AT_A_QUARTER_PAST), clock: MONDAY_MORNING },
  play: async () => {
    await openMenu('Tonight 21:15');
    await expect(screen.getByRole('combobox', { name: 'Time' })).toHaveDisplayValue('21:15');
  }
};

const laterHour: unknown[] = [];

export const MomentsChooseTheHourAfterTheOneTyped: Story = {
  args: { search: of(OPEN_AT_A_QUARTER_PAST), ...filtersRecordedIn(laterHour) },
  play: async () => {
    await openMenu('Tonight 21:15');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Time' }), '21:30');
    expect(laterHour).toEqual([{ day: 0, minutes: 1290 }]);
  }
};

export const MomentsShareTheMenuEquallyBetweenTheDayAndTheHourOnTheNarrowestPhone: Story = {
  args: { search: of(TERRACE_OFFERED), clock: MONDAY_MORNING },
  globals: { viewport: { value: 'narrowestPhone' } },
  beforeEach: () => {
    const locale = getLocale;
    overwriteGetLocale(() => 'fr');
    return (): void => {
      overwriteGetLocale(locale);
    };
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvert à…' }));
    const menu = await screen.findByRole('dialog', { name: 'Choisir un moment' });
    expect(within(menu).getByRole('combobox', { name: 'Heure' }).offsetWidth).toBe(
      within(menu).getByRole('combobox', { name: 'Jour' }).offsetWidth
    );
  }
};

const menuClosings = new Subject<void>();

export const MomentsCloseWhenAskedTo: Story = {
  args: {
    search: of(TERRACE_OFFERED),
    clock: MONDAY_MORNING,
    momentMenu: { onToggle: (): void => undefined, closings: menuClosings }
  },
  play: async () => {
    await openMenu();
    menuClosings.next();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Choose a moment' })).not.toBeInTheDocument());
  }
};

const told: boolean[] = [];

export const MomentsTellWhetherTheirMenuIsOpen: Story = {
  args: {
    search: of(TERRACE_OFFERED),
    clock: MONDAY_MORNING,
    momentMenu: {
      onToggle: (open): void => {
        told.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await openMenu();
    await waitFor(() => expect(told).toEqual([true]));
  }
};

export const ApartOffersThePlacesWhoseHoursAreUnknown: Story = {
  args: { search: of(OPEN_NOW), clock: MONDAY_MORNING },
  play: async () => {
    await expect(await screen.findByRole('button', { name: SHOW_UNKNOWN_HOURS })).toHaveAttribute('aria-expanded', 'false');
  }
};

const apart: unknown[] = [];

export const ApartShowsThePlacesWhenPressed: Story = {
  args: { search: of(OPEN_NOW), ...filtersRecordedIn(apart) },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: SHOW_UNKNOWN_HOURS }));
    expect(apart).toEqual([true]);
  }
};

export const ApartListsThePlacesShownAfterTheOthers: Story = {
  args: { search: of(OPEN_TONIGHT), clock: MONDAY_MORNING },
  play: async () => {
    await expect(within(cafes()).getByRole('list')).toHaveTextContent('Café Garcia Café Café Noel Café');
  }
};

export const PlacesTellTheirStateAfterTheirKind: Story = {
  args: {
    search: of(FOUND),
    state: createRawSnippet((place: () => Place) => ({ render: (): string => `<span>· state of ${place().name}</span>` }))
  },
  play: async () => {
    await expect(screen.getByRole('button', { name: GARCIA_BUTTON })).toHaveAccessibleName(
      'Café Garcia Café · state of Café Garcia'
    );
  }
};

const VAVIN: Place = { ...GARCIA, id: 'station-vavin', name: 'Vavin', kind: 'station' };

const RASPAIL: Place = { ...GARCIA, id: 'station-raspail', name: 'Raspail', kind: 'station' };

const METRO: KindSearch = {
  status: 'found',
  category: 'metro',
  places: [VAVIN, RASPAIL],
  framed: true,
  timetabled: ['station-vavin']
};

const VAVIN_BUTTON = /^Vavin/u;

const RASPAIL_BUTTON = /^Raspail/u;

const passages = createRawSnippet((place: () => Place, timetabled: () => boolean) => ({
  render: (): string => `<span>${timetabled() ? 'departures' : 'no departures'} of ${place().name}</span>`
}));

export const StationsTellTheirDeparturesInsteadOfTheirKind: Story = {
  args: { search: of(METRO), passages },
  play: async () => {
    await expect(screen.getByRole('button', { name: VAVIN_BUTTON })).toHaveAccessibleName('Vavin departures of Vavin');
  }
};

export const StationsBeyondTheFirstFiveTellNoDepartures: Story = {
  args: { search: of(METRO), passages },
  play: async () => {
    await expect(screen.getByRole('button', { name: RASPAIL_BUTTON })).toHaveAccessibleName('Raspail no departures of Raspail');
  }
};

export const StationsTellOnlyTheirNameWithoutDepartures: Story = {
  args: { search: of(METRO) },
  play: async () => {
    await expect(screen.getByRole('button', { name: VAVIN_BUTTON })).toHaveAccessibleName('Vavin');
  }
};

const ANY_ADD = /^\+ Add/u;

const CAFES_HIDDEN: CategoryChoice = [{ category: 'restaurants' }, { category: 'cafes', hidden: true, name: 'Mes cafés' }];

const added: string[] = [];

export const ChipsFollowTheRowChosenByTheVisitor: Story = {
  args: {
    choice: of<CategoryChoice>([{ category: 'pharmacies' }, { category: 'bakeries' }, { category: 'cafes', hidden: true }])
  },
  play: async () => {
    await expect(screen.getByRole('list', { name: 'Kinds of places' })).toHaveTextContent('Pharmacies Bakeries');
  }
};

export const ChipsBearTheNameTheVisitorGave: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'cafes', name: 'Mes cafés' }]) },
  play: async () => {
    await expect(chip('Mes cafés')).toBeVisible();
  }
};

const pictogramOf = (name: string): Element => chip(name).querySelector('.pictogram') ?? document.body;

const CUP = /^M190-120q/u;

const CROISSANT = /^m829-247-/u;

const pathOf = (name: string): string | null | undefined => chip(name).querySelector('.pictogram path')?.getAttribute('d');

export const PictogramOfChipIsHiddenFromAssistiveTechnologies: Story = {
  play: async () => {
    await expect(pictogramOf('Cafés')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const ChipOfTheOriginalRowBearsItsPictogram: Story = {
  play: async () => {
    await waitFor(() => expect(pathOf('Cafés')).toMatch(CUP));
  }
};

export const ChipAddedByTheVisitorBearsItsPictogram: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'bakeries' }]) },
  play: async () => {
    await waitFor(() => expect(pathOf('Bakeries')).toMatch(CROISSANT));
  }
};

export const PictogramIsDrawnInItsChip: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'bakeries' }]) },
  play: async () => {
    await waitFor(() =>
      expect(chip('Bakeries').querySelector('.pictogram path')?.getBoundingClientRect().width).toBeGreaterThan(8)
    );
  }
};

export const PictogramOfChipBearsTheColourOfItsCategory: Story = {
  play: async () => {
    await expect(pictogramOf('Cafés')).toHaveStyle({ fill: 'rgb(232, 116, 47)' });
  }
};

const LINEAR_BELOW = 0.040_45;

const linear = (channel: number): number => (channel <= LINEAR_BELOW ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

const luminanceOf = (colour: string): number => {
  const pixel = new OffscreenCanvas(1, 1).getContext('2d');
  Object.assign(pixel ?? {}, { fillStyle: colour });
  pixel?.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = [...(pixel?.getImageData(0, 0, 1, 1).data ?? [])].map((value) => linear(value / 255));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const inTheDark = (): (() => void) => {
  document.documentElement.style.setProperty('color-scheme', 'dark');
  return (): void => {
    document.documentElement.style.removeProperty('color-scheme');
  };
};

const contrastOfPictogram = (name: string): number => {
  const inks = [getComputedStyle(pictogramOf(name)).fill, getComputedStyle(chip(name)).backgroundColor].map(luminanceOf);
  return (Math.max(...inks) + 0.05) / (Math.min(...inks) + 0.05);
};

export const PictogramOfThePalestCategoryStandsOutFromItsChip: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'post-offices' }]) },
  play: () => {
    expect(contrastOfPictogram('Post offices')).toBeGreaterThan(3);
  }
};

export const PictogramOfTheDarkestCategoryStandsOutFromItsChipInTheDark: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'police' }]) },
  beforeEach: inTheDark,
  play: () => {
    expect(contrastOfPictogram('Police')).toBeGreaterThan(3);
  }
};

export const PictogramOfChosenChipTakesTheColourOfItsName: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(pictogramOf('Cafés')).toHaveStyle({ fill: 'rgb(255, 255, 255)' });
  }
};

const PICTOGRAM_UNITS = 960;

const SAMPLE = 120;

const CHANNELS = 4;

const VISIBLE = 100;

const canvasOfPictogram = (): OffscreenCanvasRenderingContext2D | null => {
  const canvas = new OffscreenCanvas(SAMPLE, SAMPLE).getContext('2d');
  canvas?.scale(SAMPLE / PICTOGRAM_UNITS, SAMPLE / PICTOGRAM_UNITS);
  canvas?.translate(0, PICTOGRAM_UNITS);
  return canvas;
};

const shareFilledBy = (path: SVGPathElement): number => {
  const drawing = new Path2D();
  drawing.addPath(new Path2D(path.getAttribute('d') ?? ''), path.transform.baseVal.consolidate()?.matrix);
  const canvas = canvasOfPictogram();
  canvas?.fill(drawing);
  Object.assign(canvas ?? {}, { lineJoin: 'round', lineWidth: Number(path.getAttribute('stroke-width')) || Number.EPSILON });
  canvas?.stroke(drawing);
  const pixels = canvas?.getImageData(0, 0, SAMPLE, SAMPLE).data ?? [];
  return [...pixels].filter((value, index) => index % CHANNELS === CHANNELS - 1 && value >= VISIBLE).length / SAMPLE ** 2;
};

const shareFilledIn = (button: Element): number => {
  const path = button.querySelector<SVGPathElement>('.pictogram path');
  return path ? shareFilledBy(path) : 0;
};

const unevenChips = (): readonly string[] =>
  [...document.querySelectorAll('.chip')]
    .map((button): readonly [string, number] => [button.textContent.trim(), shareFilledIn(button)])
    .filter(([, share]) => share < 0.25 || share > 0.48)
    .map(([name, share]) => `${name} ${share.toFixed(2)}`);

const EVERY_CATEGORY: CategoryChoice = ROW_KEYS.map((category) => ({ category }));

export const PictogramsOfTheCategoriesFillAboutTheSameShareOfTheirSpace: Story = {
  args: { choice: of(EVERY_CATEGORY) },
  play: async () => {
    await waitFor(() => expect(unevenChips()).toEqual([]));
  }
};

export const ChipsLeaveRoomForWhatFollowsThem: Story = {
  args: { customise: createRawSnippet(() => ({ render: (): string => '<button type="button">More</button>' })) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'More' })).toBeVisible();
  }
};

const DOOR = createRawSnippet(() => ({
  render: (): string => '<button type="button" style="box-sizing: border-box; block-size: 26px">More</button>'
}));

const middleOf = (element: Element): number => {
  const { top, height } = element.getBoundingClientRect();
  return top + height / 2;
};

export const WhatFollowsTheChipsIsInLineWithThemOnPhone: Story = {
  args: { customise: DOOR },
  globals: { viewport: { value: 'phone' } },
  play: () => {
    expect(middleOf(chip('More'))).toBe(middleOf(chip('Cafés')));
  }
};

export const WhatFollowsTheChipsIsInLineWithTheFirstOnesOnLargeScreen: Story = {
  args: { customise: DOOR },
  globals: { viewport: { value: 'desktop' } },
  play: () => {
    expect(middleOf(chip('More'))).toBe(middleOf(chip('Cafés')));
  }
};

export const ChipOfThePostOfficeWritesInDarkOnItsYellow: Story = {
  args: {
    search: of<KindSearch>({ status: 'found', category: 'post-offices', places: [GARCIA], framed: true }),
    choice: of<CategoryChoice>([{ category: 'post-offices' }])
  },
  play: async () => {
    await expect(chip('Post offices')).toHaveStyle({ color: 'rgb(28, 29, 31)', backgroundColor: 'rgb(199, 151, 43)' });
  }
};

export const ListBearsTheNameTheVisitorGave: Story = {
  args: { search: of(FOUND), choice: of(CAFES_HIDDEN) },
  play: async () => {
    await expect(screen.getByRole('region', { name: 'Mes cafés' })).toBeVisible();
  }
};

export const ListOffersToAddAnyHiddenCategoryToTheRow: Story = {
  args: { search: of(FOUND), choice: of(CAFES_HIDDEN) },
  play: async () => {
    await expect(screen.getByRole('button', { name: '+ Add “Mes cafés” to your categories' })).toBeVisible();
  }
};

export const ListOffersNothingToAddForAnyCategoryOfTheRow: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: ANY_ADD })).not.toBeInTheDocument();
  }
};

export const ListAddsTheCategoryOnceAsked: Story = {
  args: {
    search: of(FOUND),
    choice: of(CAFES_HIDDEN),
    onAdd: (category: CategoryKey, name: string): void => {
      added.push(`${category}: ${name}`);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: '+ Add “Mes cafés” to your categories' }));
    await waitFor(() => expect(added).toEqual(['cafes: Mes cafés']));
  }
};

export const TitleSaysTheCuisineAsked: Story = {
  args: { search: of<KindSearch>({ ...FOUND, category: 'restaurants', dish: 'italian' }) },
  play: async () => {
    await expect(await screen.findByRole('region', { name: 'Italian Restaurants' })).toHaveTextContent('Café Garcia');
  }
};

export const TitleSaysTheCuisineNoPlaceNearServes: Story = {
  args: { search: of<KindSearch>({ status: 'none-near', category: 'restaurants', dish: 'greek' }) },
  play: async () => {
    await expect(await screen.findByRole('region', { name: 'Greek Restaurants' })).toHaveTextContent('None in this area');
  }
};

const meta: Meta<typeof KindSearchPanel> = {
  component: KindSearchPanel,
  parameters: {
    viewport: {
      options: {
        desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' } },
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        narrowestPhone: { name: 'Narrowest phone', styles: { width: '320px', height: '568px' } }
      }
    }
  },
  args: {
    search: of(CLOSED),
    onChoose: (): void => undefined,
    onChoosePlace: (): void => undefined,
    onAdd: (): void => undefined
  }
};

export default meta;
