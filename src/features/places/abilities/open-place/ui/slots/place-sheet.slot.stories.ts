import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { getLocale, overwriteGetLocale } from '#i18n/runtime';
import type { PlaceSheet, SheetPlace } from '../../domain/open-place';
import PlaceSheetCard from './place-sheet.slot.svelte';

const meta: Meta<typeof PlaceSheetCard> = {
  component: PlaceSheetCard,
  parameters: { layout: 'fullscreen' },
  beforeEach: async () => {
    await page.viewport(414, 896);
  }
};

export default meta;

type Story = StoryObj<typeof PlaceSheetCard>;

type Rendered<T> = {
  readonly args: NonNullable<Story['args']>;
  readonly result: T;
};

const LUIGI_SHOWN: SheetPlace = {
  id: 'luigi',
  name: 'Chez Luigi',
  kind: 'restaurant',
  cuisine: 'italian',
  family: 'food',
  address: {
    houseNumber: '12',
    street: 'Rue de l’Éperon',
    postalCode: '75006',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: { longitude: 2.34, latitude: 48.85 }
};

const VERT_GALANT_SHOWN: SheetPlace = {
  id: 'vert-galant',
  name: 'Square du Vert-Galant',
  coordinates: { longitude: 2.341, latitude: 48.857 }
};

const openedShown = (place: SheetPlace): PlaceSheet => ({ status: 'open', place, from: 'search' });

type RecordedShown = {
  readonly calls: string[];
  readonly onClose: () => void;
  readonly onCopy: (text: string) => void;
  readonly vibrate: (milliseconds: number) => void;
};

const recordingShown = (): RecordedShown => {
  const calls: string[] = [];
  return {
    calls,
    onClose: (): void => {
      calls.push('closed');
    },
    onCopy: (text): void => {
      calls.push(text);
    },
    vibrate: (milliseconds): void => {
      calls.push(`vibrated ${milliseconds} ms`);
    }
  };
};

const renderedShown = (sheet: PlaceSheet, recorded: RecordedShown = recordingShown()): Rendered<RecordedShown> => ({
  args: { sheet: of(sheet), ...recorded },
  result: recorded
});

const ADDRESS_SHOWN = '12 Rue de l’Éperon, 75006 Paris';

export const IsRegionNamedAfterPlace: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('region', { name: 'Chez Luigi' })).toBeVisible());
  }
};

export const TitlesPlaceWithItsName: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Chez Luigi' })).toBeVisible());
  }
};

export const GivesTypeOfPlaceUnderItsName: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText('Restaurant · Italian')).toBeVisible());
  }
};

export const NamesPlaceWithoutTypePlace: Story = {
  args: renderedShown(openedShown(VERT_GALANT_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText('Place', { exact: true })).toBeVisible());
  }
};

export const ShowsNothingWhileNoPlaceIsOpen: Story = {
  args: renderedShown({ status: 'closed' }).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull());
  }
};

const sheetFollowsPlaceOpened = new BehaviorSubject<PlaceSheet>(openedShown(LUIGI_SHOWN));

export const FollowsPlaceOpened: Story = {
  args: { sheet: sheetFollowsPlaceOpened, ...recordingShown() },
  play: async () => {
    sheetFollowsPlaceOpened.next(openedShown(VERT_GALANT_SHOWN));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Square du Vert-Galant' })).toBeVisible());
  }
};

const chosenOneAfterTheOther = new BehaviorSubject<PlaceSheet>(openedShown(LUIGI_SHOWN));

const panel = (): Element => document.querySelector('.sheet') ?? document.body;

export const OpensNextPlaceAtTheTopOfItsPanelOnComputer: Story = {
  args: { sheet: chosenOneAfterTheOther, ...recordingShown() },
  play: async () => {
    await page.viewport(1000, 220);
    await waitFor(() => expect(getComputedStyle(panel()).overflowY).toBe('auto'));
    panel().scrollTo({ top: 60 });
    chosenOneAfterTheOther.next(openedShown({ ...LUIGI_SHOWN, id: 'mario', name: 'Chez Mario' }));
    await screen.findByRole('heading', { name: 'Chez Mario' });
    expect(panel().scrollTop).toBe(0);
  }
};

const lowerings = new Subject<void>();

export const GoesDownToHalfTheScreenOnPhoneWhenAsked: Story = {
  args: {
    ...renderedShown(openedShown(LUIGI_SHOWN)).args,
    first: createRawSnippet(() => ({ render: (): string => '<p style="block-size: 1000px">Exits</p>' })),
    lowerings
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
    await screen.findByRole('button', { name: 'Reduce the sheet' });
    lowerings.next();
    await expect(await screen.findByRole('button', { name: 'Enlarge the sheet' })).toBeVisible();
  }
};

export const AreRegionNamedDetails: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('region', { name: 'Details' })).toBeVisible());
  }
};

export const AreTitledDetailsForEveryVisitorToSee: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() =>
      expect(within(screen.getByRole('region', { name: 'Details' })).getByRole('heading', { name: 'Details' })).toBeVisible()
    );
  }
};

export const LabelAddress: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Details' })).toHaveTextContent(`Details Address ${ADDRESS_SHOWN}`)
    );
  }
};

export const GiveAddressWithItsCityInFormatOfItsCountry: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText(ADDRESS_SHOWN)).toBeVisible());
  }
};

export const AreLeftOutForPlaceWithoutAddress: Story = {
  args: renderedShown(openedShown(VERT_GALANT_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Details' })).toBeNull());
  }
};

const renderedIsOfferedByButton = renderedShown(openedShown(LUIGI_SHOWN));

export const IsOfferedByButton: Story = {
  args: renderedIsOfferedByButton.args,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Close the sheet' }));
    expect(renderedIsOfferedByButton.result.calls).toEqual(['closed']);
  }
};

const recordedHappensWhenAskedFromOutside = recordingShown();

const closingsHappensWhenAskedFromOutside = new Subject<void>();

export const HappensWhenAskedFromOutside: Story = {
  args: {
    sheet: of(openedShown(LUIGI_SHOWN)),
    ...recordedHappensWhenAskedFromOutside,
    closings: closingsHappensWhenAskedFromOutside
  },
  play: async () => {
    await screen.findByRole('region', { name: 'Chez Luigi' });
    closingsHappensWhenAskedFromOutside.next();
    expect(recordedHappensWhenAskedFromOutside.calls).toEqual(['closed']);
  }
};

const TOLD_ABOUT = [
  ['description:en', 'A place the visitors of the city never miss.'],
  ['toilets', 'yes']
] as const;

const placeAbout = (kind: string, tags: readonly (readonly [string, string])[] = TOLD_ABOUT): SheetPlace => ({
  id: kind,
  name: 'Opéra Garnier',
  kind,
  website: 'https://maison.example',
  tags: Object.fromEntries(tags),
  coordinates: { longitude: 2.2893, latitude: 48.8549 }
});

