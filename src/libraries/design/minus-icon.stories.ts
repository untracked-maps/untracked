import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import MinusIcon from './minus-icon.svelte';

const meta: Meta<typeof MinusIcon> = {
  component: MinusIcon
};

export default meta;

type Story = StoryObj<typeof MinusIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
