import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import type { Basemap } from '../../domain/choose-basemap';
import BasemapSwitcher from './basemap-switcher.slot.svelte';

const meta: Meta<typeof BasemapSwitcher> = {
  component: BasemapSwitcher,
  args: { basemap: of<Basemap>('plan'), onChoose: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof BasemapSwitcher>;

const chosen: Basemap[] = [];

export const GroupsTheBasemapsUnderTheMapType: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Map type' })).toBeVisible();
  }
};

export const ChecksTheChosenBasemap: Story = {
  args: { basemap: of<Basemap>('satellite') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Satellite' })).toBeChecked();
  }
};

export const LeavesThePlanUncheckedOnceTheSatelliteViewIsChosen: Story = {
  args: { basemap: of<Basemap>('satellite') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Plan' })).not.toBeChecked();
  }
};

export const DrawsTheThumbnailOfEachBasemap: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.thumbnail.satellite')).not.toBeNull();
  }
};

export const TellsWhichBasemapTheVisitorChooses: Story = {
  args: {
    onChoose: (basemap: Basemap): void => {
      chosen.push(basemap);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Satellite' }));
    expect(chosen).toEqual(['satellite']);
  }
};