const shownAbout = (opened: SheetPlace): Rendered<void> => ({
  args: {
    sheet: of<PlaceSheet>({ status: 'open', from: 'map', place: opened }),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  result: undefined
});

const sectionsAbout = (): readonly string[] =>
  [...document.querySelectorAll('section h3')].map(({ textContent }) => textContent.trim());

const localNameAbout = (): HTMLElement => screen.getByText('Local name: Palais Garnier');

export const TellsAboutPlaceExpectedToHaveOpeningHoursAfterRest: Story = {
  args: shownAbout(placeAbout('cafe')).args,
  play: async () => {
    await waitFor(() => expect(sectionsAbout()).toEqual(['Good to know', 'Details', 'About']));
  }
};

export const TellsAboutMonumentFirst: Story = {
  args: shownAbout(placeAbout('monument')).args,
  play: async () => {
    await waitFor(() => expect(sectionsAbout()).toEqual(['About', 'Good to know', 'Details']));
  }
};

export const TellsAboutStationBeforeRest: Story = {
  args: shownAbout(placeAbout('station')).args,
  play: async () => {
    await waitFor(() => expect(sectionsAbout()).toEqual(['About', 'Good to know', 'Details']));
  }
};

export const NamesPlaceAfterPreciseTypeItsTagsTell: Story = {
  args: shownAbout(placeAbout('attraction', [['man_made', 'tower']])).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText('Tower', { exact: true })).toBeVisible());
  }
};

export const TellsLocalNameOfPlaceUnderItsType: Story = {
  args: shownAbout(placeAbout('theatre', [['name', 'Palais Garnier']])).args,
  play: async () => {
    await waitFor(() =>
      expect(document.querySelector('hgroup')?.textContent.replaceAll(/\s+/gu, ' ').trim()).toBe(
        'Opéra Garnier Theatre Local name: Palais Garnier'
      )
    );
  }
};

export const WritesLocalNameAt13Px: Story = {
  args: shownAbout(placeAbout('theatre', [['name', 'Palais Garnier']])).args,
  play: async () => {
    await waitFor(() => expect(getComputedStyle(localNameAbout()).fontSize).toBe('13px'));
  }
};

export const TellsNoLocalNameWhenItIsNameShown: Story = {
  args: shownAbout(placeAbout('theatre', [['name', 'Opéra Garnier']])).args,
  play: async () => {
    await waitFor(() => expect(document.querySelectorAll('hgroup p').length).toBe(1));
  }
};

const FLORE_COPY: SheetPlace = {
  id: 'flore',
  name: 'Café de Flore',
  kind: 'cafe',
  address: {
    houseNumber: '172',
    street: 'Boulevard Saint-Germain',
    postalCode: '75006',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: { longitude: 2.332_63, latitude: 48.854_04 }
};

const ADDRESS_COPY = '172 Boulevard Saint-Germain, 75006 Paris';

type CopyingCopy = {
  readonly copies: readonly string[];
  readonly unmount: () => void;
};

const copyingCopy = (place: SheetPlace): Rendered<CopyingCopy> => {
  const copies: string[] = [];
  const sheet: PlaceSheet = { status: 'open', place, from: 'kind list' };
  const sheets = new BehaviorSubject<PlaceSheet>(sheet);
  const unmount = (): void => {
    sheets.next({ status: 'closed' });
  };
  return {
    args: {
      sheet: sheets,
      onClose: (): void => undefined,
      onCopy: (text: string): void => {
        copies.push(text);
      },
      vibrate: (milliseconds: number): void => {
        copies.push(`vibrated ${milliseconds} ms`);
      }
    },
    result: { copies, unmount }
  };
};

const copiesOfCopy = (place: SheetPlace): Rendered<readonly string[]> => {
  const rendered = copyingCopy(place);
  return { args: rendered.args, result: rendered.result.copies };
};

const pointerCopy = (type: string, x: number, y: number): PointerEvent =>
  new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true });

const pauseCopy = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const pressedForCopy = async (
  milliseconds: number,
  after: PointerEvent = pointerCopy('pointerover', 10, 10)
): Promise<void> => {
  await screen.findByText(ADDRESS_COPY);
  const address = screen.getByText(ADDRESS_COPY);
  address.dispatchEvent(pointerCopy('pointerdown', 10, 10));
  address.dispatchEvent(after);
  await pauseCopy(milliseconds);
};

export const HasNoButtonToCopyIt: Story = {
  args: copiesOfCopy(FLORE_COPY).args,
  play: async () => {
    await screen.findByText(ADDRESS_COPY);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Copy the address' })).toBeNull());
  }
};

const renderedCopiesIt = copiesOfCopy(FLORE_COPY);

export const CopiesIt: Story = {
  args: renderedCopiesIt.args,
  play: async () => {
    await pressedForCopy(600);
    expect(renderedCopiesIt.result).toContain(ADDRESS_COPY);
  }
};

const renderedVibrates10MsFirstWhereDeviceAllowsIt = copiesOfCopy(FLORE_COPY);

export const Vibrates10MsFirstWhereDeviceAllowsIt: Story = {
  args: renderedVibrates10MsFirstWhereDeviceAllowsIt.args,
  play: async () => {
    await pressedForCopy(600);
    expect(renderedVibrates10MsFirstWhereDeviceAllowsIt.result).toEqual(['vibrated 10 ms', ADDRESS_COPY]);
  }
};

const renderedLasts480Ms = copiesOfCopy(FLORE_COPY);

export const Lasts480Ms: Story = {
  args: renderedLasts480Ms.args,
  play: async () => {
    await pressedForCopy(400);
    expect(renderedLasts480Ms.result).toEqual([]);
  }
};

const renderedCopiesNothingWhenFingerLiftsBefore = copiesOfCopy(FLORE_COPY);

export const CopiesNothingWhenFingerLiftsBefore: Story = {
  args: renderedCopiesNothingWhenFingerLiftsBefore.args,
  play: async () => {
    await pressedForCopy(600, pointerCopy('pointerup', 10, 10));
    expect(renderedCopiesNothingWhenFingerLiftsBefore.result).toEqual([]);
  }
};

const renderedCopiesNothingWhenFingerMovesMoreThan10Px = copiesOfCopy(FLORE_COPY);

export const CopiesNothingWhenFingerMovesMoreThan10Px: Story = {
  args: renderedCopiesNothingWhenFingerMovesMoreThan10Px.args,
  play: async () => {
    await pressedForCopy(600, pointerCopy('pointermove', 10, 21));
    expect(renderedCopiesNothingWhenFingerMovesMoreThan10Px.result).toEqual([]);
  }
};

const renderedStillCopiesWhenFingerMoves10Px = copiesOfCopy(FLORE_COPY);

