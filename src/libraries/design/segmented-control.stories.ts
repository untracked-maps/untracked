import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import SegmentedControl from './segmented-control.svelte';

const selections: string[] = [];

const meta: Meta<typeof SegmentedControl> = {
  component: SegmentedControl,
  args: {
    legend: 'Mode',
    name: 'mode',
    options: [
      { value: 'walk', label: 'Walk' },
      { value: 'bike', label: 'Bike' }
    ],
    selected: 'walk',
    onSelect: (): undefined => undefined
  }
};

export default meta;

type Story = StoryObj<typeof SegmentedControl>;

export const GroupsItsOptionsUnderItsLegend: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Mode' })).toBeVisible();
  }
};

export const ChecksTheSelectedOption: Story = {
  args: { selected: 'bike' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Bike' })).toBeChecked();
  }
};

export const LeavesTheOtherOptionsUnchecked: Story = {
  args: { selected: 'bike' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Walk' })).not.toBeChecked();
  }
};

export const SetsItsOptionsApartAsPills: Story = {
  args: { look: 'pills' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Bike' }).parentElement).toHaveStyle({ borderTopWidth: '1px' });
  }
};

export const TellsWhichOptionTheVisitorSelects: Story = {
  args: {
    onSelect: (value: string): void => {
      selections.push(value);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Bike' }));
    expect(selections).toEqual(['bike']);
  }
};

export const PutsEveryOptionInOneRadioGroup: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Bike' })).toHaveAttribute('name', 'mode');
  }
};
