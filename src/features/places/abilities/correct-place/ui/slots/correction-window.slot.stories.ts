import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, screen, waitFor, within } from 'storybook/test';
import type { Account, Ask, Correcting, Place } from '../../domain/correct-place';
import type { Lines } from '../../domain/typed-lines';
import CorrectionWindow from './correction-window.slot.svelte';

const PLACE: Place = {
  id: 'cafe-des-lilas',
  name: 'Café des Lilas',
  address: { houseNumber: '12', street: 'rue des Lilas' },
  tags: { ['outdoor_seating']: 'yes' }
};

const WINDOW = 'Correct Café des Lilas';

const SIGNED_IN: Account = { displayName: 'Hedgehog of the Lilacs' };

const asks: Ask[] = [];

const signIns: { readonly place: string; readonly changes: Lines }[] = [];

const signOuts: string[] = [];

const reported: string[] = [];

const onAsk = (ask: Ask): void => {
  asks.push(ask);
};

const opened = (canvasElement: HTMLElement): Promise<HTMLElement> => {
  const opener = document.createElement('button');
  opener.textContent = 'Open';
  opener.setAttribute('commandfor', 'correction-window');
  opener.setAttribute('command', 'show-modal');
  canvasElement.append(opener);
  opener.click();
  return screen.findByRole('dialog', { name: WINDOW });
};

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });

const meta: Meta<typeof CorrectionWindow> = {
  component: CorrectionWindow,
  args: {
    opens: 'correction-window',
    place: PLACE,
    account: of(SIGNED_IN),
    correcting: of<Correcting>({ status: 'idle' }),
    onAsk,
    onSignIn: (resume) => {
      signIns.push(resume);
    },
    onSignOut: () => {
      signOuts.push('out');
    },
    reports: 'report-window',
    onReport: (reason) => {
      reported.push(reason);
    }
  }
};

export default meta;

type Story = StoryObj<typeof CorrectionWindow>;

type Context = Parameters<NonNullable<Story['play']>>[0];

const answered = async (userEvent: Context['userEvent'], line: string, answer: string): Promise<void> => {
  await userEvent.click(button(`Change: ${line}`));
  await userEvent.click(screen.getByRole('radio', { name: answer }));
  await userEvent.click(button('OK'));
};

export const ShowsTheValuesOfThePlace: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    await expect(within(dialog).getByText('12 rue des Lilas')).toBeVisible();
  }
};

export const SaysWhatIsNotGiven: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    expect(within(dialog).getAllByText('Not given')).toHaveLength(3);
  }
};

export const MarksTheCorrectedLine: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Website'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Website' }), 'cafedeslilas.fr');
    await userEvent.click(button('OK'));
    await expect(screen.getByText('https://cafedeslilas.fr')).toBeVisible();
  }
};

export const CountsTheCorrections: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await answered(userEvent, 'Terrace', 'No');
    await answered(userEvent, 'Wheelchair access', 'Partial');
    await expect(button('Send 2 corrections')).toBeVisible();
  }
};

export const RefusesAnIncompletePhone: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Phone'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Phone' }), '01 45');
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('This number looks incomplete.');
  }
};

export const CorrectsTheAddress: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Address'));
    await userEvent.clear(screen.getByRole('textbox', { name: 'Number' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Number' }), '14');
    await userEvent.clear(screen.getByRole('textbox', { name: 'Street' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Street' }), 'rue des Roses');
    await userEvent.click(button('OK'));
    await expect(screen.getByText('14 rue des Roses')).toBeVisible();
  }
};

export const CancelsAnEdit: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Name'));
    await userEvent.click(button('Cancel'));
    await expect(button('Change: Name')).toBeVisible();
  }
};

const correctedName = async ({ canvasElement, userEvent }: Context): Promise<void> => {
  await opened(canvasElement);
  await userEvent.click(button('Change: Name'));
  await userEvent.clear(screen.getByRole('textbox', { name: 'Name' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Café du Canal');
  await userEvent.click(button('OK'));
  await userEvent.click(button('Send 1 correction'));
};

export const ConfirmsBeforeAndAfter: Story = {
  play: async (context) => {
    await correctedName(context);
    await expect(screen.getByRole('heading', { name: 'Send the correction?' })).toBeVisible();
  }
};

export const SaysNothingIsSent: Story = {
  play: async (context) => {
    await correctedName(context);
    await expect(
      screen.getByText('Trial: nothing is sent to OpenStreetMap; your corrections stay on this device.')
    ).toBeVisible();
  }
};

export const SendsTheChanges: Story = {
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Send'));
    expect(asks.at(-1)).toEqual({ id: 'cafe-des-lilas', changes: { name: 'Café du Canal' } });
  }
};

export const GoesBackToTheLines: Story = {
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Change'));
    await expect(button('Send 1 correction')).toBeVisible();
  }
};

export const SignsOut: Story = {
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Sign out'));
    expect(signOuts).toHaveLength(1);
  }
};

export const AsksToSignIn: Story = {
  args: { account: of(undefined) },
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Sign in to OpenStreetMap'));
    expect(signIns.at(-1)).toEqual({ place: 'cafe-des-lilas', changes: { name: 'Café du Canal' } });
  }
};

const correcting = new BehaviorSubject<Correcting>({ status: 'idle' });

export const ThanksOnceSent: Story = {
  args: { correcting },
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Send'));
    correcting.next({ status: 'sent', id: 'cafe-des-lilas', changes: { name: 'Café du Canal' } });
    await expect(await screen.findByRole('status')).toHaveTextContent('Your correction of Café des Lilas is online.');
  }
};

