import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import Checkbox from './checkbox.svelte';

const toggles: boolean[] = [];

const meta: Meta<typeof Checkbox> = {
  component: Checkbox,
  args: { label: 'Transit lines', checked: false, onToggle: (): undefined => undefined }
};

export default meta;

type Story = StoryObj<typeof Checkbox>;

export const NamedByItsLabel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Transit lines' })).toBeVisible();
  }
};

export const CheckedWhenAskedTo: Story = {
  args: { checked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toBeChecked();
  }
};

export const DescribedByItsHint: Story = {
  args: { hint: 'Île-de-France only' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toHaveAccessibleDescription('Île-de-France only');
  }
};

export const NoDescriptionWithoutHint: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).not.toHaveAttribute('aria-describedby');
  }
};

export const TellsWhenTheVisitorChecksIt: Story = {
  args: {
    onToggle: (checked: boolean): void => {
      toggles.push(checked);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox'));
    expect(toggles).toEqual([true]);
  }
};

export const ShowsNoHintWithoutOne: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('small')).toBeNull();
  }
};
