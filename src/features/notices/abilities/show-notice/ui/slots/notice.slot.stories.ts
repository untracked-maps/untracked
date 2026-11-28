import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { Notice } from '../../domain/show-notice';
import NoticeCard from './notice.slot.svelte';

const meta: Meta<typeof NoticeCard> = {
  component: NoticeCard,
  args: { shown: of<Notice>({ text: 'Link copied' }), onAct: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof NoticeCard>;

const WITH_UNDO = of<Notice>({ text: 'Recent places cleared', action: { label: 'Undo', run: (): void => undefined } });

const events: string[] = [];

const replaced = new BehaviorSubject<Notice | undefined>({ text: 'Link copied' });

const emptied = new BehaviorSubject<Notice | undefined>({ text: 'Link copied' });

export const TellsTheVisitorWhatHappened: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Link copied');
  }
};

export const KeepsAnEmptyLiveRegionInPlaceSoThatWhatHappensIsAnnounced: Story = {
  args: { shown: of(undefined) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const OffersNoActionWhenItHasNone: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  }
};

export const OffersItsAction: Story = {
  args: { shown: WITH_UNDO },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Undo' })).toBeVisible());
  }
};

export const RunsItsActionThenSaysItWasTaken: Story = {
  args: {
    shown: of<Notice>({
      text: 'Recent places cleared',
      action: {
        label: 'Undo',
        run: (): void => {
          events.push('ran');
        }
      }
    }),
    onAct: (): void => {
      events.push('acted');
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    expect(events).toEqual(['ran', 'acted']);
  }
};

export const ShowsTheNextNoticeInPlaceOfTheOneShown: Story = {
  args: { shown: replaced },
  play: async ({ canvas }) => {
    replaced.next({ text: 'Address copied' });
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Address copied'));
  }
};

export const GoesAwayWhenNothingIsLeftToTell: Story = {
  args: { shown: emptied },
  play: async ({ canvas }) => {
    emptied.next(undefined);
    await waitFor(() => expect(canvas.queryByText('Link copied')).not.toBeInTheDocument());
  }
};

export const DrawsWhiteCardWithCornersOf16Px: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Link copied').closest('.floating')).toHaveStyle({ borderRadius: '16px' });
  }
};

export const MakesItsActionTarget36PxHigh: Story = {
  args: { shown: WITH_UNDO },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Undo' })).toHaveStyle({ minBlockSize: '36px' });
  }
};
