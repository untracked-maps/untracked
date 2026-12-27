import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, firstValueFrom, of, Subject } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { addressLine } from '#libraries/postal-address/address-line.presenter';
import type { Coordinates, InspectedSpot } from '../../domain/inspect-point';
import type { SavableSpot } from '../../domain/savable-spot';
import SpotCard from './spot-card.slot.svelte';

const LOUVRE: Coordinates = { longitude: 2.337_64, latitude: 48.860_61 };

const RIVOLI: InspectedSpot = {
  kind: 'address',
  spot: LOUVRE,
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' }
};

const NOTE_AT_THE_LOUVRE = 'https://www.openstreetmap.org/note/new#map=19/48.86061/2.33764';

const MISSING_OR_WRONG =
  /^Information of 13 November\. Is something missing or wrong\? Report it on OpenStreetMap ↗, the free map we use\./u;

const followed = new BehaviorSubject<InspectedSpot>(RIVOLI);

const closedByButton: string[] = [];

const closedWhenAsked: string[] = [];

const askedToClose = new Subject<void>();

const keptOpen: string[] = [];

const askedWithoutSpot = new Subject<void>();

const RENNES: InspectedSpot = {
  kind: 'address',
  spot: { longitude: 2.327_42, latitude: 48.847_81 },
  address: { houseNumber: '57', street: 'Rue de Rennes', postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' }
};

type Copies = { readonly copied: string[]; readonly args: NonNullable<Story['args']> };

const copiesOf = (): Copies => {
  const copied: string[] = [];
  return {
    copied,
    args: {
      onCopy: (text: string): void => {
        copied.push(text);
      },
      vibrate: (milliseconds: number): void => {
        copied.push(`vibrated ${milliseconds} ms`);
      }
    }
  };
};

const pointerDown = (): PointerEvent =>
  new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10, pointerId: 1, isPrimary: true });

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

type Pressing = { readonly canvas: { readonly findByText: (text: string) => Promise<HTMLElement> } };

const longPressed = async (text: string, { canvas }: Pressing): Promise<void> => {
  (await canvas.findByText(text)).dispatchEvent(pointerDown());
  await pause(600);
};

const copiedFromTheStreet = copiesOf();

const copiedFromTheLocality = copiesOf();

const vibratedFirst = copiesOf();

const nothingCopied = copiesOf();

const PALAIS_ROYAL: Coordinates = { longitude: 2.3371, latitude: 48.8635 };

const shared: unknown[] = [];

const RIVOLI_INSHEET: InspectedSpot = {
  kind: 'address',
  spot: { longitude: 2.337_64, latitude: 48.860_61 },
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' }
};

const RENNES_INSHEET: InspectedSpot = {
  kind: 'address',
  spot: { longitude: 2.329, latitude: 48.851 },
  address: { houseNumber: '57', street: 'Rue de Rennes', postalCode: '75006', addressLocality: 'Paris', addressCountry: 'FR' }
};

const sheet = (): HTMLElement | null => document.querySelector<HTMLElement>('.sheet');

const scroller = (): Element => document.querySelector('.scroller') ?? document.body;

const report = (): Element => document.querySelector('a[rel="external"]') ?? document.body;

const fingerAt = (type: string, heights: readonly number[]): boolean =>
  scroller().dispatchEvent(
    new TouchEvent(type, {
      bubbles: true,
      touches: heights.map((clientY) => new Touch({ identifier: 0, target: scroller(), clientX: 100, clientY }))
    })
  );

const swipeDown = (by: number): boolean =>
  fingerAt('touchstart', [700]) && fingerAt('touchmove', [700 + by]) && fingerAt('touchend', []);

const peeks = (): boolean =>
  (sheet()?.getBoundingClientRect().height ?? 0) ===
  report().getBoundingClientRect().top - (sheet()?.getBoundingClientRect().top ?? 0) - 6;

const whole = (): boolean => sheet()?.getBoundingClientRect().height === scroller().scrollHeight;

const settled = async (): Promise<void> => {
  await waitFor(() => {
    if (!whole()) {
      throw new Error('The sheet is not open whole yet.');
    }
  });
};

const another = new BehaviorSubject<InspectedSpot>(RIVOLI_INSHEET);

const closes: string[] = [];

const toldHeights: number[] = [];

const meta: Meta<typeof SpotCard> = {
  component: SpotCard,
  args: {
    spot: of(RIVOLI),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined,
    dateModified: '2026-11-13',
    locale: 'en-GB'
  }
};

