import type { Meta, StoryObj } from '@storybook/sveltekit';
import { firstValueFrom, NEVER, of, ReplaySubject, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { type ComponentProps, createRawSnippet, type Snippet } from 'svelte';
import { on } from 'svelte/events';
import type { ComboboxPanel as SearchPanel } from '#libraries/design/combobox.presenter';
import type { Found } from '../../../../domain/found';
import type { Place } from '../../../../domain/place';
import type { SearchState } from '../../domain/search-state';
import SearchPlaces from './search-places.slot.svelte';

type Story = StoryObj<typeof SearchPlaces>;

const LOUVRE: Place = {
  id: 'musee-du-louvre',
  name: 'Musée du Louvre',
  kind: 'museum',
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.337_64, latitude: 48.860_61 },
  fame: 98
};

const HOTEL: Place = { ...LOUVRE, id: 'hotel-du-louvre', name: 'Hôtel du Louvre', kind: 'hotel', fame: 12 };

const MUSEUM = /^Musée du Louvre/u;

const HOTEL_OPTION = /^Hôtel du Louvre/u;

const PARIS = { longitude: 2.3522, latitude: 48.8566 };

const FOUND: SearchState = { kind: 'found', query: 'louvre', places: [LOUVRE, HOTEL], from: PARIS };

const IDLE: SearchState = { kind: 'idle' };

const field = (): HTMLElement => screen.getByRole('combobox', { name: 'Search a place, an address' });

const typed = async (text = 'louvre'): Promise<void> => {
  await userEvent.type(field(), text);
};

export const TheFieldOffersToSearchPlace: Story = {
  play: async () => {
    await expect(field()).toBeVisible();
  }
};

export const TheFieldHintsAtWhatToType: Story = {
  play: async () => {
    await expect(field()).toHaveAttribute('placeholder', 'Search a place, an address');
  }
};

export const TheFieldTakesTextBeforeAnySearchState: Story = {
  args: { state: NEVER },
  play: async () => {
    await typed();
    await expect(field()).toHaveValue('louvre');
  }
};

const entered: string[] = [];

export const EnterWithNoLineChosenTellsTheTextTyped: Story = {
  args: {
    onEnter: (text: string): void => {
      entered.push(text);
    }
  },
  play: async () => {
    await typed();
    await userEvent.keyboard('{Enter}');
    expect(entered).toEqual(['louvre']);
  }
};

export const EnterWithNoLineChosenAndNobodyToTellLeavesTheTextTyped: Story = {
  play: async () => {
    await typed();
    await userEvent.keyboard('{Enter}');
    await expect(field()).toHaveValue('louvre');
  }
};

const queries = new ReplaySubject<string>(1);

export const TheFieldSaysNothingBeforeTheVisitorTypes: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await expect(screen.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const ResultsExpandOncePlacesAreFound: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'true'));
  }
};

export const ResultsListTheNamesOfThePlacesFound: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await expect(await screen.findByRole('option', { name: MUSEUM })).toBeVisible();
  }
};

export const ResultsTellTheKindAndTheAddressOfEachPlace: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await waitFor(() =>
      expect(screen.getByRole('option', { name: HOTEL_OPTION })).toHaveTextContent(
        'Hôtel du Louvre Hotel · Rue de Rivoli, 75001 Paris'
      )
    );
  }
};

const sheetOverThePage = (): (() => void) => {
  const sheet = document.createElement('div');
  sheet.setAttribute('style', 'position: fixed; inset: 0; z-index: 3');
  document.body.append(sheet);
  return (): void => sheet.remove();
};

const touchedAt = (target: Element): Element | null => {
  const { x, y, width, height } = target.getBoundingClientRect();
  return document.elementFromPoint(x + width / 2, y + height / 2);
};

export const ResultsStayInReachOverOpenSheet: Story = {
  args: { state: of(FOUND) },
  beforeEach: sheetOverThePage,
  play: async () => {
    await typed();
    const museum = await screen.findByRole('option', { name: MUSEUM });
    expect(museum.contains(touchedAt(museum))).toBe(true);
  }
};

export const ResultsAreListedUnderName: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await expect(await screen.findByRole('listbox', { name: 'Places and addresses found' })).toBeVisible();
  }
};

