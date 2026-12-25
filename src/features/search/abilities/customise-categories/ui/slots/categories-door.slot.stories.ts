import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import CategoriesDoor from './categories-door.slot.svelte';

const meta: Meta<typeof CategoriesDoor> = {
  component: CategoriesDoor,
  args: { editor: 'categories-editor' }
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

export const IsNamedAfterWhatItOpens: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toBeVisible();
  }
};

export const TellsItOpensDialog: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

export const TellsTheEditorIsClosed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-expanded', 'false');
  }
};

export const TellsTheEditorIsOpen: Story = {
  args: { open: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveAttribute('aria-expanded', 'true');
  }
};

export const TurnsBlueWhileTheEditorIsOpen: Story = {
  args: { open: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toHaveStyle({ backgroundColor: 'rgb(42, 91, 215)' });
  }
};

export const Is32PixelsWide: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: NAME }).getBoundingClientRect().width).toBe(32);
  }
};

export const WaitsForThePageToBeReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: NAME })).toBeDisabled();
  }
};

export const OpensTheEditorItNames: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const editor = editorIn(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: NAME }));
    await waitFor(() => expect(editor.open).toBe(true));
  }
};
