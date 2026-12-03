import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { SharedLink } from '../../domain/linked-place';
import MapLink from './map-link.slot.svelte';

const AT = { latitude: 48.854_04, longitude: 2.332_63 };

const PIN: SharedLink = { kind: 'pin', at: AT, name: 'Chez Gladines' };

const chosen: SharedLink[] = [];

const SHORT_LINK_NOTE = /^This short link does not hold the position/u;

const meta: Meta<typeof MapLink> = {
  component: MapLink,
  args: { link: of<SharedLink | undefined>(PIN), onChoose: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof MapLink>;

export const OffersTheSharedPosition: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Shared position Chez Gladines' })).toBeVisible());
  }
};

export const ChoosesTheLink: Story = {
  args: {
    onChoose: (link: SharedLink): void => {
      chosen.push(link);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Shared position Chez Gladines' }));
    expect(chosen).toEqual([PIN]);
  }
};

export const SaysShortLinkCannotBeRead: Story = {
  args: { link: of<SharedLink | undefined>({ kind: 'short' }) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText(SHORT_LINK_NOTE)).toBeVisible());
  }
};

export const ShowsNothingWithoutLink: Story = {
  args: { link: of<SharedLink | undefined>(undefined) },
  play: ({ canvasElement }) => {
    expect(canvasElement.textContent?.trim()).toBe('');
  }
};
