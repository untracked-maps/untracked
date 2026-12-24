import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { keepsTheFragment } from './button-link.story';
import SegmentedLinks from './segmented-links.svelte';

const meta: Meta<typeof SegmentedLinks> = {
  component: SegmentedLinks,
  args: {
    label: 'Language',
    links: [
      { href: '/', text: 'English', current: true, lang: 'en' },
      { href: '/fr', text: 'Français', current: false, lang: 'fr' }
    ]
  }
};

export default meta;

type Story = StoryObj<typeof SegmentedLinks>;

export const NamesItsNavigation: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Language' })).toBeVisible();
  }
};

export const ShowsTheNameOfItsNavigation: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Language')).toBeVisible();
  }
};

export const LeadsEachLinkToItsAddress: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr');
  }
};

export const MarksTheCurrentLinkAsTheCurrentPage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'page');
  }
};

export const LeavesTheOtherLinksUnmarked: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).not.toHaveAttribute('aria-current');
  }
};

export const TellsTheLanguageOfThePageEachLinkLeadsTo: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('hreflang', 'fr');
  }
};

export const WritesEachLinkInItsOwnLanguage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('lang', 'fr');
  }
};

export const ReloadsTheWholePageWhenAsked: Story = {
  args: { reload: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('data-sveltekit-reload', '');
  }
};

export const LetsTheRouterFollowTheLinksByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Français' })).toHaveAttribute('data-sveltekit-reload', 'off');
  }
};

export const KeepsTheFragmentOfThePageWhenAsked: Story = {
  args: { keepsFragment: true },
  play: ({ canvas, userEvent }) => keepsTheFragment(canvas.getByRole('link', { name: 'Français' }), userEvent)
};
