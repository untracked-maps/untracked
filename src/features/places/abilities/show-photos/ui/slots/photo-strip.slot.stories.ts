import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, waitFor } from 'storybook/test';
import { commands, page } from 'vitest/browser';
import { NEVER_ASKED } from '#libraries/design/closable';
import type { Photos } from '../../domain/show-photos';
import PhotoStrip from './photo-strip.slot.svelte';

const NAME = 'Café de Flore';

const IMAGE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>')}`;

const THREE: Photos = ['photos/cafe-01.svg', 'photos/cafe-02.svg', 'photos/cafe-03.svg'];

const FIRST = `Photo 1 of 3 of ${NAME}`;

const ratioOf = (element: Element): number => {
  const { width, height } = element.getBoundingClientRect();
  return height / width;
};

type Context = Parameters<NonNullable<Story['play']>>[0];

const inViewport = (element: Element): boolean => {
  const { left, right } = element.getBoundingClientRect();
  return left >= 0 && right <= innerWidth;
};

const openedAt = async (rank: number, { canvas, userEvent }: Context): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: `Photo ${rank} of 3 of ${NAME}` }));
  await screen.findByRole('dialog');
};

const closings = new Subject<void>();

const toggles: boolean[] = [];

const toggled = (open: boolean): void => {
  toggles.push(open);
};

const nextFromTheFirst: Story['play'] = async (context) => {
  const { userEvent } = context;
  await openedAt(1, context);
  await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
  await waitFor(() => expect(screen.getByText('2 / 3')).toBeVisible());
};

const meta: Meta<typeof PhotoStrip> = {
  component: PhotoStrip,
  args: { photos: of(THREE), name: NAME, source: (): string => IMAGE }
};

export default meta;

type Story = StoryObj<typeof PhotoStrip>;

const INVIEWER_STORY: Story = {
  args: {
    photos: of(['photos/cafe-01.svg', 'photos/cafe-02.svg', 'photos/cafe-03.svg']),
    name: NAME,
    source: (): string => IMAGE
  }
};

const inViewer = (story: Story): Story => ({
  ...INVIEWER_STORY,
  ...story,
  args: { ...INVIEWER_STORY.args, ...story.args }
});

export const ShowsCardForEachPhoto: Story = {
  play: ({ canvas }) => {
    expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  }
};

export const NamesEachCardAfterItsPlaceAndItsRank: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: `Photo 2 of 3 of ${NAME}` })).toBeVisible());
  }
};

export const IsAbsentWhenThePlaceHasNoPhoto: Story = {
  args: { photos: of([]) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('ul')).toBeNull();
  }
};

export const MakesCardLittleHigherThanWide: Story = {
  play: ({ canvas }) => {
    expect(ratioOf(canvas.getByRole('button', { name: FIRST }))).toBeCloseTo(1.1, 2);
  }
};

export const Shows215CardsInItsWidth: Story = {
  play: ({ canvas }) => {
    const strip = canvas.getByRole('list', { name: `Photos of ${NAME}` }).getBoundingClientRect().width - 32;
    expect(canvas.getByRole('button', { name: FIRST }).getBoundingClientRect().width).toBeCloseTo((strip - 8) / 2.15, 1);
  }
};

export const ShowsSinglePhotoAcrossItsWidth16By10: Story = {
  args: { photos: of(['photos/cafe-01.svg']) },
  play: ({ canvas }) => {
    expect(ratioOf(canvas.getByRole('button', { name: `Photo 1 of 1 of ${NAME}` }))).toBeCloseTo(0.625, 2);
  }
};

export const RoundsTheCornersOfCardBy18Px: Story = {
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button', { name: FIRST })).borderRadius).toBe('18px');
  }
};

export const WritesNoSourceOnCard: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: FIRST }).textContent.trim()).toBe('');
  }
};

export const LetsTheSheetStayStillWhenItScrollsSideways: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: `Photos of ${NAME}` })).toHaveAttribute('data-sheet-sideways');
  }
};

export const BreathesWhilePhotoLoads: Story = {
  args: { source: (): string => 'photos/never-there.svg' },
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button', { name: FIRST })).animationName).toContain('breathe');
  }
};

export const DoesNotBreatheWhenMotionIsReduced: Story = {
  args: { source: (): string => 'photos/never-there.svg' },
  beforeEach: async () => {
    await commands.reduceMotion(true);
  },
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button', { name: FIRST })).animationName).toBe('none');
  }
};

