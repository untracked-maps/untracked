import type { Meta, StoryObj } from '@storybook/sveltekit';
import { firstValueFrom, of, ReplaySubject, Subject } from 'rxjs';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { type Component, createRawSnippet, mount, type Snippet, unmount } from 'svelte';
import type { ComboboxPanel, ComboboxProps } from './combobox.presenter';
import Combobox from './combobox.svelte';

type FruitCombobox = Component<ComboboxProps<string>>;

type Story = StoryObj<FruitCombobox>;

const fruitCombobox: FruitCombobox = Combobox;

const FRUITS: readonly string[] = ['Apple', 'Apricot', 'Avocado'];

const LABELS = { field: 'Search a fruit', clear: 'Clear the fruit', options: 'Fruits' };

const option = createRawSnippet((fruit: () => string, active: () => boolean) => ({
  render: (): string => `<span data-active="${active()}">${fruit()}</span>`
}));

const elsewhereIn = (canvasElement: HTMLElement): HTMLElement => {
  const button = canvasElement.appendChild(document.createElement('button'));
  button.textContent = 'Elsewhere';
  return button;
};

const panelSnippet = (name: string, panels?: ReplaySubject<ComboboxPanel>): Snippet<[ComboboxPanel]> =>
  createRawSnippet((panel: () => ComboboxPanel) => ({
    render: (): string => `<section aria-label="${name}"><p>${name}</p></section>`,
    setup: (): void => panels?.next(panel())
  }));

const toldWhileOpen =
  (text: string) =>
  (open: boolean): string =>
    open ? text : '';

const BASE_ARGS = {
  labels: LABELS,
  options: of(FRUITS),
  keyOf: (fruit: string): string => fruit,
  textOf: (fruit: string): string => fruit,
  option,
  statusOf: (): string => '',
  onWake: (): void => undefined,
  onQuery: (): void => undefined,
  onChoose: (): void => undefined
};

const field = (): HTMLElement => screen.getByRole('combobox', { name: 'Search a fruit' });

const listbox = (): HTMLElement => screen.getByRole('listbox', { hidden: true });

const typed = async (text = 'a'): Promise<void> => {
  await userEvent.type(field(), text);
};

const outlineOnceFocused = (canvasElement: HTMLElement, pointed: boolean): string => {
  document.documentElement.toggleAttribute('data-pointed', pointed);
  field().focus();
  return getComputedStyle(canvasElement.querySelector('.combobox') ?? canvasElement).outlineStyle;
};

export const TheFieldIsOutlinedForTheKeyboard: Story = {
  play: ({ canvasElement }) => {
    expect(outlineOnceFocused(canvasElement, false)).toBe('solid');
  }
};

export const TheFieldIsNotOutlinedForThePointer: Story = {
  play: ({ canvasElement }) => {
    expect(outlineOnceFocused(canvasElement, true)).toBe('none');
  }
};

export const TheFieldIs46PixelsHigh: Story = {
  play: () => {
    expect(field().getBoundingClientRect().height).toBe(46);
  }
};

export const TheFieldHintsAtWhatToType: Story = {
  play: async () => {
    await expect(field()).toHaveAttribute('placeholder', 'Search a fruit');
  }
};

export const TheFieldShowsTheHintTypedForIt: Story = {
  args: { typedHints: () => of('Apri') },
  play: async () => {
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Apri'));
  }
};

export const TheFieldHintsAgainOnceTheTypedHintIsErased: Story = {
  args: { typedHints: () => of('Apri', '') },
  play: async () => {
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Search a fruit'));
  }
};

const HINTS = { long: 'Search a fruit, a vegetable or a nut', short: 'Fruit' };

const narrowed = (canvasElement: HTMLElement, width: string): void => {
  canvasElement.style.setProperty('inline-size', width);
};

export const TheFieldHintsAtLengthWhenThereIsRoom: Story = {
  args: { hints: HINTS },
  play: async ({ canvasElement }) => {
    narrowed(canvasElement, '40rem');
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Search a fruit, a vegetable or a nut'));
  }
};

export const TheFieldHintsShortlyWhenTheLongHintDoesNotFit: Story = {
  args: { hints: HINTS },
  play: async ({ canvasElement }) => {
    narrowed(canvasElement, '12rem');
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Fruit'));
  }
};

export const TheHintIsMeasuredAsTheFieldDrawsIt: Story = {
  args: { hints: HINTS },
  play: async ({ canvasElement }) => {
    field().style.setProperty('letter-spacing', '1rem');
    narrowed(canvasElement, '30rem');
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Fruit'));
  }
};

