import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import ContentPage from './content-page.svelte';

const meta: Meta<typeof ContentPage> = {
  component: ContentPage,
  args: { children: createRawSnippet(() => ({ render: (): string => '<h1>Who sees what</h1>' })) }
};

export default meta;

type Story = StoryObj<typeof ContentPage>;

export const CoversTheWholeWindow: Story = {
  play: ({ canvas }) => {
    const page = canvas.getByRole('heading').parentElement ?? document.body;
    expect(getComputedStyle(page, '::before').inlineSize).toBe(`${document.documentElement.clientWidth}px`);
  }
};

export const ShowsItsContent: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Who sees what' })).toBeVisible();
  }
};