export const ResultsAnnounceHowManyPlacesAreFound: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 results found.'));
  }
};

export const ResultsAnnounceHowManyPlacesAreFoundWithoutShowingItOverTheList: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByRole('status')).toHaveStyle({ clipPath: 'inset(50%)' }));
  }
};

export const ResultsAnnounceSinglePlaceFound: Story = {
  args: { state: of<SearchState>({ kind: 'found', query: 'louvre', places: [LOUVRE], from: PARIS }) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 result found.'));
  }
};

export const TheStatusTellsTheVisitorTheSearchIsOnItsWay: Story = {
  args: { state: of<SearchState>({ kind: 'searching', query: 'louvre' }) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Searching…'));
  }
};

const NOT_FOUND = { state: of<SearchState>({ kind: 'not-found', query: 'zzz' }) };

const NOTHING_FOUND = 'No result for “zzz”. Try a place name or an address.';

export const TheStatusTellsTheVisitorNoPlaceHasTheName: Story = {
  args: NOT_FOUND,
  play: async () => {
    await typed('zzz');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(NOTHING_FOUND));
  }
};

export const TheStatusSaysNothingFoundNoMoreWhenSomethingElseAnswers: Story = {
  args: { ...NOT_FOUND, answered: of(true) },
  play: async () => {
    await typed('zzz');
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement());
  }
};

export const TheStatusTellsTheVisitorTheSearchIsUnavailable: Story = {
  args: { state: of<SearchState>({ kind: 'unavailable' }) },
  play: async () => {
    await typed();
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Search is not available right now. Try again later.')
    );
  }
};

const ONLINE_UNAVAILABLE = 'Online search unavailable: results limited to the places the app knows.';

export const TheNoteTellsUnderThePlacesFoundThatTheOnlineSearchIsUnavailable: Story = {
  args: { state: of<SearchState>({ ...FOUND, online: 'failed' }) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByText(ONLINE_UNAVAILABLE)).toBeVisible());
  }
};

export const TheNoteTellsAfterNothingFoundThatTheOnlineSearchIsUnavailable: Story = {
  args: { state: of<SearchState>({ kind: 'not-found', query: 'zzz', online: 'failed' }) },
  play: async () => {
    await typed('zzz');
    await waitFor(() =>
      expect(screen.getAllByRole('status').map(({ textContent }) => textContent?.trim())).toEqual([
        NOTHING_FOUND,
        ONLINE_UNAVAILABLE
      ])
    );
  }
};

export const TheNoteIsAbsentWhileTheOnlineSearchAnswers: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await typed();
    await expect(screen.queryByText(ONLINE_UNAVAILABLE)).not.toBeInTheDocument();
  }
};

export const TheStatusShowsWhatItTellsUnderTheField: Story = {
  args: NOT_FOUND,
  play: async () => {
    await typed('zzz');
    await waitFor(() => expect(screen.getByRole('status')).toBeVisible());
  }
};

export const TheStatusSaysNothingWhileTheQueryIsTooShort: Story = {
  play: async () => {
    await typed('l');
    await expect(screen.getByRole('status')).toBeEmptyDOMElement();
  }
};

const SUGGESTIONS = [
  '<section aria-label=Suggestions>',
  '<p>Try these</p>',
  '<button>Louvre</button>',
  '<button>Back</button>',
  '</section>'
].join('');

const suggestions = createRawSnippet((searchPanel: () => SearchPanel) => ({
  render: (): string => SUGGESTIONS,
  setup: (element: Element): void => {
    const [louvre, back] = element.querySelectorAll('button');
    on(louvre ?? element, 'click', () => searchPanel().settle('Musée du Louvre'));
    on(back ?? element, 'click', () => searchPanel().focusField());
  }
}));

const panel = (): HTMLElement | null => screen.queryByRole('region', { name: 'Suggestions' });

const focused = async (): Promise<void> => {
  await userEvent.click(field());
};

const louvreChosen = async (): Promise<void> => {
  await focused();
  await userEvent.click(await screen.findByRole('button', { name: 'Louvre' }));
};

const tabbedIn = async (): Promise<void> => {
  await focused();
  await userEvent.tab();
};

const PANEL_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({ kind: 'idle' }),
  suggestions
};

