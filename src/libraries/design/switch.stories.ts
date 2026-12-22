import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import Switch from './switch.svelte';

const switches: boolean[] = [];

const meta: Meta<typeof Switch> = {
  component: Switch,
  args: { label: 'My places on the map', on: false, onSwitch: (): undefined => undefined }
};

export default meta;

type Story = StoryObj<typeof Switch>;

export const NamedByItsLabel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'My places on the map' })).toBeVisible();
  }
};

export const OnWhenAskedTo: Story = {
  args: { on: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toBeChecked();
  }
};

export const TakesTheAccentColourOnceOn: Story = {
  args: { on: true },
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('switch')).backgroundColor).toBe('rgb(42, 91, 215)');
  }
};

export const TellsWhenTheVisitorSwitchesIt: Story = {
  args: {
    onSwitch: (on: boolean): void => {
      switches.push(on);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch'));
    expect(switches).toEqual([true]);
  }
};
