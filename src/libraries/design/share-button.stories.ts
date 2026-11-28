import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import ShareButton from './share-button.svelte';

const presses: string[] = [];

const press = (): void => {
  presses.push('pressed');
};

const meta: Meta<typeof ShareButton> = {
  component: ShareButton,
  args: { label: 'Share', onclick: (): undefined => undefined }
};

export default meta;

type Story = StoryObj<typeof ShareButton>;

export const DoesItsActionOncePressed: Story = {
  args: {
    onclick: press
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Share' }));
    expect(presses).toEqual(['pressed']);
  }
};

export const RoundButtonOf32Pixels: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: 'Share' }).getBoundingClientRect().width).toBe(32);
  }
};

export const NamedByItsLabel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Share' })).toBeVisible();
  }
};
