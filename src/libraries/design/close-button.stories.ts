import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import CloseButton from './close-button.svelte';

const presses: string[] = [];

const press = (): void => {
  presses.push('pressed');
};

const meta: Meta<typeof CloseButton> = {
  component: CloseButton
};

export default meta;

type Story = StoryObj<typeof CloseButton>;

export const NamedByItsLabel: Story = {
  args: { label: 'Close the card', onclick: (): undefined => undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close the card' })).toBeVisible();
  }
};

export const DoesItsActionOncePressed: Story = {
  args: {
    label: 'Close the card',
    onclick: press
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close the card' }));
    expect(presses).toEqual(['pressed']);
  }
};

export const ClosesTheElementItControls: Story = {
  args: { label: 'Close', closes: 'about' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close' })).toHaveAttribute('command', 'close');
  }
};

export const NamesTheElementItCloses: Story = {
  args: { label: 'Close', closes: 'about' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close' })).toHaveAttribute('commandfor', 'about');
  }
};

export const SendsNoCommandWhenItActsByItself: Story = {
  args: { label: 'Close', onclick: (): undefined => undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close' })).not.toHaveAttribute('command');
  }
};