export const ThePanelStaysClosedBeforeTheFieldGetsTheFocus: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await expect(panel()).not.toBeInTheDocument();
  }
};

export const ThePanelOpensAtOnceWhenTheFieldGetsTheFocus: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await focused();
    await waitFor(() => expect(panel()).toBeVisible());
  }
};

export const ThePanelKeepsTheFieldCollapsedItsSuggestionsNotBeingOptions: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await focused();
    await expect(field()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const ThePanelGivesWayToTheSearchOnceTheVisitorTypes: Story = {
  args: { ...PANEL_ARGS, state: of<SearchState>({ kind: 'searching', query: 'louvre' }) },
  play: async () => {
    await focused();
    await userEvent.type(field(), 'louvre');
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  }
};

const askedToClose = new Subject<void>();

export const ThePanelClosesWhenAskedTo: Story = {
  args: { ...PANEL_ARGS, closings: askedToClose },
  play: async () => {
    await focused();
    askedToClose.next();
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  }
};

const closedThenPressed = new Subject<void>();

export const ThePanelOpensAgainWhenTheFieldIsPressedOnceClosed: Story = {
  args: { ...PANEL_ARGS, closings: closedThenPressed },
  play: async () => {
    await focused();
    closedThenPressed.next();
    await userEvent.click(field());
    await waitFor(() => expect(panel()).toBeVisible());
  }
};

export const ThePanelClosesWhenTheFocusLeavesTheSearch: Story = {
  play: async () => {
    await focused();
    await userEvent.tab();
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const SuggestionsStayOpenWhileTheFocusMovesThroughThem: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await tabbedIn();
    await expect(panel()).toBeVisible();
  }
};

const closedFromSuggestion = new Subject<void>();

export const SuggestionsGiveTheFocusBackToTheFieldWhenAskedToClose: Story = {
  args: { ...PANEL_ARGS, closings: closedFromSuggestion },
  play: async () => {
    await tabbedIn();
    closedFromSuggestion.next();
    await waitFor(() => expect(field()).toHaveFocus());
  }
};

export const SuggestionsLeaveOtherKeysToTheSuggestionFocused: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await tabbedIn();
    await userEvent.keyboard('{Shift>}{/Shift}');
    await expect(panel()).toBeVisible();
  }
};

export const SuggestionsKeepTheFocusInTheFieldWhenPressed: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await focused();
    await userEvent.click(await screen.findByText('Try these'));
    await expect(field()).toHaveFocus();
  }
};

export const TheSuggestionChosenShowsItsNameInTheField: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await louvreChosen();
    await waitFor(() => expect(field()).toHaveValue('Musée du Louvre'));
  }
};

export const TheSuggestionChosenSearchesItsName: Story = {
  args: { ...PANEL_ARGS, onQuery: (query: string): void => queries.next(query) },
  play: async () => {
    await louvreChosen();
    expect(await firstValueFrom(queries)).toBe('Musée du Louvre');
  }
};

export const TheSuggestionChosenClosesThePanel: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await louvreChosen();
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  }
};

export const TheSuggestionChosenWithTheKeyboardGivesTheFocusBackToTheField: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await tabbedIn();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field()).toHaveFocus());
  }
};

export const SuggestionCanGiveTheFocusBackToTheField: Story = {
  args: { ...PANEL_ARGS },
  play: async () => {
    await tabbedIn();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field()).toHaveFocus());
  }
};

const lead = createRawSnippet((searchPanel: () => SearchPanel) => ({
  render: (): string => ['<button>', 'Bakeries near you', '</button>'].join(''),
  setup: (element: Element): void => {
    on(element, 'click', () => searchPanel().settle(''));
  }
}));

const leadButton = (): HTMLElement | null => screen.queryByRole('button', { name: 'Bakeries near you' });

const typedThenPressed = async (): Promise<void> => {
  await userEvent.type(field(), 'boulangerie');
  await userEvent.click(await screen.findByRole('button', { name: 'Bakeries near you' }));
};

const LEAD_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({ kind: 'idle' }),
  lead
};

export const TheLeadIsHiddenBeforeTheFieldGetsTheFocus: Story = {
  args: { ...LEAD_ARGS },
  play: async () => {
    await expect(leadButton()).not.toBeInTheDocument();
  }
};

