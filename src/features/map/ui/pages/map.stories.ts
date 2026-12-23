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
  'streetView',
  'outage',
  'update',
  'legend',
  'credits',
  'compass',
  'install',
  'layersMenu',
  'zoom',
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
  args: slots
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
    expect(slotsIn(canvasElement, '[data-sheet-stack]')).toEqual(['compass', 'install', 'layersMenu', 'zoom', 'locate']);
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
