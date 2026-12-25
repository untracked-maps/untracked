import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, screen, waitFor } from 'storybook/test';
import { page } from 'vitest/browser';
import type { Ask, Reviewing } from '../../domain/review-place';
import ReviewWindow from './review-window.slot.svelte';

const asks: Ask[] = [];

const onAsk = (ask: Ask): void => {
  asks.push(ask);
};

const IDLE: Reviewing = { status: 'idle' };

const YOURS = { rating: 3, text: 'Rather good.', author: 'Blackbird of the park', photos: [] };

const WINDOW = 'Café des Lilas';

const ADD_PHOTO = /Add a photo/u;

const TELL_US = /Tell us/u;

const NICKNAME = /Nickname/u;

const JPEG = /^data:image\/jpeg;base64,/u;

const openerOf = (canvasElement: HTMLElement, rating?: number): HTMLButtonElement => {
  const opener = document.createElement('button');
  opener.textContent = 'Open';
  opener.setAttribute('commandfor', 'review-window');
  opener.setAttribute('command', 'show-modal');
  if (rating !== undefined) {
    opener.dataset['rating'] = String(rating);
  }
  canvasElement.append(opener);
  return opener;
};

const opened = (canvasElement: HTMLElement, rating?: number): Promise<HTMLElement> => {
  openerOf(canvasElement, rating).click();
  return screen.findByRole('dialog', { name: WINDOW });
};

const button = (name: string): HTMLElement => screen.getByRole('button', { name });

const photoOf = (type: string, width = 40): Promise<File> => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 30;
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(new File([blob ?? ''], 'photo.png', { type })), type);
  });
};

const chosen = (files: readonly File[]): void => {
  const input = screen.getByLabelText(ADD_PHOTO);
  const transfer = new DataTransfer();
  files.map((file) => transfer.items.add(file));
  if (input instanceof HTMLInputElement) {
    input.files = transfer.files;
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

const lastAsk = (): Ask | undefined => asks.at(-1);

const photosAsked = (): readonly string[] => {
  const ask = lastAsk();
  return ask?.kind === 'publish' ? ask.draft.photos : [];
};

const meta: Meta<typeof ReviewWindow> = {
  component: ReviewWindow,
  args: {
    opens: 'review-window',
    name: WINDOW,
    place: 'cafe-des-lilas',
    yours: undefined,
    reviewing: of(IDLE),
    onAsk
  }
};

export default meta;

const NO_WORDS = /^$/u;

type Story = StoryObj<typeof ReviewWindow>;

export const OpensWithTheRatingTouched: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    await expect(screen.getByRole('radio', { name: '4 stars out of 5' })).toBeChecked();
  }
};

export const OpensWithOneStarNamedInTheSingular: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 1);
    await expect(screen.getByRole('radio', { name: '1 star out of 5' })).toBeChecked();
  }
};

export const FillsTheStarsUpToTheRating: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement, 3);
    expect(dialog.querySelectorAll('label.filled')).toHaveLength(3);
  }
};

export const SaysWhatItAsksUnderTheNameOfThePlace: Story = {
  play: async ({ canvasElement }) => {
    await expect(await opened(canvasElement, 3)).toHaveAccessibleDescription('Your review');
  }
};

export const TellsWhatAnEmptyNicknameGives: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 3);
    await expect(screen.getByRole('textbox', { name: NICKNAME })).toHaveAttribute('placeholder', 'Anonymous');
  }
};

export const DrawsTheStarsWithoutWords: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 3);
    await expect(screen.getByRole('group', { name: 'Your rating' })).toHaveTextContent(NO_WORDS);
  }
};

export const RefusesToPublishWithoutRating: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await expect(button('Publish')).toBeDisabled();
  }
};

export const ChangesTheRatingWhenAnotherStarIsChosen: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement, 2);
    await userEvent.click(screen.getByRole('radio', { name: '5 stars out of 5' }));
    await userEvent.click(button('Publish'));
    expect(lastAsk()).toEqual({
      kind: 'publish',
      id: 'cafe-des-lilas',
      draft: { rating: 5, text: '', author: '', photos: [] }
    });
  }
};

export const PublishesTheTextAndTheNickname: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement, 4);
    await userEvent.type(screen.getByRole('textbox', { name: TELL_US }), 'Quiet terrace.');
    await userEvent.type(screen.getByRole('textbox', { name: NICKNAME }), 'Owl');
    await userEvent.click(button('Publish'));
    expect(lastAsk()).toEqual({
      kind: 'publish',
      id: 'cafe-des-lilas',
      draft: { rating: 4, text: 'Quiet terrace.', author: 'Owl', photos: [] }
    });
  }
};

export const GeneratesNickname: Story = {
  args: { random: (): number => 0 },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement, 4);
    await userEvent.click(button('Generate'));
    await expect(screen.getByRole('textbox', { name: NICKNAME })).toHaveValue('Héron du canal');
  }
};

