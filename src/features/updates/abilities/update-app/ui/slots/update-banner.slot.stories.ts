import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import UpdateBanner from './update-banner.slot.svelte';

const answer = new BehaviorSubject('none');

const meta: Meta<typeof UpdateBanner> = {
  component: UpdateBanner,
  args: { offered: of(true), onUpdate: (): void => answer.next('update') }
};

export default meta;

type Story = StoryObj<typeof UpdateBanner>;

const MESSAGE = 'New version available';

const WIDEST = 380;

const offered = new BehaviorSubject(true);

export const SaysThatThereIsNewVersion: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(MESSAGE);
  }
};

export const UpdatesTheApp: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Update' }));
    expect(answer.value).toBe('update');
  }
};

export const IsNeverWiderThan380Pixels: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('status').getBoundingClientRect().width).toBeLessThanOrEqual(WIDEST);
  }
};

export const KeepsAnEmptyLiveRegionSoThatTheVersionIsAnnounced: Story = {
  args: { offered: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const GoesAwayWhenTheUpdateIsNoLongerOffered: Story = {
  args: { offered },
  play: async ({ canvas }) => {
    offered.next(false);
    await waitFor(() => expect(canvas.queryByText(MESSAGE)).not.toBeInTheDocument());
  }
};