export const TheLeadShowsAboveThePlacesFoundWhileThePanelIsOpen: Story = {
  args: { ...LEAD_ARGS, state: of<SearchState>({ kind: 'searching', query: 'boulangerie' }) },
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(leadButton()).toBeVisible());
  }
};

const closings = new Subject<void>();

export const TheLeadClosesWithThePanel: Story = {
  args: { ...LEAD_ARGS, closings },
  play: async () => {
    await userEvent.click(field());
    closings.next();
    await waitFor(() => expect(leadButton()).not.toBeInTheDocument());
  }
};

export const TheLeadKeepsTheFocusInTheFieldWhenPressed: Story = {
  args: { ...LEAD_ARGS },
  play: async () => {
    await typedThenPressed();
    await expect(field()).toHaveFocus();
  }
};

export const TheLeadSettlesTheFieldThroughThePanel: Story = {
  args: { ...LEAD_ARGS },
  play: async () => {
    await typedThenPressed();
    await waitFor(() => expect(field()).toHaveValue(''));
  }
};

const BRANDED: SearchState = { ...FOUND, places: [HOTEL, { ...HOTEL, id: 'hotel-du-louvre-2' }], brand: 'Hôtel du Louvre' };

const brandButton = (): Promise<HTMLElement> => screen.findByRole('button', { name: 'Hôtel du Louvre Show the places' });

const brandEntered: string[] = [];

export const BrandOffersToShowItsPlaces: Story = {
  args: { state: of(BRANDED), onShowPlaces: (): void => undefined },
  play: async () => {
    await typed();
    await expect(await brandButton()).toBeVisible();
  }
};

export const BrandIsNotOfferedWhereItsPlacesCannotBeShown: Story = {
  args: { state: of(BRANDED) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
    expect(screen.queryByRole('button', { name: 'Hôtel du Louvre Show the places' })).toBeNull();
  }
};

export const BrandChosenEntersItsName: Story = {
  args: {
    state: of(BRANDED),
    onShowPlaces: (text: string): void => {
      brandEntered.push(text);
    }
  },
  play: async () => {
    await typed();
    await userEvent.click(await brandButton());
    expect(brandEntered).toEqual(['Hôtel du Louvre']);
  }
};

export const BrandChosenShowsItsNameInTheField: Story = {
  args: { state: of(BRANDED), onShowPlaces: (): void => undefined },
  play: async () => {
    await typed();
    await userEvent.click(await brandButton());
    await waitFor(() => expect(field()).toHaveValue('Hôtel du Louvre'));
  }
};

export const FarPlaceTellsItsDistanceFromTheCentreOfTheMap: Story = {
  args: { state: of<SearchState>({ ...FOUND, from: { longitude: 2, latitude: 48.860_61 } }) },
  play: async () => {
    await typed();
    await waitFor(() =>
      expect(screen.getByRole('option', { name: HOTEL_OPTION })).toHaveTextContent(
        'Hôtel du Louvre Hotel · Rue de Rivoli, 75001 Paris · 25 km away'
      )
    );
  }
};

const clearField = (): HTMLElement => screen.getByRole('combobox');

const typedIn = async (): Promise<void> => {
  await userEvent.type(clearField(), 'orsay');
};

const typedThenCleared = async (): Promise<void> => {
  await typedIn();
  await userEvent.click(await screen.findByRole('button', { name: 'Clear the search' }));
};

const CLEAR_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({ kind: 'idle' }),
  suggestions: createRawSnippet(() => ({ render: (): string => '<p>Recent places</p>' }))
};

export const SearchesNothingAnyMore: Story = {
  args: { ...CLEAR_ARGS, onQuery: (query: string): void => queries.next(query) },
  play: async () => {
    await typedThenCleared();
    expect(await firstValueFrom(queries)).toBe('');
  }
};

export const OffersTheSuggestionsOfAnEmptyFieldAgain: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedThenCleared();
    await expect(await screen.findByText('Recent places')).toBeVisible();
  }
};

const HERE = { longitude: 2.337_64, latitude: 48.860_61 };

