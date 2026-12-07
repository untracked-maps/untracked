import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent } from 'storybook/test';
import DirectionsButton from './directions-button.slot.svelte';

const meta: Meta<typeof DirectionsButton> = {
  component: DirectionsButton,
  args: { onOpen: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof DirectionsButton>;

export const IsNamedDirections: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Directions' })).toBeVisible();
  }
};

const opened: string[] = [];

export const OpensTheDirections: Story = {
  args: {
    onOpen: (): void => {
      opened.push('opened');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Directions' }));
    expect(opened).toEqual(['opened']);
  }
};
