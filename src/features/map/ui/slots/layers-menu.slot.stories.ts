import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER } from 'rxjs';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import LayersMenu from './layers-menu.slot.svelte';

const TRANSIT_LINES = /Transit lines/u;

const BIKE_LANES = /Bike lanes/u;

const transitToggles: boolean[] = [];

const bikeToggles: boolean[] = [];

const meta: Meta<typeof LayersMenu> = {
  component: LayersMenu,
  args: {
    basemap: createRawSnippet(() => ({ render: (): string => '<p>Basemap choice</p>' })),
    theme: createRawSnippet(() => ({ render: (): string => '<p>Theme choice</p>' })),
    transitLines: {
      shown: true,
      onToggle: (shown: boolean): void => {
        transitToggles.push(shown);
      }
    },
    bikeLanes: {
      shown: false,
      onToggle: (shown: boolean): void => {
        bikeToggles.push(shown);
      }
    },
    otherOverlays: createRawSnippet(() => ({ render: (): string => '<p>Other overlays</p>' })),
    closable: { onToggle: (): undefined => undefined, closings: NEVER }
  }
};

export default meta;

type Story = StoryObj<typeof LayersMenu>;

export const OpensFromTheMapTypeButton: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByText('Basemap choice')).toBeVisible();
  }
};

export const GroupsTheOverlaysUnderLayers: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByRole('group', { name: 'Layers' })).toBeVisible();
  }
};

export const ListsTheOtherOverlaysUnderLayers: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByText('Other overlays')).toBeVisible();
  }
};

export const TicksAnOverlayShown: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByRole('checkbox', { name: TRANSIT_LINES })).toBeChecked();
  }
};

export const LeavesAnOverlayHiddenUnticked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByRole('checkbox', { name: BIKE_LANES })).not.toBeChecked();
  }
};

export const ShowsAnOverlayOnceTicked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await userEvent.click(await canvas.findByRole('checkbox', { name: BIKE_LANES }));
    expect(bikeToggles.at(-1)).toBe(true);
  }
};

export const HidesAnOverlayOnceUnticked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await userEvent.click(await canvas.findByRole('checkbox', { name: TRANSIT_LINES }));
    expect(transitToggles.at(-1)).toBe(false);
  }
};

export const EndsWithTheThemeChoice: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByText('Theme choice')).toBeVisible();
  }
};
