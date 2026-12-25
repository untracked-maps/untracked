import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import CategoriesDoor from './categories-door.slot.svelte';

const meta: Meta<typeof CategoriesDoor> = {
  component: CategoriesDoor,
  args: { editor: 'categories-editor', look: 'round' }
};

export default meta;

type Story = StoryObj<typeof CategoriesDoor>;

const NAME = 'Customise the categories';

const editorIn = (canvasElement: HTMLElement): HTMLDialogElement => {
  const dialog = document.createElement('dialog');
  dialog.id = 'categories-editor';
  dialog.textContent = 'Categories';
  canvasElement.append(dialog);
  return dialog;
};

export const RoundIsNamedAfterWhatItOpens: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toBeVisible();
  }
};

export const RoundTellsItOpensDialog: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

export const RoundTellsTheEditorIsClosed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-expanded', 'false');
  }
};

export const RoundTellsTheEditorIsOpen: Story = {
  args: { open: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-expanded', 'true');
  }
};

export const RoundTurnsBlueWhileTheEditorIsOpen: Story = {
  args: { open: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveStyle({ backgroundColor: 'rgb(42, 91, 215)' });
  }
};

export const RoundIs32PixelsWide: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: NAME }).getBoundingClientRect().width).toBe(32);
  }
};

export const RoundWaitsForThePageToBeReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toBeDisabled();
  }
};

const OPENS_THE_EDITOR: Story['play'] = async ({ canvas, canvasElement, userEvent }) => {
  const editor = editorIn(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: NAME }));
  await waitFor(() => expect(editor.open).toBe(true));
};

export const RoundOpensTheEditorItNames: Story = {
  play: OPENS_THE_EDITOR
};

export const LineReadsWhatItOpens: Story = {
  args: { look: 'line' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent(NAME);
  }
};

export const AmongTheirDataStartsAtTheEdge: Story = {
  args: { look: 'data' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ paddingInlineStart: '0px' });
  }
};

export const LineOpensTheEditorItNames: Story = {
  args: { look: 'line' },
  play: OPENS_THE_EDITOR
};

export const LineWaitsForThePageToBeReady: Story = {
  args: { look: 'line', ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toBeDisabled();
  }
};