export const TheHintIsMeasuredInTheFontOfTheField: Story = {
  args: { hints: HINTS },
  play: async ({ canvasElement }) => {
    field().style.setProperty('font-optical-sizing', 'none');
    field().style.setProperty('font-size', '2rem');
    narrowed(canvasElement, '30rem');
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Fruit'));
  }
};

export const TheFieldWritesIn16Pixels: Story = {
  play: async () => {
    await expect(field()).toHaveStyle({ fontSize: '16px' });
  }
};

export const TheHintIsMeasuredAgainWhenTheFieldWidens: Story = {
  args: { hints: HINTS },
  play: async ({ canvasElement }) => {
    narrowed(canvasElement, '12rem');
    await screen.findByPlaceholderText('Fruit');
    narrowed(canvasElement, '40rem');
    await waitFor(() => expect(field()).toHaveAttribute('placeholder', 'Search a fruit, a vegetable or a nut'));
  }
};

export const TheFieldIsMadeForSearching: Story = {
  play: async () => {
    await expect(field()).toHaveAttribute('type', 'search');
  }
};

export const TheFieldWaitsForThePageToBeReady: Story = {
  args: { ready: false },
  play: async () => {
    await expect(field()).toBeDisabled();
  }
};

export const TheFieldIsNamedByItsLabel: Story = {
  play: async () => {
    await expect(field()).toBeVisible();
  }
};

