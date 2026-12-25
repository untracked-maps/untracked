import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import IconChoice from './icon-choice.svelte';

const picked: string[] = [];

const meta: Meta<typeof IconChoice> = {
  component: IconChoice,
  args: {
    legend: 'Icon',
    name: 'icon',
    choices: [
      { value: 'sport', label: 'Sport' },
      { value: 'nature', label: 'Nature' }
    ],
    chosen: 'sport',
    onChoose: (): undefined => undefined,
    icon: createRawSnippet((value: () => string) => ({
      render: (): string => `<svg aria-hidden="true" class="${value()}"></svg>`
    }))
  }
};

export default meta;

type Story = StoryObj<typeof IconChoice>;

export const GroupsItsIconsUnderItsLegend: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Icon' })).toBeVisible();
  }
};

export const NamesEachIconWithoutShowingItsName: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nature')).toHaveStyle({ clipPath: 'inset(50%)' });
  }
};

export const ChecksTheChosenIcon: Story = {
  args: { chosen: 'nature' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Nature' })).toBeChecked();
  }
};

export const LeavesTheOtherIconsUnchecked: Story = {
  args: { chosen: 'nature' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Sport' })).not.toBeChecked();
  }
};

export const DrawsEachIcon: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('svg')).toHaveLength(2);
  }
};

export const TellsWhichIconTheVisitorChooses: Story = {
  args: {
    onChoose: (value: string): void => {
      picked.push(value);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Nature' }));
    expect(picked).toEqual(['nature']);
  }
};

export const PutsEveryIconInOneRadioGroup: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Nature' })).toHaveAttribute('name', 'icon');
  }
};

export const OutlinesTheIconTheKeyboardReachesLikeEveryButton: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByText('Sport').closest('label')).toHaveStyle({ outlineWidth: '3px', outlineOffset: '2px' });
  }
};

export const RingsTheChosenIcon: Story = {
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByText('Sport').closest('label') ?? document.body).boxShadow).toContain('5px');
  }
};
