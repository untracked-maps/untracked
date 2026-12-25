import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import { createRawSnippet, type Snippet } from 'svelte';
import MapPage from './map.svelte';

const SLOTS = [
  'search',
  'kinds',
  'notice',
  'placeSheet',
  'spotSheet',
  'districtSheet',
  'languageSuggestion',
  'map',
  'welcome',
  'outage',
  'update',
  'legend',
  'credits',
  'streetView',
  'compass',
  'install',
  'zoom',
  'layersMenu',
  'locate'
] as const;

type Slot = (typeof SLOTS)[number];

const slotted = (name: Slot): Snippet =>
  createRawSnippet(() => ({ render: (): string => `<output data-slot="${name}">${name}</output>` }));

const slots: Readonly<Record<Slot, Snippet>> = {
  search: slotted('search'),
  kinds: slotted('kinds'),
  notice: slotted('notice'),
  placeSheet: slotted('placeSheet'),
  spotSheet: slotted('spotSheet'),
  districtSheet: slotted('districtSheet'),
  languageSuggestion: slotted('languageSuggestion'),
  map: slotted('map'),
  outage: slotted('outage'),
  update: slotted('update'),
  welcome: slotted('welcome'),
  streetView: slotted('streetView'),
  legend: slotted('legend'),
  credits: slotted('credits'),
  compass: slotted('compass'),
  install: slotted('install'),
  layersMenu: slotted('layersMenu'),
  zoom: slotted('zoom'),
  locate: slotted('locate')
};

const slotsIn = (container: Element, selector: string): readonly string[] =>
  [...container.querySelectorAll(`${selector} [data-slot]`)].map((slot) => slot.getAttribute('data-slot') ?? '');

const meta: Meta<typeof MapPage> = {
  component: MapPage,
  args: slots,
  parameters: {
    viewport: { options: { zoomedIn: { name: 'Window zoomed in', styles: { width: '427px', height: '240px' } } } }
  }
};

export default meta;

type Story = StoryObj<typeof MapPage>;

export const NamesTheApp: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Untracked Maps');
  }
};

export const ReadsItsSlotsFromTheSearchToTheLocateButton: Story = {
  play: ({ canvasElement }) => {
    expect([...canvasElement.querySelectorAll('[data-slot]')].map((slot) => slot.getAttribute('data-slot'))).toEqual(SLOTS);
  }
};

export const KeepsTheSearchAndTheSheetsAtTheTop: Story = {
  play: ({ canvasElement }) => {
    expect(slotsIn(canvasElement, '[data-sheet-top]')).toEqual([
      'search',
      'kinds',
      'notice',
      'placeSheet',
      'spotSheet',
      'districtSheet',
      'languageSuggestion'
    ]);
  }
};

export const PutsTheNoticesUnderTheKinds: Story = {
  play: ({ canvasElement }) => {
    expect(slotsIn(canvasElement, '[data-notice-under]')).toEqual(['kinds']);
  }
};

export const StacksTheControlsOverTheSheets: Story = {
  play: ({ canvasElement }) => {
    expect(slotsIn(canvasElement, '[data-sheet-stack]')).toEqual(['compass', 'install', 'zoom', 'layersMenu', 'locate']);
  }
};

const wide = (name: Slot): Snippet =>
  createRawSnippet(() => ({
    render: (): string =>
      `<output data-slot="${name}" style="display: block; inline-size: min(100rem, 100%)"><span style="white-space: nowrap">${'Wide '.repeat(200)}</span></output>`
  }));

export const KeepsTheKindsWithinNarrowPhoneScreen: Story = {
  args: { kinds: wide('kinds') },
  globals: { viewport: { value: 'narrowPhone' } },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-slot="kinds"]')?.getBoundingClientRect().right).toBeLessThanOrEqual(
        document.documentElement.clientWidth
      )
    );
  }
};

const card = createRawSnippet(() => ({ render: (): string => '<section data-offers-install>Welcome</section>' }));

export const LeavesTheInstallationToTheCardThatOffersIt: Story = {
  args: { welcome: card },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('install')).not.toBeVisible();
  }
};

