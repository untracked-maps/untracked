import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import FootLinks from './foot-links.svelte';

const presses: string[] = [];

const meta: Meta<typeof FootLinks> = {
  component: FootLinks,
  args: {
    links: [
      {
        label: 'Import the places',
        onclick: (): void => {
          presses.push('import');
        }
      },
      { label: 'Change the row', opens: 'row-editor' }
    ]
  }
};

export default meta;

type Story = StoryObj<typeof FootLinks>;

const editorIn = (canvasElement: HTMLElement): HTMLDialogElement => {
  const dialog = document.createElement('dialog');
  dialog.id = 'row-editor';
  dialog.textContent = 'Row';
  canvasElement.append(dialog);
  return dialog;
};

export const TellsThatEachOpensWindow: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Import the places' })).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

export const DoesTheActionOfTheLinkPressed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Import the places' }));
    expect(presses).toEqual(['import']);
  }
};

export const OpensTheWindowTheLinkNames: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const editor = editorIn(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Change the row' }));
    await waitFor(() => expect(editor.open).toBe(true));
  }
};

export const WaitsForThePageToBeReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Change the row' })).toBeDisabled();
  }
};

export const EachLinkIs40PixelsHigh: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: 'Change the row' }).getBoundingClientRect().height).toBe(40);
  }
};