export const StillCopiesWhenFingerMoves10Px: Story = {
  args: renderedStillCopiesWhenFingerMoves10Px.args,
  play: async () => {
    await pressedForCopy(600, pointerCopy('pointermove', 16, 18));
    expect(renderedStillCopiesWhenFingerMoves10Px.result).toContain(ADDRESS_COPY);
  }
};

const renderedCopiesNothingWhenPressIsCancelled = copiesOfCopy(FLORE_COPY);

export const CopiesNothingWhenPressIsCancelled: Story = {
  args: renderedCopiesNothingWhenPressIsCancelled.args,
  play: async () => {
    await pressedForCopy(600, pointerCopy('pointercancel', 10, 10));
    expect(renderedCopiesNothingWhenPressIsCancelled.result).toEqual([]);
  }
};

const goneCopy = copyingCopy(FLORE_COPY);

export const CopiesNothingOnceSheetIsGone: Story = {
  args: goneCopy.args,
  play: async () => {
    await screen.findByText(ADDRESS_COPY);
    const address = screen.getByText(ADDRESS_COPY);
    goneCopy.result.unmount();
    address.dispatchEvent(pointerCopy('pointerdown', 10, 10));
    await pauseCopy(600);
    expect(goneCopy.result.copies).toEqual([]);
  }
};

const FRESHNESS_GLANCE = createRawSnippet(() => ({ render: (): string => '<p data-part="freshness">Info verified</p>' }));

const GLANCE_GLANCE = createRawSnippet(() => ({ render: (): string => '<div data-part="glance">At a glance</div>' }));

const PHOTOS_GLANCE = createRawSnippet((name: () => string) => ({
  render: (): string => `<ul data-part="photos" aria-label="Photos of ${name()}"></ul>`
}));

const STATION_GLANCE = createRawSnippet(() => ({ render: (): string => '<section data-part="station"></section>' }));

const shownGlance = (): Rendered<void> => ({
  args: {
    sheet: of<PlaceSheet>({
      status: 'open',
      from: 'map',
      place: {
        id: 'boulangerie',
        name: 'Boulangerie du Coin',
        kind: 'bakery',
        phone: '+33 1 99 00 00 01',
        coordinates: { longitude: 2.35, latitude: 48.85 }
      }
    }),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined,
    freshness: FRESHNESS_GLANCE,
    glance: GLANCE_GLANCE,
    photos: PHOTOS_GLANCE,
    first: STATION_GLANCE
  },
  result: undefined
});

const partOfGlance = (element: Element): string => {
  if (element.tagName === 'H2') {
    return 'name';
  }
  return element.hasAttribute('data-sheet-actions') ? 'actions' : (element.getAttribute('data-part') ?? '');
};

const orderGlance = (): readonly string[] =>
  [...document.querySelectorAll('h2, [data-part], [data-sheet-actions]')].map(partOfGlance);

export const PutsFreshnessUnderNameActionsNextThenStripAndPhotosBeforeRest: Story = {
  args: shownGlance().args,
  play: async () => {
    await waitFor(() => expect(orderGlance()).toEqual(['name', 'freshness', 'actions', 'glance', 'photos', 'station']));
  }
};

export const NamesPhotosAfterPlace: Story = {
  args: shownGlance().args,
  play: async () => {
    await waitFor(() =>
      expect(document.querySelector('[data-part="photos"]')?.getAttribute('aria-label')).toBe('Photos of Boulangerie du Coin')
    );
  }
};

const BUTTES_CHAUMONT_GOODTOKNOW: PlaceSheet = {
  status: 'open',
  from: 'map',
  place: {
    id: 'buttes-chaumont',
    name: 'Parc des Buttes-Chaumont',
    kind: 'park',
    website: 'https://buttes-chaumont.example',
    tags: Object.fromEntries([['dog', 'leashed']]),
    coordinates: { longitude: 2.382_67, latitude: 48.880_88 }
  }
};

const sectionsGoodToKnow = (): readonly string[] =>
  [...document.querySelectorAll('section h3')].map(({ textContent }) => textContent.trim());

export const SetsThemAboveDetails: Story = {
  args: {
    sheet: of(BUTTES_CHAUMONT_GOODTOKNOW),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  play: async () => {
    await waitFor(() => expect(sectionsGoodToKnow()).toEqual(['Good to know', 'Details']));
  }
};

const TITLE_HOURS = 'Hours';

const HOURS_HOURS = createRawSnippet(() => ({ render: (): string => `<section><h3>${TITLE_HOURS}</h3></section>` }));

const placeHours = (kind: string): SheetPlace => ({
  id: 'boulangerie',
  name: 'Boulangerie du Coin',
  kind,
  phone: '+33 1 99 00 00 01',
  tags: Object.fromEntries([
    ['payment:contactless', 'yes'],
    ['description:en', 'A bakery of the corner.']
  ]),
  coordinates: { longitude: 2.35, latitude: 48.85 }
});

const shownHours = (kind: string): Rendered<void> => ({
  args: {
    sheet: of<PlaceSheet>({ status: 'open', from: 'map', place: placeHours(kind) }),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined,
    hours: HOURS_HOURS
  },
  result: undefined
});

const sectionsHours = (): readonly string[] =>
  [...document.querySelectorAll('section h3')].map(({ textContent }) => textContent.trim());

export const ComeBetweenWhatIsGoodToKnowAndDetailsOfShopBeforeText: Story = {
  args: shownHours('bakery').args,
  play: async () => {
    await waitFor(() => expect(sectionsHours()).toEqual(['Good to know', TITLE_HOURS, 'Details', 'About']));
  }
};

export const ComeBetweenWhatIsGoodToKnowAndDetailsOfAnotherPlaceAfterText: Story = {
  args: shownHours('park').args,
  play: async () => {
    await waitFor(() => expect(sectionsHours()).toEqual(['About', 'Good to know', TITLE_HOURS, 'Details']));
  }
};

const MISSING_MISSING: PlaceSheet = { status: 'missing', at: { longitude: 2.29, latitude: 48.86 } };

type RecordedMissing = { readonly calls: readonly string[] };

const renderedMissing = (): Rendered<RecordedMissing> => {
  const calls: string[] = [];
  return {
    args: {
      sheet: of(MISSING_MISSING),
      onClose: (): void => {
        calls.push('closed');
      },
      onCopy: () => undefined,
      vibrate: () => undefined,
      onShare: (): void => {
        calls.push('shared');
      }
    },
    result: { calls }
  };
};

export const IsRegionNamedPlaceNotFound: Story = {
  args: renderedMissing().args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('region', { name: 'Place not found' })).toBeVisible());
  }
};

export const IsTitledPlaceNotFound: Story = {
  args: renderedMissing().args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Place not found' })).toBeVisible());
  }
};

