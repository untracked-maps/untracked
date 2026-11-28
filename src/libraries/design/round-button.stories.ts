import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import RoundButton from './round-button.svelte';

const meta: Meta<typeof RoundButton> = {
  component: RoundButton,
  args: { label: 'Close', children: createRawSnippet(() => ({ render: (): string => '<span>×</span>' })) }
};

export default meta;

type Story = StoryObj<typeof RoundButton>;

export const NamedByItsLabel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close' })).toBeVisible();
  }
};

export const DiscOf32Pixels: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: 'Close' }).getBoundingClientRect().height).toBe(32);
  }
};
