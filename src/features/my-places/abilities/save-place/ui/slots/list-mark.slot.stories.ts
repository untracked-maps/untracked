import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import ListMark from './list-mark.slot.svelte';

const meta: Meta<typeof ListMark> = {
  component: ListMark,
  args: { icon: 'utensils', colour: '#E0862F' }
};

export default meta;

type Story = StoryObj<typeof meta>;

export const ShowsThePictogramOfTheList: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('svg path')).not.toBeNull());
  }
};
