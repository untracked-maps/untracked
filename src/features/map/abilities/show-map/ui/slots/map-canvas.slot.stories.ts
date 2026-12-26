import type { Meta, StoryObj } from '@storybook/sveltekit';
import { GPUInitializationError, type Map as MapLibreMap, type StyleSpecification } from 'maplibre-gl';
import { Observable, of } from 'rxjs';
import { expect } from 'storybook/test';
import MapCanvas from './map-canvas.slot.svelte';

const BASEMAP: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': '#f4efe1' } }]
};

const meta: Meta<typeof MapCanvas> = {
  component: MapCanvas,
  args: { scene: of({ basemap: BASEMAP, view: { center: { longitude: 2.3522, latitude: 48.8566 }, zoom: 13 } }) }
};

export default meta;

type Story = StoryObj<typeof MapCanvas>;

const drawnNote = (): HTMLElement => Object.assign(document.createElement('output'), { textContent: 'Drawn by an overlay' });

const noteOverlay = (map: MapLibreMap): Observable<never> =>
  new Observable(() => {
    map.getContainer().append(drawnNote());
  });

export const NamesTheRegionOfTheMapAfterItsLabel: Story = {
  args: { label: 'Carte' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('region', { name: 'Carte' })).toBeVisible();
  }
};

export const LetsOverlaysDrawOnTheMap: Story = {
  args: { label: 'Map', overlays: [noteOverlay] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Drawn by an overlay')).toBeVisible();
  }
};

const inPageShorterThanTheScreen = (page: HTMLElement): (() => void) => {
  page.setAttribute('style', 'position: relative; block-size: 50vh');
  return () => page.removeAttribute('style');
};

export const ReachesTheBottomOfTheScreenWhereThePageIsShorter: Story = {
  args: { label: 'Carte' },
  beforeEach: ({ canvasElement }) => inPageShorterThanTheScreen(canvasElement),
  play: async ({ canvas }) => {
    const map = await canvas.findByRole('region', { name: 'Carte' });

    expect(map.getBoundingClientRect().bottom).toBe(innerHeight);
  }
};

export const ExplainsWhyTheMapIsMissingWhereTheBrowserCannotDrawIt: Story = {
  args: {
    label: 'Map',
    drawMap: () => {
      throw new GPUInitializationError({}, null);
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('This browser cannot show the map.');
  }
};