export const SaysWhyJustUnderItsTitle: Story = {
  args: renderedMissing().args,
  play: () => {
    expect(screen.getByRole('heading', { name: 'Place not found' }).nextElementSibling?.textContent).toBe(
      'This place cannot be found: it may have closed, or the link is incomplete.'
    );
  }
};

const HANDLE_MISSING = /^(?:Enlarge|Reduce) the sheet$/u;

export const EnlargesSheetOfPlaceThatCannotBeFoundOnSmallScreen: Story = {
  args: renderedMissing().args,
  beforeEach: async () => {
    await page.viewport(320, 150);
  },
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: HANDLE_MISSING })).toHaveAccessibleName('Enlarge the sheet'));
  }
};

export const ReducesSheetOfPlaceThatCannotBeFoundOnceEnlarged: Story = {
  args: renderedMissing().args,
  beforeEach: async () => {
    await page.viewport(320, 150);
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
    await waitFor(() => expect(screen.getByRole('button', { name: HANDLE_MISSING })).toHaveAccessibleName('Reduce the sheet'));
  }
};

const renderedClosesWithItsButton = renderedMissing();

export const ClosesWithItsButton: Story = {
  args: renderedClosesWithItsButton.args,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Close the sheet' }));
    expect(renderedClosesWithItsButton.result.calls).toEqual(['closed']);
  }
};

export const OffersNothingToShare: Story = {
  args: renderedMissing().args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Share' })).toBeNull());
  }
};

const UNREAD_TEXT = 'The details of this place could not be loaded. Try again later.';

export const TitlesPlaceOfLinkThatCouldNotBeRead: Story = {
  args: renderedShown({ status: 'unread' }).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('region', { name: 'Place details unavailable' })).toBeVisible());
  }
};

export const SaysPlaceOfLinkCouldNotBeRead: Story = {
  args: renderedShown({ status: 'unread' }).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText(UNREAD_TEXT)).toBeVisible());
  }
};

const partSnippet = (name: string): NonNullable<NonNullable<Story['args']>['footer']> =>
  createRawSnippet(() => ({ render: (): string => `<p data-unread="${name}">${name}</p>` }));

const unreadArgs = (sheet: PlaceSheet): NonNullable<Story['args']> => ({
  ...renderedShown(sheet).args,
  hours: partSnippet('hours'),
  correct: partSnippet('correct'),
  footer: partSnippet('footer')
});

const partsUnread = (): readonly (string | null)[] =>
  [...document.querySelectorAll('[data-unread]')].map(({ textContent }) => textContent);

export const SaysDetailsCouldNotBeRead: Story = {
  args: unreadArgs({ status: 'open', place: LUIGI_SHOWN, from: 'link', unread: true }),
  play: async () => {
    await waitFor(() => expect(screen.getByText(UNREAD_TEXT)).toBeVisible());
  }
};

export const NeitherTellsHoursNorAsksCorrectionOfDetailsThatCouldNotBeRead: Story = {
  args: unreadArgs({ status: 'open', place: LUIGI_SHOWN, from: 'link', unread: true }),
  play: async () => {
    await screen.findByText(UNREAD_TEXT);
    expect(partsUnread()).toEqual([]);
  }
};

export const TellsHoursAndAsksCorrectionOfDetailsRead: Story = {
  args: unreadArgs({ status: 'open', place: LUIGI_SHOWN, from: 'link' }),
  play: async () => {
    await waitFor(() => expect(partsUnread()).toEqual(['correct', 'hours', 'footer']));
  }
};

const FACEBOOK_REACH = 'https://facebook.example';

const WITHOUT_BUTTONS_REACH: SheetPlace = {
  id: 'procope',
  name: 'Le Procope',
  kind: 'restaurant',
  address: {
    houseNumber: '13',
    street: 'Rue de l’Ancienne-Comédie',
    postalCode: '75006',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  menu: 'https://www.procope.example/menu',
  instagram: 'https://instagram.example/leprocope',
  facebook: `${FACEBOOK_REACH}/procope`,
  coordinates: { longitude: 2.3388, latitude: 48.8531 }
};

const PHONE_REACH = '+33 1 99 00 12 34';
const WEBSITE_REACH = 'https://www.procope.example/carte?langue=fr';

const PROCOPE_REACH: SheetPlace = { ...WITHOUT_BUTTONS_REACH, phone: PHONE_REACH, website: WEBSITE_REACH };

const VERT_GALANT_REACH: SheetPlace = {
  id: 'vert-galant',
  name: 'Square du Vert-Galant',
  coordinates: { longitude: 2.341, latitude: 48.857 }
};

const shownReach = (place: SheetPlace): Rendered<void> => ({
  args: {
    sheet: of<PlaceSheet>({ status: 'open', place, from: 'search' }),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  result: undefined
});

const detailsReach = (): HTMLElement => screen.getByRole('region', { name: 'Details' });

const linesReach = (): readonly string[] =>
  [...(screen.queryByRole('region', { name: 'Details' })?.querySelectorAll('dl > div') ?? [])].map((line) =>
    [...line.children].map(({ textContent }) => textContent.trim()).join(': ')
  );

export const GivesItsButtonsSameWidth: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(
        ['Call', 'Website'].map((name) => screen.queryByRole('link', { name })?.getBoundingClientRect().width ?? 0)
      ).toSatisfy(([call = 0, website = 0]: readonly number[]) => call > 0 && call === website)
    );
  }
};

export const IsWhereSheetPeeksDownTo: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() => expect(document.querySelector('[data-sheet-actions]')?.textContent).toContain('Call'));
  }
};

export const IsLeftOutForPlaceWithoutPhoneNorWebsite: Story = {
  args: shownReach(WITHOUT_BUTTONS_REACH).args,
  play: async () => {
    await waitFor(() => expect(document.querySelector('[data-sheet-actions]')).toBeNull());
  }
};

export const GiveItsPhoneWebsiteMenuInstagramFacebookAndAddressInThatOrder: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(linesReach()).toEqual([
        'Phone: +33 1 99 00 12 34',
        'Website: procope.example',
        'Menu: See the menu',
        'Instagram: @leprocope',
        'Facebook: procope',
        'Address: 13 Rue de l’Ancienne-Comédie, 75006 Paris'
      ])
    );
  }
};

export const GiveOnlyWhatIsKnown: Story = {
  args: shownReach({ ...VERT_GALANT_REACH, phone: '+33 1 99 00 56 78' }).args,
  play: async () => {
    await waitFor(() => expect(linesReach()).toEqual(['Phone: +33 1 99 00 56 78']));
  }
};

export const LinkPhoneToCall: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: '+33 1 99 00 12 34' })).toHaveAttribute(
        'href',
        'tel:+33199001234'
      )
    );
  }
};