const conflicting = new BehaviorSubject<Correcting>({ status: 'idle' });

export const ShowsTheConflict: Story = {
  args: { correcting: conflicting },
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Send'));
    conflicting.next({ status: 'conflict' });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Someone else has just changed this place.'));
  }
};

export const ResumesAtTheConfirmation: Story = {
  args: { resumes: of({ place: 'cafe-des-lilas', changes: { website: 'https://cafedeslilas.fr' } }) },
  play: async () => {
    await expect(await screen.findByRole('dialog', { name: WINDOW })).toHaveTextContent('https://cafedeslilas.fr');
  }
};

const severally = new BehaviorSubject<Correcting>({ status: 'idle' });

export const ThanksForSeveralCorrections: Story = {
  args: { correcting: severally },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await answered(userEvent, 'Terrace', 'No');
    await answered(userEvent, 'Wheelchair access', 'Yes');
    await userEvent.click(button('Send 2 corrections'));
    await userEvent.click(button('Send'));
    severally.next({ status: 'sent', id: 'cafe-des-lilas', changes: { terrace: 'no', wheelchair: 'yes' } });
    await expect(await screen.findByRole('status')).toHaveTextContent('Your corrections of Café des Lilas are online.');
  }
};

const slowly = new BehaviorSubject<Correcting>({ status: 'idle' });

export const WaitsWhileSending: Story = {
  args: { correcting: slowly },
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Send'));
    slowly.next({ status: 'sending' });
    await expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled();
  }
};

const failing = new BehaviorSubject<Correcting>({ status: 'idle' });

export const SaysWhenSendingFails: Story = {
  args: { correcting: failing },
  play: async (context) => {
    const { userEvent } = context;
    await correctedName(context);
    await userEvent.click(button('Send'));
    failing.next({ status: 'failed' });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Sending is impossible for now. Try again.'));
  }
};

export const AsksForAnAnswer: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Wheelchair access'));
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('Choose an answer.');
  }
};

export const IgnoresCommandForAnotherElement: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Name'));
    canvasElement.dispatchEvent(new Event('command'));
    await expect(screen.getByRole('textbox', { name: 'Name' })).toBeVisible();
  }
};

export const StaysClosedForTheCorrectionOfAnotherPlace: Story = {
  args: { resumes: of({ place: 'librairie-du-canal', changes: { name: 'Librairie' } }) },
  play: async () => {
    await expect(screen.queryByRole('dialog', { name: WINDOW })).not.toBeInTheDocument();
  }
};

const CLOSED_FOR_GOOD = /Closed for good/u;

const SOMETHING_ELSE = /Something else/u;

const askedWhatHappened = async ({ canvasElement, userEvent }: Context): Promise<void> => {
  await opened(canvasElement);
  await userEvent.click(button('Has the place closed or changed its name?'));
};

export const HidesWhatMayHaveHappenedUntilAsked: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await expect(screen.queryByText('What is happening?')).not.toBeVisible();
  }
};

export const ListsWhatMayHaveHappened: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await expect(button(CLOSED_FOR_GOOD)).toBeVisible();
  }
};

export const ReportsPlaceClosedForGood: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button(CLOSED_FOR_GOOD));
    expect(reported.at(-1)).toBe('closed');
  }
};

export const OpensTheReportWindowForSomethingElse: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await expect(button(SOMETHING_ELSE)).toHaveAttribute('commandfor', 'report-window');
  }
};

export const ReportsSomethingElse: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button(SOMETHING_ELSE));
    expect(reported.at(-1)).toBe('other');
  }
};

export const ReportsPlaceClosedForWorks: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button('Closed for works, for a while'));
    expect(reported.at(-1)).toBe('works');
  }
};

export const ReportsMisplacedPlaceFromTheChoices: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button('Wrongly placed on the map'));
    expect(reported.at(-1)).toBe('misplaced');
  }
};

export const CorrectsTheNameOfRenamedPlace: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button('New name, same business'));
    await expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Café des Lilas');
  }
};

export const ReportsMisplacedPlaceFromTheAddress: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Report it'));
    expect(reported.at(-1)).toBe('misplaced');
  }
};

export const MakesWayForTheReportWindow: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button(CLOSED_FOR_GOOD));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: WINDOW })).toBeNull());
  }
};

export const FoldsWhatMayHaveHappenedWhenReopened: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.keyboard('{Escape}');
    await opened(context.canvasElement);
    await expect(screen.queryByText('What is happening?')).not.toBeVisible();
  }
};
