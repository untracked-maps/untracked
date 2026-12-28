import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import MyPlacesSwitch from './my-places-switch.slot.svelte';

const MY_PLACES = { name: 'My places on the map' };

const toggles: boolean[] = [];

const meta: Meta<typeof MyPlacesSwitch> = {
  component: MyPlacesSwitch,
  args: {
    shown: true,
    onToggle: (shown: boolean): void => {
      toggles.push(shown);
    }
  }
};

export default meta;

type Story = StoryObj<typeof MyPlacesSwitch>;

export const OnWhileMyPlacesAreShown: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', MY_PLACES)).toBeChecked();
  }
};

export const OffWhileMyPlacesAreHidden: Story = {
  args: { shown: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', MY_PLACES)).not.toBeChecked();
  }
};

export const HidesMyPlacesWhenSwitchedOff: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('switch', MY_PLACES));
    expect(toggles.at(-1)).toBe(false);
  }
};

export const HidesMyPlacesWhenItsTextIsTouched: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('My places on the map'));
    expect(toggles.at(-1)).toBe(false);
  }
};

export const SendsToTheListsThatNameThePlaces: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', MY_PLACES)).toHaveAccessibleDescription(
      'To go through them one by one, open a list in My places.'
    );
  }
};