export const LinkWebsite: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: 'procope.example' })).toHaveAttribute(
        'href',
        'https://www.procope.example/carte?langue=fr'
      )
    );
  }
};

export const LinkMenu: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: 'See the menu' })).toHaveAttribute(
        'href',
        'https://www.procope.example/menu'
      )
    );
  }
};

export const LinkInstagramAccount: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: '@leprocope' })).toHaveAttribute(
        'href',
        'https://instagram.example/leprocope'
      )
    );
  }
};

export const LinkFacebookPage: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: 'procope' })).toHaveAttribute('href', `${FACEBOOK_REACH}/procope`)
    );
  }
};

export const OpenPagesOfPlaceInNewTabs: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: 'See the menu' })).toHaveAttribute('target', '_blank')
    );
  }
};

export const NeverLinkToScript: Story = {
  args: shownReach({ ...VERT_GALANT_REACH, menu: 'javascript:alert(1)' }).args,
  play: async () => {
    await waitFor(() =>
      expect(within(detailsReach()).getByRole('link', { name: 'See the menu' })).toHaveAttribute('href', '#')
    );
  }
};

export const GiveEachLinkTouchAreaOf24PxAtLeast: Story = {
  args: shownReach(PROCOPE_REACH).args,
  play: async () => {
    await waitFor(() =>
      expect(
        within(detailsReach()).queryByRole('link', { name: 'procope' })?.getBoundingClientRect().height
      ).toBeGreaterThanOrEqual(24)
    );
  }
};

const FLORE_SHARE: SheetPlace = { id: 'flore', name: 'Café de Flore', coordinates: { longitude: 2.3326, latitude: 48.854 } };

const OPEN_SHARE: PlaceSheet = { status: 'open', place: FLORE_SHARE, from: 'search' };

const sharedFromShare = (): Rendered<readonly unknown[]> => {
  const shared: unknown[] = [];
  return {
    args: {
      sheet: of(OPEN_SHARE),
      onClose: () => undefined,
      onCopy: () => undefined,
      vibrate: () => undefined,
      onShare: (place: unknown): void => {
        shared.push(place);
      }
    },
    result: shared
  };
};

const boxOfShare = (name: string): DOMRect => screen.getByRole('button', { name }).getBoundingClientRect();

export const IsOfferedByButtonNamedShare: Story = {
  args: sharedFromShare().args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toBeVisible());
  }
};

const renderedSharesNamePositionAndIdentifierOfPlace = sharedFromShare();

export const SharesNamePositionAndIdentifierOfPlace: Story = {
  args: renderedSharesNamePositionAndIdentifierOfPlace.args,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(renderedSharesNamePositionAndIdentifierOfPlace.result).toEqual([
      { title: 'Café de Flore', at: FLORE_SHARE.coordinates, place: 'flore' }
    ]);
  }
};

export const Stands14PxFromLeftEdgeOfSheet: Story = {
  args: sharedFromShare().args,
  play: async () => {
    const sheet = (await screen.findByRole('region', { name: 'Café de Flore' })).getBoundingClientRect();
    expect(boxOfShare('Share').left - sheet.left).toBe(14);
  }
};

export const StandsLevelWithCloseButtonOnOtherSide: Story = {
  args: sharedFromShare().args,
  play: () => {
    const sheet = screen.getByRole('region', { name: 'Café de Flore' }).getBoundingClientRect();
    const [share, close] = [boxOfShare('Share'), boxOfShare('Close the sheet')];
    expect([share.top, share.left - sheet.left]).toEqual([close.top, sheet.right - close.right]);
  }
};

const renderedAnswersTouch6PxBeyondItsEdge = sharedFromShare();

export const AnswersTouch6PxBeyondItsEdge: Story = {
  args: renderedAnswersTouch6PxBeyondItsEdge.args,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(renderedAnswersTouch6PxBeyondItsEdge.result).toHaveLength(1);
  }
};

export const IsNotOfferedWhenPageCannotShare: Story = {
  args: {
    sheet: of(OPEN_SHARE),
    onClose: () => undefined,
    onCopy: () => undefined,
    vibrate: () => undefined
  },
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Share' })).toBeNull());
  }
};

const PROCOPE_SIZE: SheetPlace = {
  id: 'procope',
  name: 'Le Procope',
  kind: 'restaurant',
  address: {
    houseNumber: '13',
    street: 'Rue de l’Ancienne-Comédie',
    postalCode: '75006',
    addressLocality: 'Paris',
    addressCountry: 'FR'
  },
  coordinates: { longitude: 2.3388, latitude: 48.8531 }
};

const OPENED_SIZE: PlaceSheet = { status: 'open', place: PROCOPE_SIZE, from: 'search' };

const onSmallScreenSize = (): Rendered<void> => ({
  args: {
    sheet: of(OPENED_SIZE),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  result: undefined
});

export const CanBeEnlarged: Story = {
  args: onSmallScreenSize().args,
  beforeEach: async () => {
    await page.viewport(390, 260);
  },
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enlarge the sheet' })).toBeVisible());
  }
};

export const CanBeReducedOnceEnlarged: Story = {
  args: onSmallScreenSize().args,
  beforeEach: async () => {
    await page.viewport(390, 260);
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reduce the sheet' })).toBeVisible());
  }
};

const NORD_STATION: SheetPlace = {
  id: 'gare-du-nord',
  name: 'Gare du Nord',
  kind: 'station',
  tags: Object.fromEntries([['description:en', 'A station of the north.']]),
  coordinates: { longitude: 2.355, latitude: 48.88 }
};

const TITLE_STATION = 'Next departures';

const FIRST_STATION = createRawSnippet(() => ({ render: (): string => `<section><h3>${TITLE_STATION}</h3></section>` }));

const shownStation = (typed?: string): Rendered<void> => ({
  args: {
    sheet: of<PlaceSheet>({ status: 'open', from: 'map', place: NORD_STATION }),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined,
    typed: of(typed),
    first: FIRST_STATION
  },
  result: undefined
});

const sectionsStation = (): readonly string[] =>
  [...document.querySelectorAll('section h3')].map(({ textContent }) => textContent.trim());

export const TellsItsTypeUntilLinesAreKnown: Story = {
  args: shownStation().args,
  play: async () => {
    await waitFor(() => expect(screen.getByText('Station', { exact: true })).toBeInTheDocument());
  }
};

export const TellsLinesServedUnderItsNameOnceKnown: Story = {
  args: shownStation('Metro 4 · RER B').args,
  play: async () => {
    await waitFor(() => expect(screen.getByText('Metro 4 · RER B')).toBeInTheDocument());
  }
};

export const ShowsStationFirstBeforeTextAboutIt: Story = {
  args: shownStation().args,
  play: async () => {
    await waitFor(() => expect(sectionsStation()).toEqual([TITLE_STATION, 'About']));
  }
};