const RIVOLI: Found = {
  id: 'street-75001-rue-de-rivoli',
  name: 'Rue de Rivoli',
  kind: 'street',
  address: { postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: HERE
};

const SQUARE: Found = {
  id: 'square',
  name: 'Square Rivoli',
  kind: 'park',
  address: { houseNumber: '1', street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: HERE,
  fame: 0
};

const STREET_OPTION = /^Rue de Rivoli/u;

const SQUARE_OPTION = /^Square Rivoli/u;

const listed = async (): Promise<void> => {
  await userEvent.type(screen.getByRole('combobox'), 'rue de rivoli');
};

const ADDRESSES_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({ kind: 'found', query: 'rue de rivoli', places: [RIVOLI, SQUARE], from: PARIS })
};

export const TellTheirKindPostcodeAndCity: Story = {
  args: { ...ADDRESSES_ARGS },
  play: async () => {
    await listed();
    await waitFor(() =>
      expect(screen.getByRole('option', { name: STREET_OPTION })).toHaveTextContent('Rue de Rivoli Street · 75001 Paris')
    );
  }
};

export const AreMarkedWithSignpost: Story = {
  args: { ...ADDRESSES_ARGS },
  play: async () => {
    await listed();
    expect((await screen.findByRole('option', { name: STREET_OPTION })).querySelector('path')?.getAttribute('d')).toBe(
      'M12 21V3'
    );
  }
};

export const LeaveThePinToThePlaces: Story = {
  args: { ...ADDRESSES_ARGS },
  play: async () => {
    await listed();
    expect((await screen.findByRole('option', { name: SQUARE_OPTION })).querySelector('circle')).not.toBeNull();
  }
};

const ORSAY: Place = {
  id: 'musee-d-orsay',
  name: "Musée d'Orsay",
  kind: 'museum',
  address: {
    houseNumber: '1',
    street: "rue de la Légion d'Honneur",
    postalCode: '75007',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: { longitude: 2.326_56, latitude: 48.86 },
  fame: 90
};

const FLEURS: Place = { ...ORSAY, id: 'orsay-fleurs', name: 'Orsay Fleurs', kind: 'florist', fame: 0 };

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const FLORIST = /Orsay Fleurs/u;

const keysField = (): HTMLElement => screen.getByRole('combobox');

const keysListed = async (): Promise<void> => {
  await userEvent.type(keysField(), 'orsay');
  await screen.findByRole('option', { name: FLORIST });
};

const keysTyped = async (keys: readonly string[]): Promise<void> => {
  await keysListed();
  await userEvent.keyboard(keys.map((key) => `{${key}}`).join(''));
};

const KEYS_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({ kind: 'found', query: 'orsay', places: [ORSAY, FLEURS], from: PARIS })
};

export const WriteTheNameOfTheChosenPlaceInTheField: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowUp', 'Enter']);
    await waitFor(() => expect(keysField()).toHaveValue('Orsay Fleurs'));
  }
};

export const SearchTheNameOfTheChosenPlace: Story = {
  args: { ...KEYS_ARGS, onQuery: (query: string): void => queries.next(query) },
  play: async () => {
    await keysTyped(['ArrowUp', 'Enter']);
    expect(await firstValueFrom(queries)).toBe('Orsay Fleurs');
  }
};

const rowOf = (selected: boolean): Element => screen.getByRole('option', { selected }).firstElementChild ?? document.body;

export const TheKeysHighlightThePlaceTheyPointAt: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowDown']);
    await waitFor(() => expect(getComputedStyle(rowOf(true)).backgroundColor).not.toBe(TRANSPARENT));
  }
};

export const TheOtherPlacesStayPlain: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowDown']);
    await waitFor(() => expect(getComputedStyle(rowOf(false)).backgroundColor).toBe(TRANSPARENT));
  }
};

type Seen = {
  readonly queries: ReplaySubject<string>;
  readonly opens: boolean[];
  readonly closings: Subject<void>;
};

const seen = (): Seen => ({ queries: new ReplaySubject(1), opens: [], closings: new Subject() });

const argsOf = (recorded: Seen): Partial<ComponentProps<typeof SearchPlaces>> => ({
  onQuery: (query: string): void => recorded.queries.next(query),
  onOpen: (open: boolean): void => {
    recorded.opens.push(open);
  },
  closings: recorded.closings
});

