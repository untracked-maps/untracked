import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import SuggestionButton from './suggestion-button.svelte';

const presses: string[] = [];

const meta: Meta<typeof SuggestionButton> = {
  component: SuggestionButton,
  args: {
    icon: createRawSnippet(() => ({ render: (): string => '<svg data-testid="icon"></svg>' })),
    name: 'Fournil du Coin',
    details: 'Show the places',
    onclick: (): void => {
      presses.push('pressed');
    }
  }
};

export default meta;

type Story = StoryObj<typeof SuggestionButton>;

export const IsNamedAfterItsSuggestion: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Fournil du Coin Show the places' })).toBeVisible();
  }
};

export const DoesItsActionOncePressed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Fournil du Coin Show the places' }));
    expect(presses).toEqual(['pressed']);
  }
};
