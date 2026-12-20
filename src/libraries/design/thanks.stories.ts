import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, within } from 'storybook/test';
import Thanks from './thanks.svelte';

const meta: Meta<typeof Thanks> = {
  component: Thanks,
  args: { title: 'Thank you!', detail: 'Your correction of Café des Lilas shows on this device for 7 days.' }
};

export default meta;

type Story = StoryObj<typeof Thanks>;

export const TellsItsDetail: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent(
      'Your correction of Café des Lilas shows on this device for 7 days.'
    );
  }
};

export const HidesItsTickFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};