export default meta;

type Story = StoryObj<typeof SpotCard>;

const COPYING_STORY: Story = {
  args: { onClose: (): void => undefined, spot: of(RENNES) }
};

const copying = (story: Story): Story => ({
  ...COPYING_STORY,
  ...story,
  args: { ...COPYING_STORY.args, ...story.args }
});

const SHARING_STORY: Story = {
  args: {
    vibrate: (): void => undefined,
    dateModified: '2026-11-13',
    onCopy: (): void => undefined,
    onClose: (): void => undefined,
    onShare: (): void => undefined,
    spot: of({
      kind: 'address',
      address: { addressCountry: 'FR', addressLocality: 'Paris', postalCode: '75001', street: 'Rue de Rivoli' },
      spot: PALAIS_ROYAL
    })
  }
};

const sharing = (story: Story): Story => ({
  ...SHARING_STORY,
  ...story,
  args: { ...SHARING_STORY.args, ...story.args }
});

const INSHEET_STORY: Story = {
  args: {
    spot: new BehaviorSubject<InspectedSpot>(RIVOLI_INSHEET),
    onClose: (): void => undefined,
    onCopy: (): void => undefined,
    vibrate: (): void => undefined,
    dateModified: '2026-11-13',
    locale: 'en-GB'
  },
  parameters: { layout: 'fullscreen' },
  beforeEach: async () => {
    await page.viewport(390, 844);
  }
};

const inSheet = (story: Story): Story => ({
  ...INSHEET_STORY,
  ...story,
  args: { ...INSHEET_STORY.args, ...story.args }
});

export const IsRegionNamedByTheStreetOfTheSpot: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('region', { name: 'Rue de Rivoli' })).toBeVisible());
  }
};

export const ClosesFromTheSamePlaceAsThePlacesDoOnPhone: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: 'Close the card' });
    await waitFor(() => {
      const { top, right } = button.getBoundingClientRect();
      const around = button.closest('[data-sheet-open]')?.getBoundingClientRect() ?? new DOMRect();
      expect([top - around.top, around.right - right]).toEqual([14, 14]);
    });
  }
};

export const GivesTheRestOfTheAddress: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('75001 Paris')).toBeVisible());
  }
};

export const ShowsNothingWhileNoSpotIsInspected: Story = {
  args: { spot: of<InspectedSpot>({ kind: 'none' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('region')).toBeNull();
  }
};

export const FollowsTheSpotInspected: Story = {
  args: { spot: followed },
  play: async ({ canvas }) => {
    followed.next({ kind: 'no-address', spot: LOUVRE });
    await waitFor(() => expect(canvas.getByRole('region', { name: 'Selected spot' })).toBeVisible());
  }
};

export const AnnouncesTheSpotInspected: Story = {
  play: async ({ canvas }) => {
    expect((await canvas.findAllByRole('region')).at(-1)?.closest('.spot')).toHaveAttribute('aria-live', 'polite');
  }
};

export const ReportsMistakeWithNoteOnOpenStreetMapAtTheSpot: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('link', { name: 'Report' })).toHaveAttribute('href', NOTE_AT_THE_LOUVRE);
  }
};

export const LeavesTheSiteToReportMistake: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('link', { name: 'Report' })).toHaveAttribute('rel', 'external');
  }
};

export const AsksTheVisitorToReportWhatIsMissingOrWrong: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('link', { name: 'Report it on OpenStreetMap ↗' }).closest('p')).toHaveTextContent(MISSING_OR_WRONG);
  }
};

export const LinksTheRequestToNoteOnOpenStreetMapAtTheSpot: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('link', { name: 'Report it on OpenStreetMap ↗' })).toHaveAttribute('href', NOTE_AT_THE_LOUVRE);
  }
};

export const LeavesTheSiteFromTheRequestToo: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('link', { name: 'Report it on OpenStreetMap ↗' })).toHaveAttribute('rel', 'external');
  }
};

export const ClosesWithItsCloseButton: Story = {
  args: {
    onClose: (): void => {
      closedByButton.push('closed');
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close the card' }));
    expect(closedByButton).toEqual(['closed']);
  }
};

export const ClosesWhenAskedTo: Story = {
  args: {
    onClose: (): void => {
      closedWhenAsked.push('closed');
    },
    closings: askedToClose
  },
  play: () => {
    askedToClose.next();
    expect(closedWhenAsked).toEqual(['closed']);
  }
};

export const IsNotClosedWhenAskedToWhileNoSpotIsInspected: Story = {
  args: {
    spot: of<InspectedSpot>({ kind: 'none' }),
    onClose: (): void => {
      keptOpen.push('closed');
    },
    closings: askedWithoutSpot
  },
  play: () => {
    askedWithoutSpot.next();
    expect(keptOpen).toEqual([]);
  }
};

export const SharingIsNotOfferedWhenThePageCannotShare: Story = {
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button', { name: 'Share' })).toBeNull();
  }
};