export const TheFieldIsCollapsedBeforeTheVisitorTypes: Story = {
  play: async () => {
    await expect(field()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const TheFieldExpandsOnTheOptionsOnceTheVisitorTypes: Story = {
  play: async () => {
    await typed();
    await expect(field()).toHaveAttribute('aria-expanded', 'true');
  }
};

export const TheOptionsAreDrawnByTheirSnippetInTheListNamedByItsLabel: Story = {
  play: async () => {
    await typed();
    await expect(screen.getByRole('listbox', { name: 'Fruits' })).toHaveTextContent('AppleApricotAvocado');
  }
};

export const TheListStaysHiddenWithoutOptions: Story = {
  args: { options: of([]) },
  play: async () => {
    await typed();
    await expect(listbox()).not.toBeVisible();
  }
};

const queries: string[] = [];

export const TheTextTypedIsSentAsQuery: Story = {
  args: {
    onQuery: (query: string): void => {
      queries.push(query);
    }
  },
  play: async () => {
    await typed('ap');
    expect(queries).toEqual(['a', 'ap']);
  }
};

const woken = new ReplaySubject<true>(1);

export const TheFieldWakesWhenItGetsTheFocus: Story = {
  args: { onWake: (): void => woken.next(true) },
  play: async () => {
    field().focus();
    expect(await firstValueFrom(woken)).toBe(true);
  }
};

export const ArrowDownMakesTheFirstOptionActive: Story = {
  play: async () => {
    await typed();
    await userEvent.keyboard('{ArrowDown}');
    await expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'true');
  }
};

export const ArrowUpMakesTheLastOptionActive: Story = {
  play: async () => {
    await typed();
    await userEvent.keyboard('{ArrowUp}');
    await expect(screen.getByRole('option', { name: 'Avocado' })).toHaveAttribute('aria-selected', 'true');
  }
};

export const TheFieldNamesTheActiveOption: Story = {
  play: async () => {
    await typed();
    await userEvent.keyboard('{ArrowDown}');
    await expect(field()).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Apple' }).id);
  }
};

export const TheFieldNamesNoOptionWhileNoneIsActive: Story = {
  play: async () => {
    await typed();
    await expect(field()).not.toHaveAttribute('aria-activedescendant');
  }
};

const enterChoices: string[] = [];

export const EnterChoosesTheActiveOption: Story = {
  args: {
    onChoose: (fruit: string): void => {
      enterChoices.push(fruit);
    }
  },
  play: async () => {
    await typed();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(enterChoices).toEqual(['Apricot']);
  }
};

const noChoices: string[] = [];

export const EnterChoosesNothingWhileNoOptionIsActive: Story = {
  args: {
    onChoose: (fruit: string): void => {
      noChoices.push(fruit);
    }
  },
  play: async () => {
    await typed();
    await userEvent.keyboard('{Enter}');
    expect(noChoices).toEqual([]);
  }
};

const entered: string[] = [];

export const EnterTellsTheTextWhileNoOptionIsActive: Story = {
  args: {
    onEnter: (text: string): void => {
      entered.push(text);
    }
  },
  play: async () => {
    await typed('apple');
    await userEvent.keyboard('{Enter}');
    expect(entered).toEqual(['apple']);
  }
};

const leavings = new Subject<void>();

export const AskedToLeaveTheFieldLosesTheFocus: Story = {
  args: { leavings },
  play: async () => {
    await typed();
    leavings.next();
    await waitFor(() => expect(field()).not.toHaveFocus());
  }
};

export const AnotherKeyIsLeftToTheField: Story = {
  play: async () => {
    await typed('av');
    await userEvent.keyboard('{ArrowLeft}o');
    await expect(field()).toHaveValue('aov');
  }
};

const pointerChoices: string[] = [];

export const PressingAnOptionChoosesIt: Story = {
  args: {
    onChoose: (fruit: string): void => {
      pointerChoices.push(fruit);
    }
  },
  play: async () => {
    await typed();
    await userEvent.click(screen.getByRole('option', { name: 'Avocado' }));
    expect(pointerChoices).toEqual(['Avocado']);
  }
};

const mouseAt = (type: 'mousedown' | 'click', clientX: number): MouseEvent =>
  new MouseEvent(type, { clientX, clientY: 10, bubbles: true, cancelable: true });

const heardElsewhere = async (canvasElement: HTMLElement, clientX: number): Promise<readonly string[]> => {
  const heard: string[] = [];
  const elsewhere = elsewhereIn(canvasElement);
  elsewhere.addEventListener('click', () => {
    heard.push('clicked');
  });
  await typed();
  screen.getByRole('option', { name: 'Apricot' }).dispatchEvent(mouseAt('mousedown', 10));
  elsewhere.dispatchEvent(mouseAt('click', clientX));
  return heard;
};

export const TheSecondTouchOnAnOptionTouchesNothingUnderTheListClosed: Story = {
  play: async ({ canvasElement }) => {
    expect(await heardElsewhere(canvasElement, 12)).toEqual([]);
  }
};

export const TouchFarFromTheOptionChosenIsHeard: Story = {
  play: async ({ canvasElement }) => {
    expect(await heardElsewhere(canvasElement, 60)).toEqual(['clicked']);
  }
};

export const TheChosenOptionFillsTheField: Story = {
  play: async () => {
    await typed();
    await userEvent.click(screen.getByRole('option', { name: 'Apricot' }));
    await expect(field()).toHaveValue('Apricot');
  }
};

export const TheListClosesOnceAnOptionIsChosen: Story = {
  play: async () => {
    await typed();
    await userEvent.click(screen.getByRole('option', { name: 'Apricot' }));
    await expect(field()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const NoClearButtonWhileTheFieldIsEmpty: Story = {
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Clear the fruit' })).not.toBeInTheDocument();
  }
};

export const TheClearButtonEmptiesTheField: Story = {
  play: async () => {
    await typed('apple');
    await userEvent.click(screen.getByRole('button', { name: 'Clear the fruit' }));
    await expect(field()).toHaveValue('');
  }
};

export const TheClearButtonGivesTheFocusBackToTheField: Story = {
  play: async () => {
    await typed('apple');
    await userEvent.click(screen.getByRole('button', { name: 'Clear the fruit' }));
    await expect(field()).toHaveFocus();
  }
};

export const NoLineIsDrawnUnderTheFieldWithNothingToShow: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.results')?.getBoundingClientRect().height).toBe(0);
  }
};

export const TheStatusAnnouncedStaysInsideThePanelThatScrolls: Story = {
  args: { statusOf: toldWhileOpen('3 fruits') },
  play: async ({ canvasElement }) => {
    await typed();
    expect(canvasElement.querySelector<HTMLElement>('.announced')?.offsetParent).toHaveClass('results');
  }
};

export const TheStatusTellsWhatItsParentSaysWhileOpen: Story = {
  args: { options: of([]), statusOf: toldWhileOpen('Nothing found') },
  play: async () => {
    await typed();
    await expect(screen.getByRole('status')).toHaveTextContent('Nothing found');
  }
};

export const TheStatusIsSilentWhileItsParentSaysNothing: Story = {
  play: async () => {
    await expect(screen.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const TheNoteShowsUnderTheOptionsWhatItsParentSays: Story = {
  args: { noteOf: toldWhileOpen('Some fruits are missing') },
  play: async () => {
    await typed();
    await expect(screen.getByText('Some fruits are missing')).toBeVisible();
  }
};

export const TheNoteIsAbsentWhileItsParentSaysNothing: Story = {
  args: { noteOf: toldWhileOpen('Some fruits are missing') },
  play: async () => {
    await expect(screen.queryByText('Some fruits are missing')).not.toBeInTheDocument();
  }
};

export const TheStatusIsOnlyAnnouncedWhileTheOptionsAreShown: Story = {
  args: { statusOf: toldWhileOpen('Three fruits') },
  play: async () => {
    await typed();
    await expect(screen.getByRole('status')).toHaveStyle({ position: 'absolute' });
  }
};

export const TheListIsMarkedOpenForThePageAroundIt: Story = {
  play: async ({ canvasElement }) => {
    field().focus();
    await waitFor(() => expect(canvasElement.querySelector('[data-list-open]')).toContainElement(field()));
  }
};

export const TheLeadShowsWhileTheFieldIsOpen: Story = {
  args: { lead: panelSnippet('Lead') },
  play: async () => {
    field().focus();
    await expect(await screen.findByRole('region', { name: 'Lead' })).toBeVisible();
  }
};

export const TheLeadIsHiddenWhileTheFieldIsClosed: Story = {
  args: { lead: panelSnippet('Lead') },
  play: async () => {
    await expect(screen.queryByRole('region', { name: 'Lead' })).not.toBeInTheDocument();
  }
};

export const TheSuggestionsShowWhileTheFieldIsOpen: Story = {
  args: { suggestions: panelSnippet('Suggestions') },
  play: async () => {
    field().focus();
    await expect(await screen.findByRole('region', { name: 'Suggestions' })).toBeVisible();
  }
};

export const TheSuggestionsWaitForTheirParentToOfferThem: Story = {
  args: { suggestions: panelSnippet('Suggestions'), offersSuggestions: (): boolean => false },
  play: async () => {
    field().focus();
    await expect(screen.queryByRole('region', { name: 'Suggestions' })).not.toBeInTheDocument();
  }
};

const settledByTouch = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelTouchedLeavesTheFieldOnceItSettles: Story = {
  args: { suggestions: panelSnippet('Suggestions', settledByTouch) },
  play: async () => {
    field().focus();
    await userEvent.pointer({ keys: '[TouchA]', target: await screen.findByRole('region', { name: 'Suggestions' }) });
    (await firstValueFrom(settledByTouch)).settle('Apricot');
    await expect(field()).not.toHaveFocus();
  }
};

const settled = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelSettlesTheFieldOnText: Story = {
  args: { suggestions: panelSnippet('Suggestions', settled) },
  play: async () => {
    field().focus();
    (await firstValueFrom(settled)).settle('Apricot');
    await waitFor(() => expect(field()).toHaveValue('Apricot'));
  }
};

const typedIn = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelTypesInTheField: Story = {
  args: { suggestions: panelSnippet('Suggestions', typedIn) },
  play: async () => {
    field().focus();
    (await firstValueFrom(typedIn)).type('Apricot');
    await waitFor(() => expect(field()).toHaveValue('Apricot'));
  }
};

const typedOpen = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelKeepsTheOptionsOpenWhenItTypes: Story = {
  args: { suggestions: panelSnippet('Suggestions', typedOpen) },
  play: async () => {
    field().focus();
    (await firstValueFrom(typedOpen)).type('Apricot');
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'true'));
  }
};

const typedQuery = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelSendsWhatItTypesAsQuery: Story = {
  args: { suggestions: panelSnippet('Suggestions', typedQuery), onQuery: fn() },
  play: async ({ args }) => {
    field().focus();
    (await firstValueFrom(typedQuery)).type('Apricot');
    await waitFor(() => expect(args.onQuery).toHaveBeenLastCalledWith('Apricot'));
  }
};

const focused = new ReplaySubject<ComboboxPanel>(1);

export const ThePanelGivesTheFocusBackToTheField: Story = {
  args: { lead: panelSnippet('Lead', focused) },
  play: async ({ canvasElement }) => {
    field().focus();
    const panel = await firstValueFrom(focused);
    elsewhereIn(canvasElement).focus();
    panel.focusField();
    await expect(field()).toHaveFocus();
  }
};

export const TheListClosesOnceTheFocusLeaves: Story = {
  play: async ({ canvasElement }) => {
    await typed();
    elsewhereIn(canvasElement).focus();
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const TheListStaysOpenWhenOnlyTheKeyboardCloses: Story = {
  play: async () => {
    await typed();
    field().blur();
    await expect(field()).toHaveAttribute('aria-expanded', 'true');
  }
};

export const TheListLeftOpenClosesOncePressedElsewhere: Story = {
  play: async ({ canvasElement }) => {
    await typed();
    field().blur();
    await userEvent.click(canvasElement.appendChild(document.createElement('p')));
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const keyboardClosed = new Subject<void>();

export const AskedToCloseOnceTheKeyboardIsClosedItLeavesTheFieldAlone: Story = {
  args: { closings: keyboardClosed },
  play: async () => {
    await typed();
    field().blur();
    keyboardClosed.next();
    await expect(field()).not.toHaveFocus();
  }
};

const listLeavings = new Subject<void>();

export const AskedToLeaveTheListCloses: Story = {
  args: { leavings: listLeavings },
  play: async () => {
    await typed();
    listLeavings.next();
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const uses: boolean[] = [];

export const ItsParentIsToldWhenItIsInUse: Story = {
  args: {
    onOpen: (open: boolean): void => {
      uses.push(open);
    }
  },
  play: async () => {
    field().focus();
    await waitFor(() => expect(uses).toEqual([false, true]));
  }
};

const openClosings = new Subject<void>();

export const AskedToCloseWhileOpenItClosesTheList: Story = {
  args: { closings: openClosings },
  play: async () => {
    await typed();
    openClosings.next();
    await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const closedClosings = new Subject<void>();

export const AskedToCloseWhileClosedItEmptiesTheField: Story = {
  args: { closings: closedClosings },
  play: async ({ canvasElement }) => {
    await typed();
    elsewhereIn(canvasElement).focus();
    closedClosings.next();
    await waitFor(() => expect(field()).toHaveValue(''));
  }
};

export const PressingThePanelKeepsTheFocusInTheField: Story = {
  args: { lead: panelSnippet('Lead') },
  play: async () => {
    field().focus();
    await userEvent.click(await screen.findByRole('region', { name: 'Lead' }));
    await expect(field()).toHaveFocus();
  }
};

export const TheFieldCanBeTypedInOnceThePageIsReady: Story = {
  play: async () => {
    await expect(field()).toBeEnabled();
  }
};

export const TheOtherOptionsStayUnselected: Story = {
  play: async () => {
    await typed();
    await userEvent.keyboard('{ArrowUp}');
    await expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'false');
  }
};

export const TheCaretStaysAtTheEndOfTheTextWhileMovingThroughTheOptions: Story = {
  play: async () => {
    await typed('ap');
    await userEvent.keyboard('{ArrowUp}x');
    await expect(field()).toHaveValue('apx');
  }
};

export const PressingAnOptionKeepsTheFocusInTheField: Story = {
  play: async () => {
    await typed();
    await userEvent.click(screen.getByRole('option', { name: 'Apricot' }));
    await expect(field()).toHaveFocus();
  }
};

const touchedOption = async (name: string): Promise<void> => {
  await userEvent.pointer({ keys: '[TouchA]', target: screen.getByRole('option', { name }) });
};

export const TouchingOneOptionLeavesTheField: Story = {
  play: async () => {
    await typed();
    await touchedOption('Apricot');
    await expect(field()).not.toHaveFocus();
  }
};

export const TouchingOneOptionChoosesIt: Story = {
  play: async () => {
    await typed();
    await touchedOption('Apricot');
    await expect(field()).toHaveValue('Apricot');
  }
};

export const EnterKeepsTheFocusInTheFieldOnceTouched: Story = {
  play: async () => {
    await userEvent.pointer({ keys: '[TouchA]', target: field() });
    await userEvent.keyboard('a{ArrowUp}');
    await userEvent.keyboard('{Enter}');
    await expect(field()).toHaveFocus();
  }
};

export const EachOptionHasItsOwnId: Story = {
  play: async () => {
    await typed();
    expect(new Set(screen.getAllByRole('option').map((listed) => listed.id)).size).toBe(3);
  }
};

const clearButton = (): HTMLElement | null => screen.queryByRole('button', { name: 'Clear the fruit' });

export const TheClearButtonAppearsOnceSomethingIsTyped: Story = {
  play: async () => {
    await typed();
    await waitFor(() => expect(clearButton()).toBeVisible());
  }
};

export const TheClearButtonIs46PxWide: Story = {
  play: async () => {
    await typed();
    await waitFor(() => expect(clearButton()).toHaveStyle({ inlineSize: '46px' }));
  }
};

export const TheClearButtonGoesAwayWithTheText: Story = {
  play: async () => {
    await typed('apple');
    await userEvent.click(screen.getByRole('button', { name: 'Clear the fruit' }));
    await waitFor(() => expect(clearButton()).not.toBeInTheDocument());
  }
};

const keptClosings = new Subject<void>();

export const AskedToCloseTheFirstTimeItKeepsTheText: Story = {
  args: { closings: keptClosings },
  play: async () => {
    await typed('apple');
    keptClosings.next();
    await expect(field()).toHaveValue('apple');
  }
};

type Uses = { readonly opens: boolean[]; readonly closings: Subject<void> };

const usesSeen = (): Uses => ({ opens: [], closings: new Subject<void>() });

const usesArgs = (seen: Uses): NonNullable<Story['args']> => ({
  closings: seen.closings,
  onOpen: (open: boolean): void => {
    seen.opens.push(open);
  }
});

const closedAtFirst = usesSeen();

export const ItIsNotInUseAtFirst: Story = {
  args: usesArgs(closedAtFirst),
  play: () => {
    expect(closedAtFirst.opens).toEqual([false]);
  }
};

const inUseOnceTyped = usesSeen();

export const ItIsInUseOnceTheVisitorTypes: Story = {
  args: usesArgs(inUseOnceTyped),
  play: async () => {
    await typed('apple');
    await waitFor(() => expect(inUseOnceTyped.opens).toEqual([false, true]));
  }
};

const inUseOncePressed = usesSeen();

export const ItIsInUseOnceItsFieldIsPressed: Story = {
  args: usesArgs(inUseOncePressed),
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(inUseOncePressed.opens).toEqual([false, true]));
  }
};

const inUseAgain = usesSeen();

export const AskedToCloseOnTextItTellsAgainItIsInUse: Story = {
  args: usesArgs(inUseAgain),
  play: async () => {
    await typed('apple');
    inUseAgain.closings.next();
    await waitFor(() => expect(inUseAgain.opens).toEqual([false, true, true]));
  }
};

const notInUseOnce = usesSeen();

export const AskedToCloseOnAnEmptyFieldItTellsOnceItIsNoLongerInUse: Story = {
  args: usesArgs(notInUseOnce),
  play: async () => {
    await userEvent.click(field());
    notInUseOnce.closings.next();
    await waitFor(() => expect(notInUseOnce.opens).toEqual([false, true, false]));
  }
};

const notInUseOnceCleared = usesSeen();

export const ItIsNoLongerInUseOnceAskedToCloseTwice: Story = {
  args: usesArgs(notInUseOnceCleared),
  play: async () => {
    await typed('apple');
    notInUseOnceCleared.closings.next();
    notInUseOnceCleared.closings.next();
    await waitFor(() => expect(notInUseOnceCleared.opens).toEqual([false, true, true, false]));
  }
};

const untold = new Subject<void>();

export const AskedToCloseWithNoOneToldItKeepsTheTextLeft: Story = {
  args: { closings: untold },
  play: async () => {
    await typed('apple');
    untold.next();
    await expect(field()).toHaveValue('apple');
  }
};

export const RequestToFocusTheFieldIsIgnoredOnceTheComboboxIsGone: Story = {
  play: async ({ canvasElement }) => {
    const panels = new ReplaySubject<ComboboxPanel>(1);
    const target = canvasElement.appendChild(document.createElement('div'));
    const removed = mount(fruitCombobox, {
      target,
      props: {
        ...BASE_ARGS,
        labels: { field: 'Removed fruit', clear: 'Clear', options: 'Removed fruits' },
        suggestions: panelSnippet('Removed suggestions', panels)
      }
    });
    target.querySelector<HTMLElement>('[role=combobox]')?.focus();
    const gone = await firstValueFrom(panels);
    await unmount(removed);
    expect(() => gone.focusField()).not.toThrow();
  }
};

const meta: Meta<FruitCombobox> = {
  component: fruitCombobox,
  args: BASE_ARGS
};

export default meta;

const focusings = new Subject<void>();

export const AskedToFocusItFocusesTheField: Story = {
  args: { focusings },
  play: async () => {
    await waitFor(() => expect(field()).toBeVisible());
    focusings.next();
    await expect(field()).toHaveFocus();
  }
};

const typings = new Subject<string>();

export const GivenSomeTextItTypesIt: Story = {
  args: { typings },
  play: async () => {
    await waitFor(() => expect(field()).toBeVisible());
    typings.next('ap');
    await waitFor(() => expect(field()).toHaveValue('ap'));
  }
};