export const GeneratesNicknameAtRandomByDefault: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement, 4);
    await userEvent.click(button('Generate'));
    await expect(screen.getByRole('textbox', { name: NICKNAME })).not.toHaveValue('');
  }
};

export const LimitsTheTextToOneThousandCharacters: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    await expect(screen.getByRole('textbox', { name: TELL_US })).toHaveAttribute('maxlength', '1000');
  }
};

export const LimitsTheNicknameToFortyCharacters: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    await expect(screen.getByRole('textbox', { name: NICKNAME })).toHaveAttribute('maxlength', '40');
  }
};

export const SaysTheReviewStaysOnTheDevice: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    await expect(screen.getByText('Trial: your review stays on this device. It is sent nowhere.')).toBeVisible();
  }
};

export const AsksNothingForAnUnknownPlace: Story = {
  args: { place: undefined },
  play: async ({ canvasElement, userEvent }) => {
    asks.length = 0;
    await opened(canvasElement, 4);
    await userEvent.click(button('Publish'));
    expect(asks).toEqual([]);
  }
};

export const OffersNoDeletionForNewReview: Story = {
  args: { yours: YOURS },
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 5);
    await expect(screen.queryByRole('button', { name: 'Delete my review' })).not.toBeInTheDocument();
  }
};

export const EditsTheVisitorsReview: Story = {
  args: { yours: YOURS },
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await expect(screen.getByRole('textbox', { name: TELL_US })).toHaveValue('Rather good.');
  }
};

export const EditsReviewWithoutTextNorNickname: Story = {
  args: { yours: { rating: 2, photos: [] } },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Publish'));
    expect(lastAsk()).toEqual({
      kind: 'publish',
      id: 'cafe-des-lilas',
      draft: { rating: 2, text: '', author: '', photos: [] }
    });
  }
};

export const AsksBeforeDeleting: Story = {
  args: { yours: YOURS },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Delete my review'));
    await expect(screen.getByRole('group', { name: 'Delete your review?' })).toBeVisible();
  }
};

export const DeletesOnceConfirmed: Story = {
  args: { yours: YOURS },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Delete my review'));
    await userEvent.click(button('Delete'));
    expect(lastAsk()).toEqual({ kind: 'remove', id: 'cafe-des-lilas' });
  }
};

export const KeepsTheReviewWhenDeletionIsCancelled: Story = {
  args: { yours: YOURS },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Delete my review'));
    await userEvent.click(button('Cancel'));
    await expect(button('Delete my review')).toBeVisible();
  }
};

export const DeletesNothingForAnUnknownPlace: Story = {
  args: { yours: YOURS, place: undefined },
  play: async ({ canvasElement, userEvent }) => {
    asks.length = 0;
    await opened(canvasElement);
    await userEvent.click(button('Delete my review'));
    await userEvent.click(button('Delete'));
    expect(asks).toEqual([]);
  }
};

const sendingWindow = (): BehaviorSubject<Reviewing> => new BehaviorSubject<Reviewing>(IDLE);

const SENDING = sendingWindow();

export const SaysWhileSending: Story = {
  args: { reviewing: SENDING },
  play: async ({ canvasElement, userEvent }) => {
    SENDING.next(IDLE);
    await opened(canvasElement, 4);
    await userEvent.click(button('Publish'));
    SENDING.next({ status: 'sending' });
    await expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled();
  }
};

const FAILING = sendingWindow();

export const SaysWhenSendingFailed: Story = {
  args: { reviewing: FAILING },
  play: async ({ canvasElement, userEvent }) => {
    FAILING.next(IDLE);
    await opened(canvasElement, 4);
    await userEvent.click(button('Publish'));
    FAILING.next({ status: 'failed', kind: 'publish' });
    await expect(await screen.findByRole('alert')).toHaveTextContent('Could not send it for now. Try again.');
  }
};

const ALREADY_FAILED = sendingWindow();

export const IgnoresFailureItDidNotAskFor: Story = {
  args: { reviewing: ALREADY_FAILED },
  play: async ({ canvasElement }) => {
    ALREADY_FAILED.next({ status: 'failed', kind: 'publish' });
    await opened(canvasElement, 4);
    await expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  }
};

const PUBLISHING = sendingWindow();

export const ClosesOncePublished: Story = {
  args: { reviewing: PUBLISHING },
  play: async ({ canvasElement, userEvent }) => {
    PUBLISHING.next(IDLE);
    const dialog = await opened(canvasElement, 4);
    await userEvent.click(button('Publish'));
    PUBLISHING.next({ status: 'published', id: 'cafe-des-lilas' });
    await waitFor(() => expect(dialog).not.toBeVisible());
  }
};

const REMOVING = sendingWindow();