export const LongPressCopiesTheWholeAddress: Story = copying({
  args: copiedFromTheStreet.args,
  play: async (context) => {
    await longPressed('57 Rue de Rennes', context);
    expect(copiedFromTheStreet.copied).toContain('57 Rue de Rennes, 75006 Paris');
  }
});

export const LongPressCopiesItFromTheLineUnderTheStreetToo: Story = copying({
  args: copiedFromTheLocality.args,
  play: async (context) => {
    await longPressed('75006 Paris', context);
    expect(copiedFromTheLocality.copied).toContain('57 Rue de Rennes, 75006 Paris');
  }
});

export const LongPressVibratesFirstWhereTheDeviceAllowsIt: Story = copying({
  args: vibratedFirst.args,
  play: async (context) => {
    await longPressed('57 Rue de Rennes', context);
    expect(vibratedFirst.copied).toEqual(['vibrated 10 ms', '57 Rue de Rennes, 75006 Paris']);
  }
});

export const LongPressCopiesNothingOnSpotWithoutAddress: Story = copying({
  args: { ...nothingCopied.args, spot: of<InspectedSpot>({ kind: 'no-address', spot: RENNES.spot }) },
  play: async (context) => {
    await longPressed('Selected spot', context);
    expect(nothingCopied.copied).toEqual([]);
  }
});

export const SharingIsOfferedByButtonNamedShare: Story = sharing({
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Share' })).toBeVisible());
  }
});

export const SharingSharesTheTitleAndThePositionOfTheSpot: Story = sharing({
  args: {
    onShare: (spot: unknown): void => {
      shared.push(spot);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole('region', { name: 'Rue de Rivoli' });
    await userEvent.click(canvas.getByRole('button', { name: 'Share' }));
    expect(shared).toEqual([{ title: 'Rue de Rivoli', at: PALAIS_ROYAL }]);
  }
});

export const SharingStandsLevelWithTheCloseButtonOnTheOtherSide: Story = sharing({
  play: async ({ canvas }) => {
    const card = (await canvas.findByRole('region', { name: 'Rue de Rivoli' })).getBoundingClientRect();
    const share = canvas.getByRole('button', { name: 'Share' }).getBoundingClientRect();
    const close = canvas.getByRole('button', { name: 'Close the card' }).getBoundingClientRect();
    expect([share.top, share.left - card.left]).toEqual([close.top, card.right - close.right]);
  }
});

export const IsSheetFixedAlongTheBottomOfTheScreen: Story = inSheet({
  play: async () => {
    await settled();
    expect(sheet()).toHaveStyle({ position: 'fixed' });
  }
});

export const OpensWithAllItHasToSay: Story = inSheet({
  play: async () => {
    await settled();
    expect(whole()).toBe(true);
  }
});

export const PeeksDownToJustAboveItsActionsOnceFlickedDown: Story = inSheet({
  play: async () => {
    await settled();
    swipeDown(20);
    await waitFor(() => expect(peeks()).toBe(true));
  }
});

export const OpensWholeAgainForAnotherSpot: Story = inSheet({
  args: { spot: another },
  play: async () => {
    await settled();
    swipeDown(20);
    another.next(RENNES_INSHEET);
    await waitFor(() => expect(whole()).toBe(true));
  }
});

export const ClosesOnceSwipedDownFromItsPeek: Story = inSheet({
  args: {
    onClose: (): void => {
      closes.push('closed');
    }
  },
  play: async () => {
    await settled();
    swipeDown(20);
    await waitFor(() => {
      if (!peeks()) {
        throw new Error('The sheet does not peek yet.');
      }
    });
    swipeDown(20);
    await waitFor(() => expect(closes).toEqual(['closed']));
  }
});

export const CanBeEnlargedWithTheGrip: Story = inSheet({
  play: async ({ canvas }) => {
    await settled();
    swipeDown(20);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Enlarge the sheet' })).toBeVisible());
  }
});

export const CanBeReducedOnceItFillsSmallScreen: Story = inSheet({
  play: async ({ canvas }) => {
    await settled();
    await page.viewport(390, 400);
    await page.getByRole('button', { name: 'Enlarge the sheet' }).click();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Reduce the sheet' })).toBeVisible(), { timeout: 4000 });
  }
});

export const TellsTheHeightOfItsSheet: Story = inSheet({
  args: {
    onSheetHeight: (height: number): void => {
      toldHeights.push(height);
    }
  },
  play: async () => {
    await settled();
    expect(toldHeights.at(-1)).toBe(scroller().scrollHeight);
  }
});

export const IsNotDrawnAsCardInsideTheSheet: Story = inSheet({
  play: async ({ canvas }) => {
    await settled();
    expect(canvas.getAllByRole('region').at(-1)?.querySelector('.floating')).toHaveStyle({
      boxShadow: 'none',
      paddingTop: '0px'
    });
  }
});

export const TakesTheWholeWidthOfTheScreen: Story = inSheet({
  play: async ({ canvas }) => {
    await settled();
    expect(canvas.getAllByRole('region').at(-1)).toHaveStyle({ inlineSize: '390px' });
  }
});

const OUT_OF_AREA = /^This place is outside the cities covered by our detailed data/u;

export const TitlesSharedPosition: Story = {
  args: { spot: of<InspectedSpot>({ kind: 'no-address', spot: LOUVRE, shared: { name: 'Chez Gladines', outside: false } }) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'Shared position' })).toBeVisible());
  }
};

