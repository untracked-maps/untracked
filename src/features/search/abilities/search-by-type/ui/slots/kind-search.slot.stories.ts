import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import type { ComponentProps } from 'svelte';
import type { Place } from '../../../../domain/place';
import type { CategoryKey } from '../../domain/categories';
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

export const ChipsOfferRestaurantsCafesAndPharmaciesInThatOrder: Story = {
  play: async () => {
    await expect(screen.getByRole('list', { name: 'Kinds of places' })).toHaveTextContent('Restaurants Cafés Pharmacies');
  }
};

export const ChipsWaitForThePageToBeReady: Story = {
  args: { ready: false },
  play: async () => {
    await expect(chip('Cafés')).toBeDisabled();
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
    await waitFor(() =>
      expect(within(cafes()).getByRole('list')).toHaveTextContent(
        'Café Garcia Café · 97 Rue de Paris, 75019 Paris Café Noel Café · 97 Rue de Paris, 75019 Paris'
      )
    );
  }
};

export const PlacesGiveTheKindAndAddressOfEachPlace: Story = {
  args: { search: of(FOUND) },
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('button', { name: GARCIA_BUTTON })).toHaveAccessibleName(
        'Café Garcia Café · 97 Rue de Paris, 75019 Paris'
      )
    );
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

export const SayInTheSheetHowManyPlacesAreListed: Story = {
  ...onPhone(),
  play: async ({ canvasElement }) => {
    const sheet = await sheetIn(canvasElement);
    expect(sheet.querySelector('p')?.textContent).toBe('25 places near the centre of the map, the nearest first.');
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

const MIXED: KindSearch = {
  status: 'found',
  category: 'cafes',
  places: [
    { ...GARCIA, id: 'boulangerie-garcia', name: 'Boulangerie Garcia', kind: 'bakery' },
    { ...GARCIA, id: 'pharmacie-garcia', name: 'Pharmacie Garcia', kind: 'pharmacy' },
    { ...GARCIA, id: 'ecole-garcia', name: 'École Garcia', kind: 'school' }
  ],
  framed: true
};

const BAKERY_BUTTON = /^Boulangerie Garcia/u;

const PHARMACY_BUTTON = /^Pharmacie Garcia/u;

const SCHOOL_BUTTON = /^École Garcia/u;

const dotOf = (name: RegExp): Element => screen.getByRole('button', { name }).querySelector('[data-kind]') ?? document.body;

export const DotOfPlaceIsHiddenFromAssistiveTechnologies: Story = {
  args: { search: of(MIXED) },
  play: async () => {
    await expect(dotOf(BAKERY_BUTTON)).toHaveAttribute('aria-hidden', 'true');
  }
};

export const DotOfBakeryTakesTheColourOfFood: Story = {
  args: { search: of(MIXED) },
  play: () => {
    expect(getComputedStyle(dotOf(BAKERY_BUTTON)).backgroundColor).toBe('rgb(232, 116, 47)');
  }
};

export const DotOfPharmacyTakesTheColourOfHealth: Story = {
  args: { search: of(MIXED) },
  play: () => {
    expect(getComputedStyle(dotOf(PHARMACY_BUTTON)).backgroundColor).toBe('rgb(216, 74, 69)');
  }
};

export const DotOfKindOfNoFamilyIsGrey: Story = {
  args: { search: of(MIXED) },
  play: () => {
    expect(getComputedStyle(dotOf(SCHOOL_BUTTON)).backgroundColor).toBe('rgb(107, 113, 120)');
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

const meta: Meta<typeof KindSearchPanel> = {
  component: KindSearchPanel,
  parameters: {
    viewport: {
      options: {
        desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' } },
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } }
      }
    }
  },
  args: { search: of(CLOSED), onChoose: (): void => undefined, onChoosePlace: (): void => undefined }
};

export default meta;
