import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject } from 'rxjs';
import { expect, screen, waitFor, within } from 'storybook/test';
import type { Ask, Reporting } from '../../domain/report-place';
import ReportWindow from './report-window.slot.svelte';

const PLACE = { id: 'cafe-des-lilas', name: 'Café des Lilas' };

const WINDOW = 'Tell the volunteers who keep the map';

const IDLE: Reporting = { status: 'idle' };

const SENT: Reporting = {
  status: 'sent',
  id: PLACE.id,
  report: { reason: 'closed', text: '', dateCreated: '2026-12-18T12:00:00.000Z' }
};

const sends: Ask[] = [];

const reporting = new BehaviorSubject<Reporting>(IDLE);

const opened = (canvasElement: HTMLElement): Promise<HTMLElement> => {
  const opener = document.createElement('button');
  opener.textContent = 'Open';
  opener.setAttribute('commandfor', 'report-window');
  opener.setAttribute('command', 'show-modal');
  canvasElement.append(opener);
  opener.click();
  return screen.findByRole('dialog', { name: WINDOW });
};

const answered =
  (answer: Reporting) =>
  (ask: Ask): void => {
    sends.push(ask);
    reporting.next(answer);
  };

const meta: Meta<typeof ReportWindow> = {
  component: ReportWindow,
  args: { opens: 'report-window', place: PLACE, reason: 'closed', reporting, onSend: answered(IDLE) },
  beforeEach: () => {
    reporting.next(IDLE);
  }
};

export default meta;

type Story = StoryObj<typeof ReportWindow>;

type Context = Parameters<NonNullable<Story['play']>>[0];

const sentWith = async ({ canvasElement, userEvent }: Context, text = ''): Promise<HTMLElement> => {
  const dialog = await opened(canvasElement);
  if (text !== '') {
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What you see on the spot' }), text);
  }
  await userEvent.click(within(dialog).getByRole('button', { name: 'Send the message' }));
  return dialog;
};

export const RecallsWhatWasSeenClosed: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(await opened(canvasElement)).getByText('Seen on the spot: closed for good')).toBeVisible();
  }
};

export const RecallsWhatWasSeenClosedForWorks: Story = {
  args: { reason: 'works' },
  play: async ({ canvasElement }) => {
    await expect(within(await opened(canvasElement)).getByText('Seen on the spot: closed for works')).toBeVisible();
  }
};

export const NamesTheMisplacedPlace: Story = {
  args: { reason: 'misplaced' },
  play: async ({ canvasElement }) => {
    await expect(
      within(await opened(canvasElement)).getByText('Seen on the spot: wrong position on the map for Café des Lilas')
    ).toBeVisible();
  }
};

export const NamesThePlaceOfSomethingElse: Story = {
  args: { reason: 'other' },
  play: async ({ canvasElement }) => {
    await expect(within(await opened(canvasElement)).getByText('Seen on the spot, about Café des Lilas')).toBeVisible();
  }
};

export const SaysTheMessageStaysOnTheDevice: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(await opened(canvasElement)).getByText('Trial: your message stays on this device; no volunteer will read it.')
    ).toBeVisible();
  }
};

export const SendsTheTypedMessage: Story = {
  play: async (context) => {
    await sentWith(context, 'Local vide');
    expect(sends.at(-1)).toStrictEqual({ id: PLACE.id, reason: 'closed', text: 'Local vide' });
  }
};

export const AsksForMessageAboutSomethingElse: Story = {
  args: { reason: 'other', onSend: answered({ status: 'empty' }) },
  play: async (context) => {
    await sentWith(context);
    await expect(await screen.findByRole('alert')).toHaveTextContent('Describe what you see, or touch “Cancel”.');
  }
};

export const TellsWhenItCannotBeSent: Story = {
  args: { onSend: answered({ status: 'failed' }) },
  play: async (context) => {
    await sentWith(context);
    await expect(await screen.findByRole('alert')).toHaveTextContent('Cannot send for now. Try again.');
  }
};

export const WaitsWhileItIsSent: Story = {
  args: { onSend: answered({ status: 'sending' }) },
  play: async (context) => {
    const dialog = await sentWith(context);
    await expect(within(dialog).getByRole('button', { name: 'Sending…' })).toBeDisabled();
  }
};

export const ThanksOnceSent: Story = {
  args: { onSend: answered(SENT) },
  play: async (context) => {
    await sentWith(context);
    await expect(await screen.findByRole('dialog', { name: 'Thank you!' })).toHaveTextContent(
      'Trial: your message stays on this device; no volunteer will read it.'
    );
  }
};

export const ClosesOnceThanked: Story = {
  args: { onSend: answered(SENT) },
  play: async (context) => {
    const dialog = await sentWith(context);
    await context.userEvent.click(await within(dialog).findByRole('button', { name: 'Done' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  }
};

export const ThanksOnlyForItsOwnMessage: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    reporting.next(SENT);
    await expect(within(dialog).getByRole('button', { name: 'Send the message' })).toBeVisible();
  }
};

export const ClosesWhenCancelled: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const dialog = await opened(canvasElement);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  }
};

export const StartsAgainWhenReopened: Story = {
  args: { onSend: answered(SENT) },
  play: async (context) => {
    const dialog = await sentWith(context, 'Local vide');
    await within(dialog).findByRole('status');
    await context.userEvent.keyboard('{Escape}');
    await opened(context.canvasElement);
    await expect(within(dialog).getByRole('textbox', { name: 'What you see on the spot' })).toHaveValue('');
  }
};

export const KeepsItsMessageWhenAnotherWindowOpens: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const dialog = await opened(canvasElement);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'What you see on the spot' }), 'Local vide');
    const other = document.createElement('dialog');
    other.id = 'other-window';
    canvasElement.append(other);
    other.dispatchEvent(new Event('command'));
    await expect(within(dialog).getByRole('textbox', { name: 'What you see on the spot' })).toHaveValue('Local vide');
  }
};
