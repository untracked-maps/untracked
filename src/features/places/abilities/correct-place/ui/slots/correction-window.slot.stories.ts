import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, waitFor, within } from 'storybook/test';
import { userEvent as keyboard } from 'vitest/browser';
import type { Account, Ask, Correcting, Place } from '../../domain/correct-place';
import { parsedHours } from '../../domain/read-week';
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
    loadParser: () => Promise.resolve({ readableHours: parsedHours }),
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
    expect(within(dialog).getAllByText('Not given')).toHaveLength(4);
  }
};

export const MarksTheCorrectedLine: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Website'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Website' }), 'cafedeslilas.fr');
    await userEvent.click(button('OK'));
    await expect(screen.getByText('cafedeslilas.fr')).toBeVisible();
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

export const PutsTheFocusInTheOpenedField: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Website'));
    await expect(screen.getByRole('textbox', { name: 'Website' })).toHaveFocus();
  }
};

export const EditsOneLineAtOnce: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Change: Website'));
    await expect(button('Change: Name')).toBeDisabled();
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
    await expect(await screen.findByRole('status')).toHaveTextContent(
      'Your correction of Café des Lilas shows on this device for 7 days.'
    );
  }
};

const thanked = new BehaviorSubject<Correcting>({ status: 'idle' });

export const ClosesOnceThanked: Story = {
  args: { correcting: thanked },
  play: async (context) => {
    await correctedName(context);
    await context.userEvent.click(button('Send'));
    thanked.next({ status: 'sent', id: 'cafe-des-lilas', changes: { name: 'Café du Canal' } });
    const dialog = await screen.findByRole('dialog', { name: 'Thank you!' });
    await context.userEvent.click(button('Done'));
    await waitFor(() => expect(dialog).not.toBeVisible());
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
    await expect(await screen.findByRole('dialog', { name: 'Send the correction?' })).toHaveTextContent('cafedeslilas.fr');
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
    await expect(await screen.findByRole('status')).toHaveTextContent(
      'Your corrections of Café des Lilas show on this device for 7 days.'
    );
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

const MISPLACED = /Wrongly placed on the map/u;

const SOMETHING_ELSE = /Something else/u;

const askedWhatHappened = async ({ canvasElement, userEvent }: Context): Promise<void> => {
  await opened(canvasElement);
  await userEvent.click(button('Has the place closed or changed its name?'));
};

export const HidesWhatMayHaveHappenedUntilAsked: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    expect(screen.queryByRole('button', { name: CLOSED_FOR_GOOD })).toBeNull();
  }
};

export const AsksWhatMayHaveHappenedAfterTheLines: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    expect(within(dialog).getAllByRole('button').at(-1)).toBe(button('Has the place closed or changed its name?'));
  }
};

export const AsksWhatMayHaveHappenedInPlaceOfTheLines: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await expect(screen.getByRole('dialog', { name: 'What is happening?' })).toHaveAccessibleDescription('Café des Lilas');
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
    await context.userEvent.click(button(MISPLACED));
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
    await userEvent.click(button('Change: Address'));
    await userEvent.click(button('Report it'));
    expect(reported.at(-1)).toBe('misplaced');
  }
};

export const MakesWayForTheReportWindow: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.click(button(CLOSED_FOR_GOOD));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'What is happening?' })).toBeNull());
  }
};

export const FoldsWhatMayHaveHappenedWhenReopened: Story = {
  play: async (context) => {
    await askedWhatHappened(context);
    await context.userEvent.keyboard('{Escape}');
    await opened(context.canvasElement);
    await expect(button('Change: Name')).toBeVisible();
  }
};

const HOURS_WINDOW = 'Opening hours of Café des Lilas';

const TYPICAL_WEEK = /Only a typical week is kept here/u;

const HOURS_PLACE: Place = {
  ...PLACE,
  address: { ...PLACE.address, addressCountry: 'FR' },
  tags: { ['opening_hours']: 'Mo-Sa 07:00-20:00; Su 08:00-19:30' }
};

const LOADED = { timeout: 4000 };

const addingHours = async (canvasElement: HTMLElement): Promise<HTMLElement> => {
  const opener = document.createElement('button');
  opener.textContent = 'Add the opening hours';
  opener.setAttribute('commandfor', 'correction-window');
  opener.setAttribute('command', '--add-hours');
  canvasElement.append(opener);
  opener.click();
  await screen.findByRole('form', { name: HOURS_WINDOW }, LOADED);
  return screen.findByRole('dialog', { name: HOURS_WINDOW });
};

const editedHours = async (canvasElement: HTMLElement, userEvent: Context['userEvent']): Promise<HTMLElement> => {
  await opened(canvasElement);
  await userEvent.click(button('Change: Opening hours'));
  return screen.findByRole('form', { name: HOURS_WINDOW }, LOADED);
};

const previewIn = (editor: HTMLElement): string | null | undefined => editor.querySelector('[aria-live]')?.textContent;

