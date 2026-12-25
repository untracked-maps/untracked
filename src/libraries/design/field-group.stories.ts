import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, within } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import FieldGroup from './field-group.svelte';

const meta: Meta<typeof FieldGroup> = {
  component: FieldGroup,
  args: {
    legend: 'Layers',
    children: createRawSnippet(() => ({ render: (): string => '<input type="checkbox" aria-label="Transit lines" />' }))
  }
};

export default meta;

type Story = StoryObj<typeof FieldGroup>;

export const GroupsItsFieldsUnderItsLegend: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Layers' })).toBeVisible();
  }
};

export const HoldsItsFields: Story = {
  play: async ({ canvas }) => {
    await expect(within(canvas.getByRole('group')).getByRole('checkbox', { name: 'Transit lines' })).toBeVisible();
  }
};

export const LaysItsLabelOutWithItsFieldsInEveryBrowser: Story = {
  args: { layout: 'row' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Layers')).toHaveStyle({ float: 'none' });
  }
};
