import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import BasemapOutage from './basemap-outage.slot.svelte';

const meta: Meta<typeof BasemapOutage> = {
  component: BasemapOutage
};

export default meta;

type Story = StoryObj<typeof BasemapOutage>;

const OUTAGE_MESSAGE = 'The map background is not responding at the moment: streets and names may be missing.';

const respondingAgain = new BehaviorSubject(true);

export const TellsTheVisitorThatTheBasemapIsNotResponding: Story = {
  args: { outage: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(OUTAGE_MESSAGE);
  }
};

export const SaysNothingWhileTheBasemapResponds: Story = {
  args: { outage: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(OUTAGE_MESSAGE)).not.toBeInTheDocument();
  }
};

export const KeepsAnEmptyLiveRegionInPlaceSoThatAnOutageIsAnnounced: Story = {
  args: { outage: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeInTheDocument();
  }
};

export const WithdrawsTheMessageOnceTheBasemapRespondsAgain: Story = {
  args: { outage: respondingAgain },
  play: async ({ canvas }) => {
    respondingAgain.next(false);
    await waitFor(() => expect(canvas.queryByText(OUTAGE_MESSAGE)).not.toBeInTheDocument());
  }
};
