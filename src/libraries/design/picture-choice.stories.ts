import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import PictureChoice from './picture-choice.svelte';

const chosenValues: string[] = [];

const meta: Meta<typeof PictureChoice> = {
  component: PictureChoice,
  args: {
    legend: 'Map type',
    name: 'basemap',
    choices: [
      { value: 'plan', label: 'Plan' },
      { value: 'satellite', label: 'Satellite' }
    ],
    chosen: 'plan',
    onChoose: (): undefined => undefined,
    picture: createRawSnippet((value: () => string) => ({
      render: (): string => `<img alt="" data-picture="${value()}" src="data:," />`
    }))
  }
};

export default meta;

type Story = StoryObj<typeof PictureChoice>;

export const GroupsItsChoicesUnderItsLegend: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Map type' })).toBeVisible();
  }
};

export const ChecksTheChosenValue: Story = {
  args: { chosen: 'satellite' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Satellite' })).toBeChecked();
  }
};

export const LeavesTheOtherChoicesUnchecked: Story = {
  args: { chosen: 'satellite' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Plan' })).not.toBeChecked();
  }
};

export const DrawsThePictureOfEachChoice: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-picture="satellite"]')).not.toBeNull();
  }
};

export const TellsWhichValueTheVisitorChooses: Story = {
  args: {
    onChoose: (value: string): void => {
      chosenValues.push(value);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Satellite' }));
    expect(chosenValues).toEqual(['satellite']);
  }
};

export const PutsEveryChoiceInOneRadioGroup: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Satellite' })).toHaveAttribute('name', 'basemap');
  }
};
