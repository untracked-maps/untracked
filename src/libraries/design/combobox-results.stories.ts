import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet, type Snippet } from 'svelte';
import ComboboxResults from './combobox-results.svelte';

type Story = StoryObj<typeof ComboboxResults>;

const rowsOf = (height: number): Snippet =>
  createRawSnippet(() => ({
    render: (): string =>
      `<div class="panel"><div style="block-size: ${height}px"><button type="button">Row</button></div></div>`
  }));

const meta: Meta<typeof ComboboxResults> = {
  component: ComboboxResults,
  args: { children: rowsOf(2000) }
};

export default meta;

export const LongListScrolls: Story = {
  play: ({ canvasElement }) => {
    const list = canvasElement.querySelector('.results') ?? canvasElement;
    list.scrollTo({ top: 100 });
    expect(list.scrollTop).toBe(100);
  }
};