export const ShowsTheOpeningHoursInPlainWords: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    await expect(await within(dialog).findByText('Mon–Sat 7:00–20:00 · Sun 8:00–19:30')).toBeVisible();
  }
};

export const SaysOpeningHoursCannotBeRead: Story = {
  args: {
    loadParser: () => Promise.resolve({ readableHours: () => undefined }),
    place: { ...PLACE, tags: { ['opening_hours']: '9h-18h sauf dimanche' } }
  },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement);
    await expect(await within(dialog).findByText('Opening hours cannot be read')).toBeVisible();
  }
};

export const EditsTheHoursOfThePlace: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    expect(previewIn(editor)).toBe('Mon–Sat 7:00–20:00 · Sun 8:00–19:30');
  }
};

export const ClosesOneDay: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Sun: open or closed on Sunday'));
    expect(previewIn(editor)).toBe('Mon–Sat 7:00–20:00 · Sun closed');
  }
};

export const OpensDayWithTheHoursOfTheDayBefore: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Tue: open or closed on Tuesday'));
    expect(previewIn(editor)).toBe('Mon–Tue 9:00–12:00 · Wed–Sun closed');
  }
};

export const AddsBreak: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('+ break'));
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Opening on Monday: hour' })[1] ?? editor, '14');
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Closing on Monday: hour' })[1] ?? editor, '19');
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Closing on Monday: minutes' })[1] ?? editor, '30');
    expect(previewIn(editor)).toBe('Mon 9:00–12:00 and 14:00–19:30 · Tue–Sun closed');
  }
};

export const RemovesBreak: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-12:00,14:00-19:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('no break'));
    expect(previewIn(editor)).toBe('Mon 9:00–12:00 · Tue–Sun closed');
  }
};

export const CopiesMondayOntoTheWeek: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Monday → Tuesday to Friday'));
    expect(previewIn(editor)).toBe('Mon–Fri 9:00–12:00 · Sat–Sun closed');
  }
};

export const OffersNoCopyOfMondayWhileItIsClosed: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Tu-Sa 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await expect(button('Monday → Tuesday to Friday')).toBeDisabled();
  }
};

export const CopiesTheFirstOpenDay: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Tu 09:00-12:00; Th 10:00-11:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Copy onto the open days'));
    expect(previewIn(editor)).toBe('Mon closed · Tue 9:00–12:00 · Wed closed · Thu 9:00–12:00 · Fri–Sun closed');
  }
};

export const SaysTheCopyIsDone: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Copy onto the open days'));
    await expect(button('Copied ✓')).toBeVisible();
    await waitFor(() => expect(button('Copy onto the open days')).toBeVisible(), { timeout: 4000 });
  }
};

export const OpensAllDay: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Open 24/7'));
    expect(previewIn(editor)).toBe('Open 24 hours, 7 days a week');
  }
};

export const ShowsEachDayOpenAllDay: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Open 24/7'));
    expect(within(editor).getAllByText('Open 24 hours, 7 days a week')).toHaveLength(8);
  }
};

export const LeavesOpenAllDayWhenOneDayIsTouched: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Open 24/7'));
    await userEvent.click(button('Sun: open or closed on Sunday'));
    expect(previewIn(editor)).toBe('Mon–Sat 7:00–20:00 · Sun closed');
  }
};

export const SaysPublicHolidaysAreNotKept: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo-Sa 10:00-19:00; PH off' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await expect(within(editor).getByText('Public holidays are not kept.')).toBeVisible();
  }
};

export const SaysOnlyTypicalWeekIsKept: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Apr-Sep 10:00-18:30; Oct-Mar 10:00-18:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await expect(within(editor).getByText(TYPICAL_WEEK)).toBeVisible();
  }
};

export const KeepsMinutesOffTheQuarterAmongTheQuarters: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 07:05-24:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await expect(screen.getByRole('combobox', { name: 'Opening on Monday: minutes' })).toHaveTextContent(
      '00051530 45'.replace(' ', '')
    );
  }
};

export const ClosesAtMidnightSharp: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 07:00-24:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await expect(screen.getByRole('combobox', { name: 'Closing on Monday: minutes' })).toBeDisabled();
  }
};

export const RefusesClosedWeek: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Mon: open or closed on Monday'));
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('Give one opening day at least.');
  }
};

export const RefusesIncompleteTime: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Mon: open or closed on Monday'));
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('A time is incomplete');
  }
};

export const TogglesTheDayWithEnterInTheHours: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Mon: open or closed on Monday'));
    await userEvent.keyboard('{Enter}');
    expect(previewIn(editor)).toBe('Mon–Sun closed');
  }
};

export const ShowsTheTimesNotChosenYet: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Mon: open or closed on Monday'));
    expect(previewIn(editor)).toBe('Mon …–… · Tue–Sun closed');
  }
};

export const RefusesOverlappingRanges: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo 09:00-14:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    const editor = await editedHours(canvasElement, userEvent);
    await userEvent.click(button('+ break'));
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Opening on Monday: hour' })[1] ?? editor, '12');
    await userEvent.selectOptions(screen.getAllByRole('combobox', { name: 'Closing on Monday: hour' })[1] ?? editor, '19');
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('Two ranges of the same day overlap.');
  }
};

