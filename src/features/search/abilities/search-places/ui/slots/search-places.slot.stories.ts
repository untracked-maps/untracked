import type { Meta, StoryObj } from '@storybook/sveltekit';
import { firstValueFrom, of, ReplaySubject, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { type ComponentProps, createRawSnippet, mount, type Snippet, unmount } from 'svelte';
import { on } from 'svelte/events';
import type { ComboboxPanel as SearchPanel } from '#libraries/design/combobox.presenter';
import type { Found } from '../../../../domain/found';
import type { Place } from '../../../../domain/place';
import type { SearchState } from '../../domain/search-places';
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

const FOUND: SearchState = { kind: 'found', query: 'louvre', places: [LOUVRE, HOTEL] };

const IDLE: SearchState = { kind: 'idle' };

const field = (): HTMLElement => screen.getByRole('combobox', { name: 'Search a place or an address' });

const typed = async (text = 'louvre'): Promise<void> => {
  await userEvent.type(field(), text);
};

export const TheFieldOffersToSearchPlace: Story = {
  play: async () => {
    await expect(field()).toBeVisible();
  }
};

export const TheFieldCannotBeTypedInBeforeThePageIsReady: Story = {
  args: { ready: false },
  play: async () => {
    await expect(field()).toBeDisabled();
  }
};

export const TheFieldCanBeTypedInOnceThePageIsReady: Story = {
  play: async () => {
    await expect(field()).toBeEnabled();
  }
};

export const TheFieldHintsAtWhatToType: Story = {
  play: async () => {
    await expect(field()).toHaveAttribute('placeholder', 'Search a place or an address');
  }
};

export const TheFieldIsCollapsedBeforeTheVisitorTypes: Story = {
  args: { state: of(FOUND) },
  play: async () => {
    await expect(field()).toHaveAttribute('aria-expanded', 'false');
  }
};

const woken = new ReplaySubject<true>(1);

export const TheFieldWakesTheSearchWhenItGetsTheFocus: Story = {
  args: { onWake: (): void => woken.next(true) },
  play: async () => {
    await userEvent.click(field());
    expect(await firstValueFrom(woken)).toBe(true);
  }
};

const queries = new ReplaySubject<string>(1);

export const TheFieldPassesOnWhatTheVisitorTypes: Story = {
  args: { onQuery: (query: string): void => queries.next(query) },
  play: async () => {
    await typed('tour eif');
    expect(await firstValueFrom(queries)).toBe('tour eif');
  }
};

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
  args: { state: of<SearchState>({ kind: 'found', query: 'louvre', places: [LOUVRE] }) },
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

export const TheStatusTellsTheVisitorNoPlaceHasTheName: Story = {
  args: { state: of<SearchState>({ kind: 'not-found', query: 'zzz' }) },
  play: async () => {
    await typed('zzz');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No result for “zzz”.'));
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

export const TheStatusShowsWhatItTellsUnderTheField: Story = {
  args: { state: of<SearchState>({ kind: 'not-found', query: 'zzz' }) },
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

const clearField = (): HTMLElement => screen.getByRole('combobox');

const clearButton = (): HTMLElement | null => screen.queryByRole('button', { name: 'Clear the search' });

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

export const IsAbsentWhileNothingIsTyped: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await expect(clearButton()).not.toBeInTheDocument();
  }
};

export const AppearsOnceSomethingIsTyped: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedIn();
    await waitFor(() => expect(clearButton()).toBeVisible());
  }
};

export const Is46PxWideAsInThePreviousApp: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedIn();
    await waitFor(() => expect(clearButton()).toHaveStyle({ inlineSize: '46px' }));
  }
};

export const EmptiesTheField: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedThenCleared();
    await waitFor(() => expect(clearField()).toHaveValue(''));
  }
};

export const SearchesNothingAnyMore: Story = {
  args: { ...CLEAR_ARGS, onQuery: (query: string): void => queries.next(query) },
  play: async () => {
    await typedThenCleared();
    expect(await firstValueFrom(queries)).toBe('');
  }
};

export const GivesTheFocusBackToTheField: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedThenCleared();
    await expect(clearField()).toHaveFocus();
  }
};