export const SaysSharedPositionFarAwayIsOutOfTheCitiesCovered: Story = {
  args: { spot: of<InspectedSpot>({ kind: 'no-address', spot: LOUVRE, shared: { name: 'Place Bellecour', outside: true } }) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText(OUT_OF_AREA)).toBeVisible());
  }
};

export const DoesNotSayInspectedSpotIsOutOfTheCitiesCovered: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'Rue de Rivoli' });
    expect(canvas.queryByText(OUT_OF_AREA)).toBeNull();
  }
};

export const OffersTheDirectionsToTheSpotByItsTitle: Story = {
  loaders: [(): Promise<unknown> => firstValueFrom(addressLine)],
  args: {
    spot: of(RIVOLI),
    directions: createRawSnippet((destination: () => { readonly name: string; readonly coordinates: Coordinates }) => ({
      render: (): string => `<button type="button">To ${destination().name} at ${destination().coordinates.latitude}</button>`
    }))
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'To Rue de Rivoli at 48.86061' })).toBeVisible();
  }
};

export const HiddenWhileTheDirectionsCoverIt: Story = {
  args: { covered: true },
  play: async () => {
    await waitFor(() => expect(sheet()).toBeInTheDocument());
    expect(sheet()).not.toBeVisible();
  }
};

const DIRECTIONS = 'Directions';

const SAVE = /^Save/u;

const DIRECTIONS_SAVING = createRawSnippet(() => ({
  render: (): string => `<button type="button">${DIRECTIONS}</button>`
}));

const SAVE_SAVING = createRawSnippet((place: () => SavableSpot) => ({
  render: (): string => `<button type="button">Save ${place().name}</button>`
}));

const SAVED_SAVING = createRawSnippet((place: () => SavableSpot) => ({
  render: (): string => `<p>${place().name} is in Favourites</p>`
}));

const ARGS_SAVING = { directions: DIRECTIONS_SAVING, save: SAVE_SAVING, saved: SAVED_SAVING };

export const OffersToSaveTheAddress: Story = {
  args: ARGS_SAVING,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Save Rue de Rivoli' })).toBeVisible();
  }
};

export const SaysUnderItsTitleWhereTheAddressIsSaved: Story = {
  args: ARGS_SAVING,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Rue de Rivoli is in Favourites')).toBeVisible();
  }
};

export const DoesNotOfferToSaveSpotWhoseAddressIsLookedFor: Story = {
  args: { ...ARGS_SAVING, spot: of<InspectedSpot>({ kind: 'looking', spot: LOUVRE }) },
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: DIRECTIONS });
    expect(canvas.queryByRole('button', { name: SAVE })).toBeNull();
  }
};

export const DrawsTheButtonsSideBySide: Story = {
  args: ARGS_SAVING,
  play: async ({ canvas }) => {
    const save = (await canvas.findByRole('button', { name: 'Save Rue de Rivoli' })).getBoundingClientRect();
    expect(canvas.getByRole('button', { name: DIRECTIONS }).getBoundingClientRect().top).toBe(save.top);
  }
};
