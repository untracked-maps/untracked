import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import Thanks from './thanks.svelte';

const meta: Meta<typeof Thanks> = {
  component: Thanks,
  args: {
    detail: 'Your correction of Café des Lilas shows on this device for 7 days.',
    closes: 'correction-window',
    closeLabel: 'Done'
  }
};

export default meta;

type Story = StoryObj<typeof Thanks>;

export const TellsItsDetail: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Your correction of Café des Lilas shows on this device for 7 days.'
    );
  }
};

export const HidesItsTickFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const ClosesItsWindowOnceRead: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Done' })).toHaveAttribute('commandfor', 'correction-window');
  }
};

export const ShowsWhatIsGainedBeforeItsDetail: Story = {
  args: { children: createRawSnippet(() => ({ render: (): string => '<strong>+3 points</strong>' })) },
  play: ({ canvas }) => {
    expect(canvas.getByText('+3 points').nextElementSibling).toBe(canvas.getByRole('status'));
  }
};
