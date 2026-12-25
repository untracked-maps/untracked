import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, userEvent } from 'storybook/test';
import BackLink from './back-link.svelte';

const pressed: string[] = [];

const meta: Meta<typeof BackLink> = {
  component: BackLink,
  args: {
    label: 'Back to My places',
    text: 'My places',
    onclick: (): void => {
      pressed.push('back');
    }
  }
};

export default meta;

type Story = StoryObj<typeof BackLink>;

export const SaysWhereItLeads: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Back to My places' })).toHaveTextContent('My places');
  }
};

export const LeadsBack: Story = {
  play: async ({ canvas }) => {
    pressed.length = 0;
    await userEvent.click(canvas.getByRole('button'));
    expect(pressed).toEqual(['back']);
  }
};

export const PointsBackwards: Story = {
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button'), '::before').content).toContain('‹');
  }
};
