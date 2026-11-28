import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import Button from './button.svelte';

const presses: string[] = [];

const press = (): void => {
  presses.push('pressed');
};

const meta: Meta<typeof Button> = {
  component: Button,
  args: {
    children: createRawSnippet(() => ({ render: (): string => '<span>Dismiss</span>' })),
    onclick: (): undefined => undefined
  }
};

export default meta;

type Story = StoryObj<typeof Button>;

export const NamedByItsContent: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Dismiss' })).toBeVisible();
  }
};

export const StandsOutSoftlyByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ backgroundColor: 'rgb(245, 248, 255)' });
  }
};

export const StandsOutStronglyWhenItIsTheMainAction: Story = {
  args: { tone: 'strong' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ backgroundColor: 'rgb(42, 91, 215)' });
  }
};

export const WaitsUnavailableUntilItCanAnswer: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Dismiss' })).toBeDisabled();
  }
};

export const DoesItsActionOncePressed: Story = {
  args: {
    onclick: press
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    expect(presses).toEqual(['pressed']);
  }
};