export const RefusesNightRunningIntoTheNextDay: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Fr 19:00-02:00, Sa 09:00-12:00' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Opening on Saturday: hour' }), '01');
    await userEvent.click(button('OK'));
    await expect(await screen.findByRole('alert')).toHaveTextContent('The hours of two days in a row overlap.');
  }
};

export const KeepsTheNewHours: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Sun: open or closed on Sunday'));
    await userEvent.click(button('OK'));
    await expect(await screen.findByText('Mon–Sat 7:00–20:00 · Sun closed')).toBeVisible();
  }
};

export const SendsNothingWhenTheHoursStayTheSame: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo-Sa 10:00-19:00; PH off' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('OK'));
    expect(screen.queryByRole('button', { name: 'Send 1 correction' })).toBeNull();
  }
};

export const SendsNothingWhenTheHoursComeBack: Story = {
  args: { place: { ...HOURS_PLACE, tags: { ['opening_hours']: 'Mo-Su 10:00-19:00; PH off' } } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Sun: open or closed on Sunday'));
    await userEvent.click(button('OK'));
    await userEvent.click(button('Change: Opening hours'));
    await userEvent.click(await screen.findByRole('button', { name: 'Sun: open or closed on Sunday' }));
    await userEvent.click(button('OK'));
    expect(screen.queryByRole('button', { name: 'Send 1 correction' })).toBeNull();
  }
};

export const CancelsTheHours: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Cancel'));
    await expect(button('Change: Opening hours')).toBeVisible();
  }
};

const hoursClosings = new Subject<number>();

const hoursOpen: boolean[] = [];

export const TellsTheHoursEditorIsOpen: Story = {
  args: {
    hoursClosable: {
      onToggle: (open) => {
        hoursOpen.push(open);
      },
      closings: of()
    }
  },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    expect(hoursOpen.at(-1)).toBe(true);
  }
};

export const ClosesTheHoursEditorWhenAsked: Story = {
  args: { hoursClosable: { onToggle: () => undefined, closings: hoursClosings } },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    hoursClosings.next(1);
    await expect(await screen.findByRole('button', { name: 'Change: Opening hours' })).toBeVisible();
  }
};

export const KeepsTheWindowOnEscapeInTheHours: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Mon: open or closed on Monday'));
    await keyboard.keyboard('{Escape}');
    await expect(screen.getByRole('dialog', { name: WINDOW })).toBeVisible();
  }
};

export const KeepsTheWindowOnEscapeAsSoonAsTheHoursOpen: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await keyboard.keyboard('{Escape}');
    await expect(screen.getByRole('dialog', { name: WINDOW })).toBeVisible();
  }
};

export const KeepsTheWindowOnEscapeOnceTheBreakIsAdded: Story = {
  args: { place: HOURS_PLACE },
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(screen.getAllByRole('button', { name: '+ break' })[0] ?? canvasElement);
    await keyboard.keyboard('{Escape}');
    await expect(screen.getByRole('dialog', { name: WINDOW })).toBeVisible();
  }
};

export const ClosesTheWindowOnEscapeOnceTheHoursAreLeft: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await editedHours(canvasElement, userEvent);
    await userEvent.click(button('Cancel'));
    await keyboard.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: WINDOW })).toBeNull());
  }
};

export const AddsHoursStraightAway: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await addingHours(canvasElement);
    await expect(await within(dialog).findByRole('form', { name: 'Opening hours of Café des Lilas' })).toBeVisible();
  }
};

const mondayHoursAdded = async ({ canvasElement, userEvent }: StoryContext): Promise<void> => {
  await addingHours(canvasElement);
  await userEvent.click(await screen.findByRole('button', { name: 'Mon: open or closed on Monday' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Opening on Monday: hour' }), '09');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Closing on Monday: hour' }), '18');
  await userEvent.click(button('OK'));
};

export const AddsHoursWithoutTheOtherLines: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await addingHours(canvasElement);
    await within(dialog).findByRole('form', { name: 'Opening hours of Café des Lilas' });
    expect(within(dialog).queryByRole('button', { name: 'Change: Name' })).toBeNull();
  }
};

export const ConfirmsAddedHoursStraightAway: Story = {
  play: async (context) => {
    await mondayHoursAdded(context);
    await expect(await screen.findByRole('heading', { name: 'Send the correction?' })).toBeVisible();
  }
};

export const GoesBackToTheAddedHours: Story = {
  play: async (context) => {
    await mondayHoursAdded(context);
    await context.userEvent.click(await screen.findByRole('button', { name: 'Change' }));
    await expect(await screen.findByRole('form', { name: 'Opening hours of Café des Lilas' })).toBeVisible();
  }
};

export const ClosesWhenAddingHoursIsCancelled: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const dialog = await addingHours(canvasElement);
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
  }
};