const openSheetAboutText = (place: SheetPlace): PlaceSheet => ({ status: 'open', place, from: 'search' });

const SHORT_ABOUTTEXT = 'An iron tower raised for a fair.';

const LONG_ABOUTTEXT =
  'This tower of iron was raised for a fair and was to stand for twenty years only. It still stands above the river, and millions of visitors climb it every year to see all the roofs of the city. '.repeat(
    3
  );

const toldAboutText = (id: string, description?: string): SheetPlace => ({
  id,
  name: 'Tour de fer',
  ...(description === undefined ? {} : { tags: Object.fromEntries([['description:en', description]]) }),
  coordinates: { longitude: 2.2945, latitude: 48.8583 }
});

const shownAboutText = (place: SheetPlace): Rendered<BehaviorSubject<PlaceSheet>> => {
  const sheets = new BehaviorSubject<PlaceSheet>(openSheetAboutText(place));
  return {
    args: { sheet: sheets, onClose: (): void => undefined, onCopy: (): void => undefined, vibrate: (): void => undefined },
    result: sheets
  };
};

const textAboutText = (): Element | null | undefined => screen.queryByRole('region', { name: 'About' })?.querySelector('p');

const styleOfAboutText = (element: Element | null | undefined): CSSStyleDeclaration | undefined =>
  element === null || element === undefined ? undefined : getComputedStyle(element);

const linesOfAboutText = (element: Element | null | undefined): number =>
  Math.round((element?.getBoundingClientRect().height ?? 0) / Number.parseFloat(styleOfAboutText(element)?.lineHeight ?? '1'));

export const IsLeftOutWhenPlaceHasNone: Story = {
  args: shownAboutText(toldAboutText('bare')).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'About' })).toBeNull());
  }
};

export const IsToldUnderItsHeading: Story = {
  args: shownAboutText(toldAboutText('short', SHORT_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() => expect(textAboutText()?.textContent).toBe(SHORT_ABOUTTEXT));
  }
};

export const IsLeftOutWhenItIsNotWrittenInLanguageOfVisitor: Story = {
  args: {
    sheet: of(openSheetAboutText(toldAboutText('short', SHORT_ABOUTTEXT))),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  beforeEach: () => {
    const locale = getLocale;
    overwriteGetLocale(() => 'fr');
    return (): void => {
      overwriteGetLocale(locale);
    };
  },
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'About' })).toBeNull());
  }
};

export const Stands18PxUnderWhatPrecedesIt: Story = {
  args: shownAboutText(toldAboutText('short', SHORT_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() =>
      expect(styleOfAboutText(screen.queryByRole('region', { name: 'About' }))?.marginBlockStart).toBe('18px')
    );
  }
};

export const IsWrittenAt15Px: Story = {
  args: shownAboutText(toldAboutText('short', SHORT_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() => expect(styleOfAboutText(textAboutText())?.fontSize).toBe('15px'));
  }
};

export const IsNotShortOneWhichOffersNoMore: Story = {
  args: shownAboutText(toldAboutText('short', SHORT_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('button', { name: 'More' })).toBeNull());
  }
};

export const OffersMoreOfLongText: Story = {
  args: shownAboutText(toldAboutText('long', LONG_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toBeVisible());
  }
};

export const OffersNoMoreOfLongTextThatFitsIn4Lines: Story = {
  args: shownAboutText(toldAboutText('fitting', LONG_ABOUTTEXT.slice(0, 181))).args,
  play: async () => {
    await waitFor(() => expect(linesOfAboutText(textAboutText())).toBeGreaterThan(1));
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
  }
};

export const CutsLongTextAt4Lines: Story = {
  args: shownAboutText(toldAboutText('long', LONG_ABOUTTEXT)).args,
  play: async () => {
    await waitFor(() => expect(linesOfAboutText(textAboutText())).toBe(4));
  }
};

export const ShowsLongTextWholeOnceMoreIsAsked: Story = {
  args: shownAboutText(toldAboutText('long', LONG_ABOUTTEXT)).args,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'More' }));
    await waitFor(() => expect(linesOfAboutText(textAboutText())).toBeGreaterThan(4));
  }
};

export const OffersNoLessOnceTextShowsWhole: Story = {
  args: shownAboutText(toldAboutText('long', LONG_ABOUTTEXT)).args,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'More' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'About' })?.querySelectorAll('button').length).toBe(0));
  }
};

export const KeepsFocusOnTextOnceMoreIsAsked: Story = {
  args: shownAboutText(toldAboutText('long', LONG_ABOUTTEXT)).args,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'More' }));
    await waitFor(() => expect(document.activeElement).toBe(textAboutText()));
  }
};

const renderedCutsLongTextOfNextPlaceAgain = shownAboutText(toldAboutText('long', LONG_ABOUTTEXT));

export const CutsLongTextOfNextPlaceAgain: Story = {
  args: renderedCutsLongTextOfNextPlaceAgain.args,
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'More' }));
    renderedCutsLongTextOfNextPlaceAgain.result.next(openSheetAboutText(toldAboutText('next', LONG_ABOUTTEXT)));
    await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toBeVisible());
  }
};

const openSheetActions = (place: SheetPlace): PlaceSheet => ({ status: 'open', place, from: 'search' });

const SQUARE_ACTIONS: SheetPlace = {
  id: 'louvois',
  name: 'Square Louvois',
  coordinates: { longitude: 2.3375, latitude: 48.8679 }
};

const PHONE_ACTIONS = '+33 1 99 00 12 34';

const WEBSITE_ACTIONS = 'https://www.procope.example/carte?langue=fr';

const shownActions = (place: SheetPlace): Rendered<void> => ({
  args: {
    sheet: of(openSheetActions(place)),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  result: undefined
});

const WITH_WEBSITE_ACTIONS = shownActions({ ...SQUARE_ACTIONS, phone: PHONE_ACTIONS, website: WEBSITE_ACTIONS }).args;

export const IsLinkThatDialsItsNumberWithoutSpaces: Story = {
  args: WITH_WEBSITE_ACTIONS,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+33199001234'));
  }
};

export const IsOfferedForPlaceWithoutWebsite: Story = {
  args: shownActions({ ...SQUARE_ACTIONS, phone: PHONE_ACTIONS }).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Call' })).toBeVisible());
  }
};

export const IsNotOfferedWithoutPhone: Story = {
  args: shownActions({ ...SQUARE_ACTIONS, website: WEBSITE_ACTIONS }).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Call' })).toBeNull());
  }
};

export const LinksToItsWebsite: Story = {
  args: WITH_WEBSITE_ACTIONS,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Website' })).toHaveAttribute('href', WEBSITE_ACTIONS));
  }
};

export const OpensItInNewTab: Story = {
  args: WITH_WEBSITE_ACTIONS,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Website' })).toHaveAttribute('target', '_blank'));
  }
};