export const OffersTheSuggestionsOfAnEmptyFieldAgain: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedThenCleared();
    await expect(await screen.findByText('Recent places')).toBeVisible();
  }
};

export const GoesAwayWithTheText: Story = {
  args: { ...CLEAR_ARGS },
  play: async () => {
    await typedThenCleared();
    await waitFor(() => expect(clearButton()).not.toBeInTheDocument());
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
  state: of<SearchState>({ kind: 'found', query: 'rue de rivoli', places: [RIVOLI, SQUARE] })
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

const KEYS_MUSEUM = /Musée d'Orsay/u;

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
  state: of<SearchState>({ kind: 'found', query: 'orsay', places: [ORSAY, FLEURS] })
};

export const MakeAnOptionActiveWithTheDownArrow: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowDown']);
    await waitFor(() => expect(screen.getByRole('option', { name: KEYS_MUSEUM })).toHaveAttribute('aria-selected', 'true'));
  }
};

export const TellAssistiveTechnologiesWhichOptionIsActive: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowDown', 'ArrowDown']);
    await waitFor(() =>
      expect(keysField()).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: FLORIST }).id)
    );
  }
};

export const LeaveTheOtherOptionsUnselected: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowUp']);
    await waitFor(() => expect(screen.getByRole('option', { name: KEYS_MUSEUM })).toHaveAttribute('aria-selected', 'false'));
  }
};

export const PointToNoOptionBeforeAnArrowIsPressed: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysListed();
    await expect(keysField()).not.toHaveAttribute('aria-activedescendant');
  }
};

const chosenWithEnter = new ReplaySubject<Found>(1);

export const ChooseTheActiveOptionWithEnter: Story = {
  args: { ...KEYS_ARGS, onChoose: (place: Found): void => chosenWithEnter.next(place) },
  play: async () => {
    await keysTyped(['ArrowDown', 'Enter']);
    expect(await firstValueFrom(chosenWithEnter)).toBe(ORSAY);
  }
};

export const LeaveEnterAloneWhileNoOptionIsActive: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['Enter']);
    await expect(keysField()).toHaveAttribute('aria-expanded', 'true');
  }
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

export const CollapseTheListOncePlaceIsChosen: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowDown', 'Enter']);
    await waitFor(() => expect(keysField()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const KeepTheCaretAtTheEndOfTheTextWhenMovingThroughTheOptions: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['ArrowUp', 'x']);
    await waitFor(() => expect(keysField()).toHaveValue('orsayx'));
  }
};

export const LeaveOtherKeysToTheField: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysTyped(['s']);
    await waitFor(() => expect(keysField()).toHaveValue('orsays'));
  }
};

const chosenWithThePointer = new ReplaySubject<Found>(1);

export const ThePointerChoosesThePlacePressed: Story = {
  args: { ...KEYS_ARGS, onChoose: (place: Found): void => chosenWithThePointer.next(place) },
  play: async () => {
    await keysListed();
    await userEvent.click(screen.getByRole('option', { name: FLORIST }));
    expect(await firstValueFrom(chosenWithThePointer)).toBe(FLEURS);
  }
};

export const ThePointerKeepsTheFocusInTheFieldWhilePlaceIsPressed: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysListed();
    await userEvent.click(screen.getByRole('option', { name: FLORIST }));
    await expect(keysField()).toHaveFocus();
  }
};

export const TheListCollapsesWhenTheFieldLosesTheFocus: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysListed();
    await userEvent.tab();
    await waitFor(() => expect(keysField()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const EachPlaceOfferedHasItsOwnId: Story = {
  args: { ...KEYS_ARGS },
  play: async () => {
    await keysListed();
    expect(new Set(screen.getAllByRole('option').map((option) => option.id)).size).toBe(2);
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

const collapsing = seen();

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
    ]
  })
};

