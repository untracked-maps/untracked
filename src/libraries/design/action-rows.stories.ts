import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import ActionRows from './action-rows.svelte';

const meta: Meta<typeof ActionRows> = {
  component: ActionRows,
  args: { children: createRawSnippet(() => ({ render: (): string => '<li>Restore a backup</li>' })) }
};

export default meta;

type Story = StoryObj<typeof ActionRows>;

export const ListsItsRows: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveTextContent('Restore a backup');
  }
};

export const StartsWithLine: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveStyle({ borderTopWidth: '1px' });
  }
};

export const RoundsItsCornersAsCard: Story = {
  args: { look: 'card' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list')).toHaveStyle({ borderTopLeftRadius: '14px' });
  }
};