export const OpensItWithoutGivingItApp: Story = {
  args: WITH_WEBSITE_ACTIONS,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Website' })).toHaveAttribute('rel', 'noopener'));
  }
};

export const IsOfferedForPlaceWithoutPhone: Story = {
  args: shownActions({ ...SQUARE_ACTIONS, website: WEBSITE_ACTIONS }).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('link', { name: 'Website' })).toBeVisible());
  }
};

export const IsNotOfferedWithoutWebsite: Story = {
  args: shownActions({ ...SQUARE_ACTIONS, phone: PHONE_ACTIONS }).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Website' })).toBeNull());
  }
};

const openSheetGoodToKnow = (place: SheetPlace): PlaceSheet => ({ status: 'open', place, from: 'search' });

const FLORE_GOODTOKNOW: SheetPlace = {
  id: 'flore',
  name: 'Café de Flore',
  tags: Object.fromEntries([
    ['outdoor_seating', 'yes'],
    ['payment:contactless', 'yes'],
    ['dog', 'no'],
    ['internet_access', 'wlan'],
    ['internet_access:fee', 'no']
  ]),
  coordinates: { longitude: 2.332_63, latitude: 48.854_04 }
};

const shownGoodToKnow = (place: SheetPlace): Rendered<void> => ({
  args: {
    sheet: of(openSheetGoodToKnow(place)),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined
  },
  result: undefined
});

const itemsGoodToKnow = (): readonly Element[] => [
  ...(screen.queryByRole('region', { name: 'Good to know' })?.querySelectorAll('li') ?? [])
];

const styleOfGoodToKnow = (element: Element | null | undefined): CSSStyleDeclaration | undefined =>
  element === null || element === undefined ? undefined : getComputedStyle(element);

const listGoodToKnow = (): Element | null | undefined =>
  screen.queryByRole('region', { name: 'Good to know' })?.querySelector('ul');

const columnsOfGoodToKnow = (element: Element | null | undefined): readonly boolean[] => {
  const [first = '', ...others] = styleOfGoodToKnow(element)?.gridTemplateColumns.split(' ') ?? [];
  return [first, ...others].map((width) => width === first && width !== '0px');
};

const LONGEST_GOODTOKNOW: SheetPlace = {
  id: 'vert-galant',
  name: 'Square du Vert-Galant',
  coordinates: { longitude: 2.341, latitude: 48.857 },
  tags: Object.fromEntries([
    ['payment:cards', 'no'],
    ['diet:gluten_free', 'yes'],
    ['reservation', 'recommended'],
    ['changing_table', 'yes']
  ])
};

const overflowingGoodToKnow = (): readonly string[] =>
  itemsGoodToKnow()
    .filter((item) => item.scrollWidth > item.clientWidth)
    .map(({ textContent }) => textContent.trim());

export const Stands22PxUnderWhatPrecedesItSectionGoodToKnow: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() =>
      expect(styleOfGoodToKnow(screen.queryByRole('region', { name: 'Good to know' }))?.marginBlockStart).toBe('22px')
    );
  }
};

export const HasHeadingOf17Px: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() =>
      expect(styleOfGoodToKnow(screen.queryByRole('region', { name: 'Good to know' })?.querySelector('h3'))?.fontSize).toBe(
        '17px'
      )
    );
  }
};

export const HasItsHeading8PxAboveBlock: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() =>
      expect(
        styleOfGoodToKnow(screen.queryByRole('region', { name: 'Good to know' })?.querySelector('h3'))?.marginBlockEnd
      ).toBe('8px')
    );
  }
};

export const ListsWithoutBullets: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.listStyleType).toBe('none'));
  }
};

export const PadsItsBlockBy12And14Px: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.padding).toBe('12px 14px'));
  }
};

export const SetsItsFactsInTwoEqualColumns: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(columnsOfGoodToKnow(listGoodToKnow())).toEqual([true, true]));
  }
};

export const SpacesItsFactsBy8PxDownAnd12PxAcross: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.gap).toBe('8px 12px'));
  }
};

export const LaysItsBlockOnLightGrey: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.backgroundColor).toBe('rgb(243, 243, 245)'));
  }
};

export const RoundsItsBlockBy14Px: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.borderRadius).toBe('14px'));
  }
};

export const WritesItsFactsAt145Px: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow())?.fontSize).toBe('14.5px'));
  }
};

export const KeepsTextInItsUsualColour: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('li'))?.color).toBe('rgb(28, 29, 31)'));
  }
};

export const WrapsLongFactWithinItsColumnOnNarrowestScreen: Story = {
  args: shownGoodToKnow(LONGEST_GOODTOKNOW).args,
  beforeEach: async () => {
    await page.viewport(312, 640);
  },
  play: async () => {
    await waitFor(() => expect(overflowingGoodToKnow()).toEqual([]));
  }
};

export const DrawsSignsOf16Px: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(listGoodToKnow()?.querySelector('svg')?.getBoundingClientRect().width).toBe(16));
  }
};

export const DrawsSignsWithStrokeOf24: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('svg'))?.strokeWidth).toBe('2.4px'));
  }
};

export const DrawsSignsWithoutFill: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('svg'))?.fill).toBe('none'));
  }
};

export const DrawsTicksInGreen: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('svg.yes'))?.color).toBe('rgb(22, 126, 58)'));
  }
};

export const DrawsCrossesInRed: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('svg.no'))?.color).toBe('rgb(197, 34, 31)'));
  }
};

export const SetsEachSign7PxFromItsText: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('li'))?.columnGap).toBe('7px'));
  }
};

export const CentresEachSignOnItsText: Story = {
  args: shownGoodToKnow(FLORE_GOODTOKNOW).args,
  play: async () => {
    await waitFor(() => expect(styleOfGoodToKnow(listGoodToKnow()?.querySelector('li'))?.alignItems).toBe('center'));
  }
};

const openSheetFacts = (place: SheetPlace): PlaceSheet => ({ status: 'open', place, from: 'search' });

const TICK_FACTS = 'm5 12.5 4.5 4.5L19 7.5';

const CROSS_FACTS = 'M7 7l10 10M17 7 7 17';

const procopeFacts = (tags: readonly (readonly [string, string])[]): SheetPlace => ({
  id: 'procope',
  name: 'Le Procope',
  kind: 'restaurant',
  tags: Object.fromEntries(tags),
  coordinates: { longitude: 2.3388, latitude: 48.8531 }
});

const PROCOPE_FACTS = procopeFacts([
  ['reservation', 'required'],
  ['outdoor_seating', 'yes'],
  ['payment:contactless', 'yes'],
  ['diet:vegetarian', 'yes'],
  ['internet_access', 'wlan'],
  ['internet_access:fee', 'no']
]);