export const WhenAskedToCloseItCollapsesTheList: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(collapsing) },
  play: async () => {
    await closingAskedToClose(collapsing, ['once']);
    await waitFor(() => expect(closingField()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const keeping = seen();

export const WhenAskedToCloseItKeepsTheTextTheFirstTime: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(keeping) },
  play: async () => {
    await closingAskedToClose(keeping, ['once']);
    await expect(closingField()).toHaveValue('orsay');
  }
};

const clearing = seen();

export const WhenAskedToCloseItClearsTheFieldTheSecondTime: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(clearing) },
  play: async () => {
    await closingAskedToClose(clearing, ['once', 'twice']);
    await waitFor(() => expect(closingField()).toHaveValue(''));
  }
};

const searchingNothing = seen();

export const WhenAskedToCloseItSearchesNothingAnyMoreOnceCleared: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(searchingNothing) },
  play: async () => {
    await closingAskedToClose(searchingNothing, ['once', 'twice']);
    expect(await firstValueFrom(searchingNothing.queries)).toBe('');
  }
};

const closedAtFirst = seen();

export const ItIsClosedAtFirst: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(closedAtFirst) },
  play: () => {
    expect(closedAtFirst.opens).toEqual([false]);
  }
};

const openOnceTyped = seen();

export const ItIsOpenOnceTheVisitorTypes: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(openOnceTyped) },
  play: async () => {
    await closingAskedToClose(openOnceTyped, []);
    await waitFor(() => expect(openOnceTyped.opens).toEqual([false, true]));
  }
};

const openOncePressed = seen();

export const ItIsOpenOnceItsFieldIsPressed: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(openOncePressed) },
  play: async () => {
    await userEvent.click(closingField());
    await waitFor(() => expect(openOncePressed.opens).toEqual([false, true]));
  }
};

const openAgain = seen();

export const ItTellsAgainItIsOpenWhenAskedToCloseWithTextLeftInTheField: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(openAgain) },
  play: async () => {
    await closingAskedToClose(openAgain, ['once']);
    await waitFor(() => expect(openAgain.opens).toEqual([false, true, true]));
  }
};

const closedOnce = seen();

export const ItTellsOnceItIsClosedWhenAskedToCloseWithAnEmptyField: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(closedOnce) },
  play: async () => {
    await userEvent.click(closingField());
    closedOnce.closings.next();
    await waitFor(() => expect(closedOnce.opens).toEqual([false, true, false]));
  }
};

const closedOnceCleared = seen();

export const ItIsClosedOnceTheFieldIsCleared: Story = {
  args: { ...CLOSING_ARGS, ...argsOf(closedOnceCleared) },
  play: async () => {
    await closingAskedToClose(closedOnceCleared, ['once', 'twice']);
    await waitFor(() => expect(closedOnceCleared.opens).toEqual([false, true, true, false]));
  }
};

const untold = new Subject<void>();

export const AskedToCloseWithNoOneToldWhenItOpensItKeepsTheTextLeftInItsField: Story = {
  args: { ...CLOSING_ARGS, closings: untold },
  play: async () => {
    await userEvent.type(closingField(), 'orsay');
    untold.next();
    await expect(closingField()).toHaveValue('orsay');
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

export const ThePanelClosesOnceTheFocusLeavesForTheRestOfThePage: Story = {
  args: { suggestions: lifecycleSuggestions },
  play: async ({ canvasElement }) => {
    const elsewhere = canvasElement.appendChild(document.createElement('button'));
    elsewhere.textContent = 'Elsewhere';
    field().focus();
    await screen.findByRole('region', { name: 'Suggestions' });
    elsewhere.focus();
    await waitFor(() => expect(shownSuggestions()).not.toBeInTheDocument());
  }
};

export const RequestToFocusTheFieldIsIgnoredOnceThePanelIsGone: Story = {
  play: async ({ canvasElement }) => {
    const panels = new ReplaySubject<SearchPanel>(1);
    const target = canvasElement.appendChild(document.createElement('div'));
    const removed = mount(SearchPlaces, {
      target,
      props: {
        state: of(IDLE),
        onWake: (): void => undefined,
        onQuery: (): void => undefined,
        onChoose: (): void => undefined,
        suggestions: suggestionsTelling(panels)
      }
    });
    target.querySelector<HTMLElement>('[role=combobox]')?.focus();
    const gone = await firstValueFrom(panels);
    await unmount(removed);
    expect(() => gone.focusField()).not.toThrow();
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
