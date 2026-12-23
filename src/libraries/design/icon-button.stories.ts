import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import IconButton from './icon-button.svelte';

const children = createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"></svg>' }));

const presses: string[] = [];

const press = (): void => {
  presses.push('pressed');
};

const nothing = (): undefined => undefined;

const meta: Meta<typeof IconButton> = {
  component: IconButton,
  args: { children, label: 'Show my position' }
};

export default meta;

type Story = StoryObj<typeof IconButton>;

export const NamedByItsLabel: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Show my position' })).toBeVisible();
  }
};

export const DoesItsActionOncePressed: Story = {
  args: {
    onclick: press
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    expect(presses).toEqual(['pressed']);
  }
};

export const CanBePressedByDefault: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeEnabled();
  }
};

export const CannotBePressedWhileDisabled: Story = {
  args: { onclick: nothing, disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toBeDisabled();
  }
};

export const DrawsItsIconInTheAccentColourByDefault: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ color: 'rgb(42, 91, 215)' });
  }
};

export const DrawsItsIconInTheTextColourWhenNeutral: Story = {
  args: { label: 'Settings', tone: 'neutral', onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ color: 'rgb(28, 29, 31)' });
  }
};

export const LeavesItsBackgroundToTheButtonsItIsJoinedTo: Story = {
  args: { label: 'Zoom in', tone: 'joined', onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0)' });
  }
};

export const DrawsItsIconOnTheAccentColourWhenStrong: Story = {
  args: { label: 'Install the app', tone: 'strong', onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveStyle({ color: 'rgb(255, 255, 255)' });
  }
};

export const TellsItOpensDialogWhenItOpensOne: Story = {
  args: { label: 'Settings', opens: 'settings' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

export const OpensNoDialogWhenItActs: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).not.toHaveAttribute('aria-haspopup');
  }
};

export const GivesNoDialogCommandWhenItDoesAnAction: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).not.toHaveAttribute('command');
  }
};

export const PointsToThePanelItToggles: Story = {
  args: { label: 'Map type', toggles: 'layers' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveAttribute('popovertarget', 'layers');
  }
};

export const TogglesNoPanelWhenItActs: Story = {
  args: { onclick: nothing },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).not.toHaveAttribute('popovertarget');
  }
};
