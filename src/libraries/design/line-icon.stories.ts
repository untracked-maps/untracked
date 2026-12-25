import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LineIcon from './line-icon.svelte';

const meta: Meta<typeof LineIcon> = {
  component: LineIcon,
  args: { drawing: 'check' }
};

export default meta;

type Story = StoryObj<typeof LineIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const DrawsWhatIsAsked: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('path')).toHaveAttribute('d', 'm5 12.5 4.5 4.5L19 7.5');
  }
};
