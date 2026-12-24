import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import { keepsTheFragment } from './button-link.story';
import ButtonLink from './button-link.svelte';

const NAME = 'Read it in French';

const meta: Meta<typeof ButtonLink> = {
  component: ButtonLink,
  args: { children: createRawSnippet(() => ({ render: (): string => `<span>${NAME}</span>` })), href: '/fr' }
};

export default meta;

type Story = StoryObj<typeof ButtonLink>;

export const LeadsToItsAddress: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).toHaveAttribute('href', '/fr');
  }
};

export const TellsTheLanguageOfThePageItLeadsTo: Story = {
  args: { hreflang: 'fr' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).toHaveAttribute('hreflang', 'fr');
  }
};

export const LetsTheRouterFollowItByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).toHaveAttribute('data-sveltekit-reload', 'off');
  }
};

export const ReloadsTheWholePageWhenAsked: Story = {
  args: { reload: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).toHaveAttribute('data-sveltekit-reload', '');
  }
};

export const LeavesTheSiteAsAnExternalLinkWhenAsked: Story = {
  args: { href: 'https://www.openstreetmap.org', external: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).toHaveAttribute('rel', 'external');
  }
};

export const StaysWithinTheSiteByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: NAME })).not.toHaveAttribute('rel');
  }
};

export const StandsOutStronglyByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveStyle({ backgroundColor: 'rgb(42, 91, 215)' });
  }
};

export const StandsOutSoftlyWhenAsked: Story = {
  args: { tone: 'soft' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveStyle({ backgroundColor: 'rgb(245, 248, 255)' });
  }
};

export const KeepsTheFragmentOfThePageWhenAsked: Story = {
  args: { keepsFragment: true },
  play: ({ canvas, userEvent }) => keepsTheFragment(canvas.getByRole('link', { name: NAME }), userEvent)
};