export const KeepsTheButtonToInstallBesideAnotherCard: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('install')).toBeVisible();
  }
};

const guiding: Partial<Record<Slot, Snippet>> = {
  search: createRawSnippet(() => ({ render: (): string => '<section data-guiding>Guidance</section>' }))
};

const EDGE = 12;

const WIDE_EDGE = 16;

const GAP = 8;

const BAR_WIDTH = 400;

const boxAround = (container: Element, name: Slot): DOMRect | undefined =>
  container.querySelector(`[data-slot="${name}"]`)?.parentElement?.getBoundingClientRect();

const roomUnder = (box: DOMRect | undefined): number => innerHeight - (box?.bottom ?? innerHeight);

export const WritesTheNoticesAboveTheCreditsDuringTheGuidance: Story = {
  args: guiding,
  play: async ({ canvasElement }) => {
    const credits = boxAround(canvasElement, 'credits')?.height ?? 0;
    await waitFor(() => expect(roomUnder(boxAround(canvasElement, 'notice'))).toBeGreaterThanOrEqual(EDGE + credits + GAP));
  }
};

export const WritesTheNoticesBesideTheBarOfTheGuidanceOnPhoneOnItsSide: Story = {
  args: guiding,
  globals: { viewport: { value: 'sidewaysPhone' } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(boxAround(canvasElement, 'notice')?.left).toBeCloseTo(WIDE_EDGE + BAR_WIDTH + GAP * 2, 0));
  }
};

export const ProposesTheOtherLanguageBesideTheSheetOnLargeScreen: Story = {
  args: {
    placeSheet: createRawSnippet(() => ({ render: (): string => '<p data-slot="placeSheet" data-sheet-open>Place</p>' }))
  },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(boxAround(canvasElement, 'languageSuggestion')?.left).toBeGreaterThan(
        canvasElement.querySelector('[data-sheet-open]')?.getBoundingClientRect().right ?? 0
      )
    );
  }
};

export const NamesItsTabAfterItself: Story = {
  play: async () => {
    await waitFor(() => expect(document.title).toBe('Untracked Maps'));
  }
};

const message: Partial<Record<Slot, Snippet>> = {
  notice: createRawSnippet(() => ({ render: (): string => '<p data-slot="notice" data-notice-shown>No connection</p>' }))
};

export const GivesTheRoomOfTheLegendToTheNoticeOnLowScreen: Story = {
  args: message,
  globals: { viewport: { value: 'sidewaysSmallPhone' } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('legend')).not.toBeVisible());
  }
};

export const KeepsTheLegendUnderTheNoticeOnTallScreen: Story = {
  args: message,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('legend')).toBeVisible();
  }
};

export const WritesTheNoticesWholeOverTheResultsOnLowScreen: Story = {
  args: {
    search: createRawSnippet(() => ({ render: (): string => `<p data-list-open>${'Result<br>'.repeat(30)}</p>` }))
  },
  globals: { viewport: { value: 'sidewaysSmallPhone' } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(roomUnder(boxAround(canvasElement, 'notice'))).toBeCloseTo(EDGE, 0));
  }
};

const block = (name: Slot, width: string): Snippet =>
  createRawSnippet(() => ({
    render: (): string => `<div data-slot="${name}" style="inline-size: ${width}; block-size: 3rem">${name}</div>`
  }));

const boxOf = (container: Element, name: Slot): DOMRect =>
  container.querySelector(`[data-slot="${name}"]`)?.getBoundingClientRect() ?? new DOMRect();

export const KeepsTheLegendClearOfTheCreditsOnNarrowScreen: Story = {
  args: { legend: block('legend', '20.5rem'), credits: block('credits', '20.5rem'), locate: block('locate', '3rem') },
  globals: { viewport: { value: 'narrowScreen' } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(boxOf(canvasElement, 'legend').bottom).toBeLessThanOrEqual(boxOf(canvasElement, 'credits').top));
  }
};

export const PutsTheControlsOnOneLineInWindowZoomedIn: Story = {
  globals: { viewport: { value: 'zoomedIn' } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(boxOf(canvasElement, 'layersMenu').top).toBe(boxOf(canvasElement, 'locate').top));
  }
};