const closingField = (): HTMLElement => screen.getByRole('combobox');

const closingAskedToClose = async (recorded: Seen, times: readonly unknown[]): Promise<void> => {
  await userEvent.type(closingField(), 'orsay');
  times.map(() => recorded.closings.next());
};

const CLOSING_ARGS: Partial<ComponentProps<typeof SearchPlaces>> = {
  state: of<SearchState>({
    kind: 'found',
    query: 'orsay',
    places: [
      {
        id: 'orsay-fleurs',
        name: 'Orsay Fleurs',
        kind: 'florist',
        address: {
          houseNumber: '3',
          street: 'rue de Lille',
          postalCode: '75007',
          addressLocality: 'Paris',
          addressCountry: 'FR'
        },
        coordinates: { longitude: 2.33, latitude: 48.858 },
        fame: 0
      }
    ],
    from: PARIS
  })
};

const searchingNothing = seen();

export const WhenAskedToCloseItSearchesNothingAnyMoreOnceCleared: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(searchingNothing) },
  play: async () => {
    await closingAskedToClose(searchingNothing, ['once', 'twice']);
    expect(await firstValueFrom(searchingNothing.queries)).toBe('');
  }
};

const suggestionsTelling = (panels: ReplaySubject<SearchPanel>): Snippet<[SearchPanel]> =>
  createRawSnippet((searchPanel: () => SearchPanel) => ({
    render: (): string => ['<section aria-label=Suggestions>', '<p>Try these</p>', '</section>'].join(''),
    setup: (): void => panels.next(searchPanel())
  }));

const lifecycleSuggestions = suggestionsTelling(new ReplaySubject<SearchPanel>(1));

const shownSuggestions = (): HTMLElement | null => screen.queryByRole('region', { name: 'Suggestions' });

export const ThePanelOpensAsSoonAsTheFieldGetsTheFocusWithoutClick: Story = {
  args: { suggestions: lifecycleSuggestions },
  play: async () => {
    field().focus();
    await waitFor(() => expect(shownSuggestions()).toBeVisible());
  }
};

const meta: Meta<typeof SearchPlaces> = {
  component: SearchPlaces,
  args: {
    state: of(IDLE),
    onWake: (): void => undefined,
    onQuery: (): void => undefined,
    onChoose: (): void => undefined
  }
};

export default meta;

const searchFocusings = new Subject<void>();

export const TheFieldTakesTheFocusWhenAsked: Story = {
  args: { focusings: searchFocusings },
  play: async () => {
    const searchField = await screen.findByRole('combobox', { name: 'Search a place, an address' });
    searchFocusings.next();
    expect(document.activeElement).toBe(searchField);
  }
};

const searchTypings = new Subject<string>();

export const TheFieldTakesTheTextItIsGiven: Story = {
  args: { typings: searchTypings },
  play: async () => {
    const searchField = await screen.findByRole('combobox', { name: 'Search a place, an address' });
    searchTypings.next('louvre');
    await waitFor(() => expect(searchField).toHaveValue('louvre'));
  }
};

const RESTOS = { name: 'Restos', icon: 'utensils', colour: '#E0862F' };

const SAVED: SearchState = { ...FOUND, saved: new Map([[LOUVRE.id, RESTOS]]) };

const mark = createRawSnippet((list: () => { readonly name: string }) => ({
  render: (): string => `<i aria-hidden="true">${list().name}</i>`
}));

export const SavedPlaceTellsItsList: Story = {
  args: { state: of(SAVED) },
  play: async () => {
    await typed();
    await waitFor(() => expect(screen.getByRole('option', { name: MUSEUM })).toHaveTextContent('Musée du Louvre In Restos'));
  }
};

export const SavedPlaceShowsTheMarkOfItsList: Story = {
  args: { state: of(SAVED), mark },
  play: async () => {
    await typed();
    expect((await screen.findByRole('option', { name: MUSEUM })).querySelector('i')?.textContent).toBe('Restos');
  }
};

export const SavedPlaceKeepsThePinWithoutMark: Story = {
  args: { state: of(SAVED) },
  play: async () => {
    await typed();
    expect((await screen.findByRole('option', { name: MUSEUM })).querySelector('circle')).not.toBeNull();
  }
};