export const FadesPhotoInOnceLoaded: Story = {
  play: async ({ canvas }) => {
    const card = canvas.getByRole('button', { name: FIRST });
    await waitFor(() => expect(getComputedStyle(card.querySelector('img') ?? card).opacity).toBe('1'));
  }
};

export const OpensThePhotosInFullScreenWhenCardIsTouched: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: `Photo 2 of 3 of ${NAME}` }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: `Photos of ${NAME}` })).toBeVisible());
  }
};

export const CountThePhotoShown: Story = inViewer({
  play: async (context) => {
    await openedAt(2, context);
    await waitFor(() => expect(screen.getByText('2 / 3')).toBeVisible());
  }
});

export const ShowThePhotoTouched: Story = inViewer({
  play: async (context) => {
    await openedAt(3, context);
    await waitFor(() => expect(inViewport(screen.getByRole('img', { name: `Photo 3 of 3 of ${NAME}` }))).toBe(true));
  }
});

export const CreditEveryPhotoAsSample: Story = inViewer({
  play: async (context) => {
    await openedAt(1, context);
    await waitFor(() => expect(screen.getByText('Sample image')).toBeVisible());
  }
});

export const AreOnBlack: Story = inViewer({
  play: async (context) => {
    await openedAt(1, context);
    expect(getComputedStyle(screen.getByRole('dialog')).backgroundColor).toBe('rgb(0, 0, 0)');
  }
});

export const CloseWhenAskedTo: Story = inViewer({
  args: { closable: { ...NEVER_ASKED, closings } },
  play: async (context) => {
    await openedAt(1, context);
    closings.next();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
});

export const CloseWithTheirRoundButton: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(1, context);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
});

export const TellWhenTheyOpen: Story = inViewer({
  args: { closable: { ...NEVER_ASKED, onToggle: toggled } },
  play: async (context) => {
    await openedAt(1, context);
    expect(toggles).toEqual([true]);
  }
});

export const OfferNoPreviousPhotoBeforeTheFirst: Story = inViewer({
  play: async (context) => {
    await openedAt(1, context);
    expect(screen.queryByRole('button', { name: 'Previous photo' })).toBeNull();
  }
});

export const OfferNoNextPhotoAfterTheLast: Story = inViewer({
  play: async (context) => {
    await openedAt(3, context);
    expect(screen.queryByRole('button', { name: 'Next photo' })).toBeNull();
  }
});

export const GoOnWithTheNextPhotoButton: Story = inViewer({
  play: nextFromTheFirst
});

export const GoBackWithThePreviousPhotoButton: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(3, context);
    await userEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
    await waitFor(() => expect(screen.getByText('2 / 3')).toBeVisible());
  }
});

export const FollowTheRightArrow: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(1, context);
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(screen.getByText('2 / 3')).toBeVisible());
  }
});

export const StayOnTheLastPhotoWithTheRightArrow: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(3, context);
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(screen.getByText('3 / 3')).toBeVisible());
  }
});

export const FollowTheLeftArrow: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(2, context);
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(screen.getByText('1 / 3')).toBeVisible());
  }
});

export const IgnoreAnotherKey: Story = inViewer({
  play: async (context) => {
    const { userEvent } = context;
    await openedAt(2, context);
    await userEvent.keyboard('a');
    await waitFor(() => expect(screen.getByText('2 / 3')).toBeVisible());
  }
});

const trackScrolling = async (context: Context): Promise<string> => {
  await openedAt(1, context);
  return getComputedStyle(screen.getByRole('dialog').querySelector('.track') ?? document.body).scrollBehavior;
};

export const SlidesToTheNextPhoto: Story = inViewer({
  play: async (context) => {
    expect(await trackScrolling(context)).toBe('smooth');
  }
});

export const JumpToTheNextPhotoWhenMotionIsReduced: Story = inViewer({
  beforeEach: async () => {
    await commands.reduceMotion(true);
  },
  play: async (context) => {
    expect(await trackScrolling(context)).toBe('auto');
  }
});

type At = readonly [x: number, y: number];

type Step = readonly [string, ...At[]];

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>')}`;

const dialog = (): Element => screen.getByRole('dialog');

