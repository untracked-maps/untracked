import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import PlusIcon from './plus-icon.svelte';

const meta: Meta<typeof PlusIcon> = {
  component: PlusIcon
};

export default meta;

type Story = StoryObj<typeof PlusIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
