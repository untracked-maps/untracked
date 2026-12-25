import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import ActionRow from './action-row.story.svelte';

const presses: string[] = [];

const press = (): void => {
  presses.push('pressed');
};

const meta: Meta<typeof ActionRow> = {
  component: ActionRow,
  args: {
    label: 'Restore a backup',
    icon: createRawSnippet(() => ({ render: (): string => '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>' }))
  }
};

export default meta;

type Story = StoryObj<typeof ActionRow>;

export const TextWithoutAnAction: Story = {
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button')).toBeNull();
  }
};

export const ButtonDoesItsActionOncePressed: Story = {
  args: { onclick: press },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Restore a backup' }));
    expect(presses).toEqual(['pressed']);
  }
};

export const ButtonNamesTheWindowItOpens: Story = {
  args: { opens: 'restore' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup' })).toHaveAttribute('commandfor', 'restore');
  }
};

export const ButtonTellsItOpensTheWindowItsActionShows: Story = {
  args: { onclick: press, toDialog: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup' })).toHaveAttribute('aria-haspopup', 'dialog');
  }
};

export const ButtonTakesTheFocusWhenAsked: Story = {
  args: { onclick: press, focused: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup' })).toHaveFocus();
  }
};

export const LinkOpensInNewTabWhenAsked: Story = {
  args: { href: '/privacy', newTab: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Restore a backup' })).toHaveAttribute('target', '_blank');
  }
};

export const LinkLeadsToItsAddress: Story = {
  args: { href: '/privacy' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Restore a backup' })).toHaveAttribute('href', '/privacy');
  }
};

export const TellsItsDetailAfterItsLabel: Story = {
  args: { onclick: press, detail: 'Never backed up' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup Never backed up' })).toBeVisible();
  }
};

export const WritesItsLabelInTheColourOfText: Story = {
  args: { onclick: press },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup' })).toHaveStyle({ color: 'rgb(28, 29, 31)' });
  }
};

export const EndsWithChevronWhenAsked: Story = {
  args: { onclick: press, chevron: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('path')).toHaveAttribute('d', 'm9.5 6 6 6-6 6');
  }
};

export const HoldsNoIconWhenNoneIsGiven: Story = {
  args: { href: '/sources', icon: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Restore a backup' }).firstElementChild).toHaveTextContent(
      'Restore a backup'
    );
  }
};

export const HoldsLinksInItsLabel: Story = {
  args: { label: createRawSnippet(() => ({ render: (): string => '<a href="/first">First</a>' })) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'First' })).toHaveAttribute('href', '/first');
  }
};

export const HoldsItsIconInTintedSquare: Story = {
  args: { onclick: press, tint: 'orange' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.icon')).toHaveStyle({ inlineSize: '30px' });
  }
};

export const EndsWithItsBadge: Story = {
  args: { onclick: press, badge: 'New' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Restore a backup New' })).toBeVisible();
  }
};