const finger = (type: string, ...points: readonly At[]): boolean => {
  const target = dialog();
  const touches = points.map(([clientX, clientY], identifier) => new Touch({ identifier, target, clientX, clientY }));
  return target.dispatchEvent(new TouchEvent(type, { bubbles: true, touches }));
};

const fingered = (...steps: readonly Step[]): readonly boolean[] => steps.map(([type, ...points]) => finger(type, ...points));

const drawn = (property: string): string => getComputedStyle(dialog()).getPropertyValue(property);

const currentPhoto = (): Element => dialog().querySelector('.current img') ?? document.body;

const PINCHED: readonly Step[] = [
  ['touchstart', [150, 300], [250, 300]],
  ['touchmove', [100, 300], [300, 300]]
];

const keyed = (key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  dialog().dispatchEvent(event);
  return event;
};

const TOUCHING_STORY: Story = {
  args: { photos: of(['photos/sight-01.svg', 'photos/sight-02.svg']), name: 'Musée Rodin', source: (): string => PICTURE },
  beforeEach: async () => {
    await page.viewport(412, 915);
  }
};

const touching = (story: Story): Story => ({
  ...TOUCHING_STORY,
  ...story,
  args: { ...TOUCHING_STORY.args, ...story.args }
});

const shownForTouch = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: 'Photo 1 of 2 of Musée Rodin' }));
  await screen.findByRole('dialog', { name: 'Photos of Musée Rodin' });
};

export const ClosesThemWhenSwipedDownPast110Px: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(['touchstart', [200, 300]], ['touchmove', [200, 320]], ['touchmove', [200, 450]], ['touchend']);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
});

export const FadesThePhotoSwipedDown: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(['touchstart', [200, 300]], ['touchmove', [200, 550]]);
    await waitFor(() => expect(drawn('--fade')).toBe('0.5'));
  }
});

export const ZoomsPhotoTouchedTwice: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(['touchstart', [200, 300]], ['touchend'], ['touchstart', [200, 300]]);
    await waitFor(() => expect(drawn('--zoom')).toBe('2.5'));
  }
});

export const ZoomsPhotoPinched: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(...PINCHED);
    await waitFor(() => expect(drawn('--zoom')).toBe('2'));
  }
});

export const MovesZoomedPhotoWithTheFinger: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(...PINCHED, ['touchend', [300, 300]], ['touchmove', [280, 300]]);
    await waitFor(() => expect(drawn('--pan-x')).toBe('-20px'));
  }
});

export const MovesThePhotoAtOnceWhileItIsSwipedDown: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(['touchstart', [200, 300]], ['touchmove', [200, 400]]);
    await waitFor(() => expect(getComputedStyle(currentPhoto()).transitionDuration).toBe('0s'));
  }
});

export const KeepsZoomedPhotoFromScrolling: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(...PINCHED);
    await waitFor(() => expect(getComputedStyle(dialog().querySelector('.track') ?? document.body).touchAction).toBe('none'));
  }
});

export const ForgetsTheZoomOfPhotoLeft: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(...PINCHED, ['touchend']);
    await context.userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    await waitFor(() => expect(drawn('--zoom')).toBe('1'));
  }
});

export const ForgetsTheZoomWhenClosed: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    fingered(...PINCHED);
    await context.userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await shownForTouch(context);
    await waitFor(() => expect(drawn('--zoom')).toBe('1'));
  }
});

export const KeepTheArrowsForThemselves: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    expect(keyed('ArrowRight').defaultPrevented).toBe(true);
  }
});

export const LeaveTheOtherKeysAlone: Story = touching({
  play: async (context) => {
    await shownForTouch(context);
    expect(keyed('a').defaultPrevented).toBe(false);
  }
});

const ofAnotherPlace = new BehaviorSubject<Photos>(THREE);

export const StartsAgainFromTheFirstPhotoOfAnotherPlace: Story = {
  args: { photos: ofAnotherPlace },
  play: async ({ canvas }) => {
    const strip = canvas.getByRole('list');
    strip.scrollTo({ left: strip.scrollWidth, behavior: 'instant' });
    expect(strip.scrollLeft).toBeGreaterThan(0);
    ofAnotherPlace.next(['photos/musee-01.svg', 'photos/musee-02.svg', 'photos/musee-03.svg']);
    await waitFor(() => expect(strip.scrollLeft).toBe(0));
  }
};