const itemsFacts = (): readonly Element[] => [
  ...(screen.queryByRole('region', { name: 'Good to know' })?.querySelectorAll('li') ?? [])
];

const signOfFacts = (label: string): string | null | undefined =>
  itemsFacts()
    .find(({ textContent }) => textContent.trim() === label)
    ?.querySelector('path')
    ?.getAttribute('d');

const sheetOfFacts = (place: SheetPlace): NonNullable<Story['args']> => ({
  sheet: of(openSheetFacts(place)),
  onClose: (): void => undefined,
  onCopy: (): void => undefined,
  vibrate: (): void => undefined
});

export const AreWhatItsTagsSayInTheirOrder: Story = {
  args: sheetOfFacts(PROCOPE_FACTS),
  play: async () => {
    await waitFor(() =>
      expect(itemsFacts().map(({ textContent }) => textContent.trim())).toEqual([
        'Contactless payment',
        'Outdoor seating',
        'Vegetarian options',
        'Reservation required',
        'Free Wi-Fi'
      ])
    );
  }
};

export const AreLeftOutHeadingIncludedWhenTagsSayNothingOfKind: Story = {
  args: sheetOfFacts(procopeFacts([['cuisine', 'french']])),
  play: () => {
    expect(screen.queryByRole('heading', { name: 'Good to know' })).toBeNull();
  }
};

export const MarkWhatWarnsVisitorWithCross: Story = {
  args: sheetOfFacts(PROCOPE_FACTS),
  play: async () => {
    await waitFor(() => expect(signOfFacts('Reservation required')).toBe(CROSS_FACTS));
  }
};

export const MarkWhatPlaceOffersWithTick: Story = {
  args: sheetOfFacts(PROCOPE_FACTS),
  play: async () => {
    await waitFor(() => expect(signOfFacts('Outdoor seating')).toBe(TICK_FACTS));
  }
};

export const MarkPlaceWithoutReservationWithTick: Story = {
  args: sheetOfFacts(procopeFacts([['reservation', 'no']])),
  play: async () => {
    await waitFor(() => expect(signOfFacts('No reservations')).toBe(TICK_FACTS));
  }
};

const VERSAILLES_SHOWN: SheetPlace = {
  id: 'versailles',
  name: 'Château de Versailles',
  kind: 'monument',
  coordinates: { longitude: 2.120_36, latitude: 48.804_85 }
};

const OUT_OF_AREA_SHOWN =
  'This place is outside the cities covered by our detailed data: only the information of the map is shown.';

const outOfAreaShown: PlaceSheet = { status: 'open', place: VERSAILLES_SHOWN, from: 'link', outOfArea: true };

export const SaysOnlyTheMapIsShownForPlaceOutOfArea: Story = {
  args: renderedShown(outOfAreaShown).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText(OUT_OF_AREA_SHOWN)).toBeVisible());
  }
};

export const SaysItLastForPlaceOutOfArea: Story = {
  args: renderedShown(outOfAreaShown).args,
  play: async () => {
    await waitFor(() => expect(screen.getByText(OUT_OF_AREA_SHOWN).nextElementSibling).toBeNull());
  }
};

export const KeepsNameOfPlaceOutOfArea: Story = {
  args: renderedShown(outOfAreaShown).args,
  play: async () => {
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Château de Versailles' })).toBeVisible());
  }
};

export const ShowsNoFooterToCorrectPlaceOutOfArea: Story = {
  args: renderedShown(outOfAreaShown).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByText('Is something missing or wrong?')).toBeNull());
  }
};

export const SaysNothingOfCoverageForPlaceInsideCity: Story = {
  args: renderedShown(openedShown(LUIGI_SHOWN)).args,
  play: async () => {
    await waitFor(() => expect(screen.queryByText(OUT_OF_AREA_SHOWN)).toBeNull());
  }
};

const SAVE_SAVING = createRawSnippet((place: () => SheetPlace) => ({
  render: (): string => `<button type="button">Save ${place().name}</button>`
}));

const SAVED_SAVING = createRawSnippet((place: () => SheetPlace) => ({
  render: (): string => `<p>${place().name} is in Favourites</p>`
}));

const argsSaving = {
  sheet: of(openedShown(VERT_GALANT_SHOWN)),
  onClose: (): void => undefined,
  onCopy: (): void => undefined,
  vibrate: (): void => undefined,
  save: SAVE_SAVING,
  saved: SAVED_SAVING
};

export const OffersToSavePlacesWithoutPhoneOrWebsite: Story = {
  args: argsSaving,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Save Square du Vert-Galant' })).toBeVisible();
  }
};

export const SaysUnderItsNameWhereThePlaceIsSaved: Story = {
  args: argsSaving,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Square du Vert-Galant' }).closest('section')).toHaveTextContent(
      'Square du Vert-Galant is in Favourites'
    );
  }
};

const REVIEWS_CORRECTING = 'Reviews · 4';

const BUTTONS_CORRECTING = createRawSnippet(() => ({
  render: (): string => `<button type="button">${REVIEWS_CORRECTING}</button>`
}));

const CORRECT_CORRECTING = createRawSnippet(() => ({ render: (): string => '<button type="button">Correct</button>' }));

const FOOTER_CORRECTING = createRawSnippet(() => ({ render: (): string => '<p>Information of November 12.</p>' }));

const argsCorrecting = (sheet: PlaceSheet): NonNullable<Story['args']> => ({
  ...renderedShown(sheet).args,
  buttons: BUTTONS_CORRECTING,
  correct: CORRECT_CORRECTING,
  footer: FOOTER_CORRECTING
});

export const OffersToCorrectThePlaceNextToItsReviews: Story = {
  args: argsCorrecting(openedShown(LUIGI_SHOWN)),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Correct' }).previousElementSibling).toHaveTextContent(REVIEWS_CORRECTING);
  }
};

export const DatesTheInformationAtTheFoot: Story = {
  args: argsCorrecting(openedShown(LUIGI_SHOWN)),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Information of November 12.')).toBeVisible();
  }
};

export const TellsAboutPlaceWithHoursAfterTheFoot: Story = {
  args: argsCorrecting(openSheetAboutText({ ...toldAboutText('told', SHORT_ABOUTTEXT), kind: 'cafe' })),
  play: async ({ canvas }) => {
    const foot = await canvas.findByText('Information of November 12.');
    expect(foot.compareDocumentPosition(canvas.getByText(SHORT_ABOUTTEXT))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  }
};

export const OffersNoCorrectionOutOfAreaWhateverTheReviews: Story = {
  args: argsCorrecting(outOfAreaShown),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Correct' })).toBeNull());
  }
};

export const OffersNothingToCorrectOutOfArea: Story = {
  args: { ...renderedShown(outOfAreaShown).args, correct: CORRECT_CORRECTING },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.sheet-secondary')).toBeNull());
  }
};