export const ClosesOnceDeleted: Story = {
  args: { reviewing: REMOVING, yours: YOURS },
  play: async ({ canvasElement, userEvent }) => {
    REMOVING.next(IDLE);
    const dialog = await opened(canvasElement);
    await userEvent.click(button('Delete my review'));
    await userEvent.click(button('Delete'));
    REMOVING.next({ status: 'removed', id: 'cafe-des-lilas' });
    await waitFor(() => expect(dialog).not.toBeVisible());
  }
};

const ELSEWHERE = sendingWindow();

export const StaysOpenWhenAnotherReviewIsPublished: Story = {
  args: { reviewing: ELSEWHERE },
  play: async ({ canvasElement }) => {
    ELSEWHERE.next(IDLE);
    const dialog = await opened(canvasElement, 4);
    ELSEWHERE.next({ status: 'published', id: 'cafe-des-lilas' });
    await expect(dialog).toBeVisible();
  }
};

export const IgnoresCommandForAnotherElement: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    canvasElement.dispatchEvent(new Event('command'));
    await expect(screen.getByRole('radio', { name: '4 stars out of 5' })).toBeChecked();
  }
};

export const IgnoresCommandWithoutSource: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement, 4);
    dialog.dispatchEvent(new Event('command'));
    await waitFor(() => expect(button('Publish')).toBeDisabled());
  }
};

export const AddsPhoto: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    chosen([await photoOf('image/png')]);
    await expect(await screen.findByRole('img', { name: 'Your photo 1' })).toBeVisible();
  }
};

export const AddsTheSamePhotoOnce: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    chosen([await photoOf('image/png')]);
    const [first] = await screen.findAllByRole('img', { name: 'Your photo 1' });
    chosen([await photoOf('image/png')]);
    chosen([await photoOf('image/png', 20)]);
    const second = await screen.findByRole('img', { name: 'Your photo 2' });
    expect(second.getAttribute('src')).not.toBe(first?.getAttribute('src'));
  }
};

export const PublishesThePhotoAsJpeg: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement, 4);
    chosen([await photoOf('image/png')]);
    await screen.findByRole('img', { name: 'Your photo 1' });
    await userEvent.click(button('Publish'));
    expect(photosAsked()[0]).toMatch(JPEG);
  }
};

export const RefusesFileThatIsNotImage: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    chosen([new File(['text'], 'notes.txt', { type: 'text/plain' })]);
    await expect(await screen.findByRole('alert')).toHaveTextContent('This file is not an image.');
  }
};

export const IgnoresAnEmptyChoice: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    chosen([]);
    await expect(screen.queryByRole('img', { name: 'Your photo 1' })).not.toBeInTheDocument();
  }
};

const PHOTOS = ['data:image/jpeg;base64,AA==', 'data:image/jpeg;base64,AQ==', 'data:image/jpeg;base64,Ag=='];

export const RemovesPhoto: Story = {
  args: { yours: { ...YOURS, photos: PHOTOS } },
  play: async ({ canvasElement, userEvent }) => {
    await opened(canvasElement);
    await userEvent.click(button('Remove photo 2'));
    expect(screen.getAllByRole('img').map((image) => image.getAttribute('src'))).toEqual([PHOTOS[0], PHOTOS[2]]);
  }
};

export const AddsNoMoreThanFourPhotos: Story = {
  args: { yours: { ...YOURS, photos: PHOTOS } },
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    chosen([await photoOf('image/png')]);
    await screen.findByRole('img', { name: 'Your photo 4' });
    await expect(screen.queryByLabelText(ADD_PHOTO)).not.toBeInTheDocument();
  }
};

export const SaysThePhotosStayOnTheDevice: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement, 4);
    await expect(screen.getByText('Reduced and without its GPS position. It stays on this device.')).toBeVisible();
  }
};

export const KeepsItsMarginOnNarrowPhone: Story = {
  play: async ({ canvasElement }) => {
    await page.viewport(320, 568);
    const dialog = await opened(canvasElement, 4);
    const margin = dialog.getBoundingClientRect().right - button('Generate').getBoundingClientRect().right;
    expect(margin).toBeGreaterThanOrEqual(20);
  }
};

const answeredAsks = new BehaviorSubject<{ readonly place: string; readonly rating: number } | undefined>({
  place: 'cafe-des-lilas',
  rating: 2
});

export const OpensWithTheRatingAskedForThePlace: Story = {
  args: { asks: of({ place: 'cafe-des-lilas', rating: 4 }) },
  play: async () => {
    await expect(await screen.findByRole('radio', { name: '4 stars out of 5' })).toBeChecked();
  }
};

export const StaysClosedForTheRatingOfAnotherPlace: Story = {
  args: { asks: of({ place: 'librairie-du-canal', rating: 4 }) },
  play: async () => {
    await expect(screen.queryByRole('dialog', { name: WINDOW })).not.toBeInTheDocument();
  }
};

export const TellsThatTheAskedRatingIsOpened: Story = {
  args: { asks: answeredAsks, onAsked: (): void => answeredAsks.next(undefined) },
  play: async () => {
    await waitFor(() => expect(answeredAsks.value).toBeUndefined());
  }
};
