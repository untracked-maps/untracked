import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, Subject } from 'rxjs';
import { expect, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import { cdp, commands, page, userEvent as realUser } from 'vitest/browser';
import { NEVER_ASKED } from './closable';
import {
  ABOUT,
  box,
  type DialogContext as Context,
  handleOf as handle,
  LARGE_SOURCES,
  ON_PHONE,
  ON_LAPTOP as onLargeScreen,
  aboutOpened as opened,
  SHORT_ON_LAPTOP as shortOnLargeScreen,
  sources,
  styleOf as style
} from './dialog-button.story';
import DialogButton from './dialog-button.svelte';

const opens: boolean[] = [];

const toggles: boolean[] = [];

const heard: string[] = [];

const closings = new Subject<void>();

const openings = new Subject<void>();

const openAtStart: boolean[] = [];

const closeButton = ({ canvas }: Context): Element => canvas.getByRole('button', { name: 'Close' });

type Point = readonly [x: number, y: number];

const CONTENT_HEIGHT = 2000;

const MOVED_50 = '0px 50px';

const IN_PLACE = '0px';

const touchAt =
  (target: Element) =>
  ([clientX, clientY]: Point): Touch =>
    new Touch({ identifier: 0, target, clientX, clientY });

const finger = (type: string, on: Element, at: readonly Point[]): boolean =>
  on.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: at.map(touchAt(on)) }));

const dialogSwipe = ({ canvas }: Context): HTMLElement => canvas.getByRole('dialog');

const swiped = ({ canvas }: Context, dy: number, on = 'Sources'): void => {
  const target = on === 'Name' ? canvas.getByRole('textbox', { name: 'Name' }) : canvas.getByText(on);
  finger('touchstart', target, [[100, 300]]);
  finger('touchmove', target, [[100, 300 + dy]]);
};

const lifted = ({ canvas }: Context): boolean => finger('touchend', canvas.getByText('Sources'), []);

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const liftedAfterSlowSwipe = async (context: Context): Promise<void> => {
  await opened(context);
  swiped(context, 50);
  await pause(400);
  lifted(context);
};

const swipedAway = async (context: Context): Promise<void> => {
  await opened(context);
  swiped(context, 120);
  lifted(context);
};

const slidingTo = (context: Context): unknown =>
  dialogSwipe(context)
    .getAnimations()
    .map(({ effect }) => effect)
    .filter((effect) => effect instanceof KeyframeEffect)
    .flatMap((effect) => effect.getKeyframes())
    .at(-1)?.['translate'];

type ContextTouches = StoryContext<ComponentProps<typeof DialogButton>>;

const touch =
  ({ canvas }: ContextTouches) =>
  (type: string, ...ys: readonly number[]): void => {
    const target = canvas.getByText('Credits');
    const touches = ys.map((clientY) => new Touch({ identifier: 1, target, clientX: 50, clientY }));
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, touches }));
  };

const shown = async (context: ContextTouches): Promise<(type: string, ...ys: readonly number[]) => void> => {
  await context.userEvent.click(context.canvas.getByRole('button', { name: 'About' }));
  return touch(context);
};

const NAME = 'What does verified mean?';

const sizeOf = (element: Element): readonly number[] => {
  const { width, height } = element.getBoundingClientRect();
  return [width, height];
};

const closedWithItsButton = async (context: Context): Promise<void> => {
  await opened(context);
  await context.userEvent.click(context.canvas.getByRole('button', { name: 'Close' }));
};

const meta: Meta<typeof DialogButton> = {
  component: DialogButton
};

export default meta;

type Story = StoryObj<typeof DialogButton>;

const MAIN_STORY: Story = {
  args: {
    ...ABOUT,
    children: createRawSnippet(() => ({ render: (): string => '<a href="/privacy">Who sees what</a>' }))
  }
};

const EDGES_STORY: Story = {
  args: { ...ABOUT, children: sources() },
  globals: ON_PHONE
};

const FORMAT_STORY: Story = {
  args: { ...ABOUT, children: LARGE_SOURCES },
  globals: ON_PHONE
};

const HEADING_STORY: Story = {
  args: { ...ABOUT, children: LARGE_SOURCES },
  globals: ON_PHONE
};

const SWIPE_STORY: Story = {
  args: {
    ...ABOUT,
    children: createRawSnippet(() => ({
      render: (): string => `<div style="block-size: ${CONTENT_HEIGHT}px"><p>Sources</p><input aria-label="Name" /></div>`
    }))
  },
  globals: ON_PHONE
};

const TOUCHES_STORY: Story = {
  args: {
    label: 'About',
    title: 'Untracked Maps',
    closeLabel: 'Close',
    icon: createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"></svg>' })),
    children: createRawSnippet(() => ({ render: (): string => '<p>Credits</p>' }))
  },
  globals: { viewport: { value: 'phone' } }
};

const TRIGGER_STORY: Story = {
  args: {
    label: NAME,
    title: 'Verified info',
    closeLabel: 'Close',
    icon: createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"><circle r="1"></circle></svg>' })),
    children: createRawSnippet(() => ({ render: (): string => '<p>Checked on the spot.</p>' }))
  }
};

const FORMAT_SHORT_ON_LARGE_SCREEN: Story = {
  ...FORMAT_STORY,
  ...shortOnLargeScreen,
  globals: { ...FORMAT_STORY.globals, ...shortOnLargeScreen.globals },
  args: { ...FORMAT_STORY.args, ...shortOnLargeScreen.args }
};

const FORMAT_ON_LARGE_SCREEN: Story = {
  ...FORMAT_STORY,
  ...onLargeScreen,
  globals: { ...FORMAT_STORY.globals, ...onLargeScreen.globals },
  args: { ...FORMAT_STORY.args, ...onLargeScreen.args }
};

const HEADING_ON_LARGE_SCREEN: Story = {
  ...HEADING_STORY,
  ...onLargeScreen,
  globals: { ...HEADING_STORY.globals, ...onLargeScreen.globals },
  args: { ...HEADING_STORY.args, ...onLargeScreen.args }
};

const HEADING_SHORT_ON_LARGE_SCREEN: Story = {
  ...HEADING_STORY,
  ...shortOnLargeScreen,
  globals: { ...HEADING_STORY.globals, ...shortOnLargeScreen.globals },
  args: { ...HEADING_STORY.args, ...shortOnLargeScreen.args }
};

export const NamedByItsLabel: Story = {
  ...MAIN_STORY,
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: 'About this map' })).toBeVisible();
  }
};

export const KeepsItsDialogClosedAtFirst: Story = {
  ...MAIN_STORY,
  play: ({ canvas }) => {
    expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  }
};

export const OpensDialogNamedByItsTitleOncePressed: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(context.canvas.getByRole('dialog', { name: 'Untracked Maps' })).toBeVisible());
  }
};

export const OpensItsDialogAsModal: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    expect(context.canvas.getByRole('dialog').matches(':modal')).toBe(true);
  }
};

export const ShowsItsContentInTheDialog: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    await waitFor(() =>
      expect(within(context.canvas.getByRole('dialog')).getByRole('link', { name: 'Who sees what' })).toBeVisible()
    );
  }
};

export const ClosesItsDialogWithTheCloseButton: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await closedWithItsButton(context);
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const ClosesItsDialogWithTheEscapeKey: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    await realUser.keyboard('{Escape}');
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const GivesTheFocusBackToItsButtonOnceTheDialogCloses: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await closedWithItsButton(context);
    await waitFor(() => expect(context.canvas.getByRole('button', { name: 'About this map' })).toHaveFocus());
  }
};

export const DescribesItsDialogWhenGivenDescription: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, description: 'A map that does not track you' },
  play: async (context) => {
    await opened(context);
    await waitFor(() =>
      expect(context.canvas.getByRole('dialog')).toHaveAccessibleDescription('A map that does not track you')
    );
  }
};

export const LeavesItsDialogUndescribedWithoutDescription: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    await expect(context.canvas.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  }
};

export const ShowsNoDescriptionWithoutOne: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await opened(context);
    await expect(within(context.canvas.getByRole('dialog')).queryByRole('paragraph')).not.toBeInTheDocument();
  }
};

export const TellsWhenItsDialogOpens: Story = {
  ...MAIN_STORY,
  args: {
    ...MAIN_STORY.args,
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        opens.push(open);
      }
    }
  },
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(opens).toEqual([true]));
  }
};

export const TellsItsDialogOpensAtOnce: Story = {
  ...MAIN_STORY,
  args: {
    ...MAIN_STORY.args,
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        heard.push(open ? 'opened' : 'closed');
      }
    }
  },
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')?.click();
    expect(heard).toEqual(['opened']);
  }
};

export const TellsWhenItsDialogCloses: Story = {
  ...MAIN_STORY,
  args: {
    ...MAIN_STORY.args,
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        toggles.push(open);
      }
    }
  },
  play: async (context) => {
    await closedWithItsButton(context);
    await waitFor(() => expect(toggles).toEqual([true, false]));
  }
};

export const ShowsItsBadgeBesideItsTitle: Story = {
  ...MAIN_STORY,
  args: {
    ...MAIN_STORY.args,
    badge: createRawSnippet(() => ({ render: (): string => '<span role="img" aria-label="Lock">L</span>' }))
  },
  play: async (context) => {
    const dialog = await opened(context);
    await expect(within(dialog).getByRole('img', { name: 'Lock' })).toBeVisible();
  }
};

export const OpensItsDialogAsModalWhenAskedTo: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, openings },
  play: async ({ canvas }) => {
    openings.next();
    await waitFor(() => expect(canvas.getByRole('dialog').matches(':modal')).toBe(true));
  }
};

export const TellsAgainItsDialogIsOpenOnceItStartsOpen: Story = {
  ...MAIN_STORY,
  args: {
    ...MAIN_STORY.args,
    openings: new BehaviorSubject<void>(undefined),
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        openAtStart.push(open);
      }
    }
  },
  play: async () => {
    await waitFor(() => expect(openAtStart).toEqual([true, true]));
  }
};

export const ClosesItsDialogWhenAskedTo: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, closable: { ...NEVER_ASKED, closings } },
  play: async (context) => {
    await opened(context);
    closings.next();
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const ShowItsHandle12PixelsFromItsTop: Story = {
  ...EDGES_STORY,
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(handle(dialog)).top - box(dialog).top).toBe(12);
  }
};

export const Leave10PixelsBetweenItsHandleAndItsTitle: Story = {
  ...EDGES_STORY,
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(context.canvas.getByRole('heading', { name: 'Untracked Maps' })).top - box(handle(dialog)).bottom).toBe(10);
  }
};

export const Leave22PixelsBelowItsContentOnTopOfTheSafeArea: Story = {
  ...EDGES_STORY,
  beforeEach: async () => {
    await cdp().send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
    return async (): Promise<void> => {
      await cdp().send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
    };
  },
  play: async (context) => {
    const dialog = await opened(context);
    expect(getComputedStyle(dialog).paddingBottom).toBe('56px');
  }
};

export const OnPhoneStandsOnTheBottomOfTheScreen: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(box(await opened(context)).bottom).toBe(844);
  }
};

export const OnPhoneTakesTheWholeWidthOfTheScreen: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(box(await opened(context)).width).toBe(390);
  }
};

export const OnPhoneTakes92PercentOfTheHeightOfTheScreenAtMost: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(Math.round(box(await opened(context)).height)).toBe(776);
  }
};

export const OnPhoneStaysBelowWhatCoversTheTopOfTheScreen: Story = {
  ...FORMAT_STORY,
  beforeEach: ({ canvasElement }) => {
    canvasElement.style.setProperty('--covered-top', '103px');
    return (): void => {
      canvasElement.style.removeProperty('--covered-top');
    };
  },
  play: async (context) => {
    const dialog = await opened(context);

    await waitFor(() => expect(box(dialog).top).toBe(103));
  }
};

export const OnPhoneRoundsItsTopCornersBy22Pixels: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(style(await opened(context)).borderTopLeftRadius).toBe('22px');
  }
};

export const OnPhoneKeepsItsBottomCornersSquare: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(style(await opened(context)).borderBottomRightRadius).toBe('0px');
  }
};

export const OnPhoneShowsHandle38PixelsWide: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(box(handle(await opened(context))).width).toBe(38);
  }
};

export const OnPhoneShowsHandle5PixelsHigh: Story = {
  ...FORMAT_STORY,
  play: async (context) => {
    expect(box(handle(await opened(context))).height).toBe(5);
  }
};

export const StaysAtTheBottomOfPhoneHeldSidewaysOnlyOnNarrowScreen: Story = {
  ...FORMAT_STORY,
  globals: { ...FORMAT_STORY.globals, viewport: { value: 'sidewaysSmallPhone' } },
  play: async (context) => {
    expect(box(await opened(context)).bottom).toBe(360);
  }
};

export const OnLargeScreenStandsInTheMiddleAcross: Story = {
  ...FORMAT_SHORT_ON_LARGE_SCREEN,
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(dialog).left + box(dialog).width / 2).toBe(512);
  }
};

export const OnLargeScreenStandsInTheMiddleDown: Story = {
  ...FORMAT_SHORT_ON_LARGE_SCREEN,
  play: async (context) => {
    const dialog = await opened(context);
    expect(Math.round(box(dialog).top + box(dialog).height / 2)).toBe(384);
  }
};

export const OnLargeScreenIs420PixelsWideAtMost: Story = {
  ...FORMAT_ON_LARGE_SCREEN,
  play: async (context) => {
    expect(box(await opened(context)).width).toBe(420);
  }
};

export const OnLargeScreenLeaves32PixelsOfTheHeightAroundIt: Story = {
  ...FORMAT_ON_LARGE_SCREEN,
  play: async (context) => {
    expect(box(await opened(context)).height).toBe(736);
  }
};

export const OnLargeScreenRoundsItsCornersBy20Pixels: Story = {
  ...FORMAT_ON_LARGE_SCREEN,
  play: async (context) => {
    expect(style(await opened(context)).borderBottomRightRadius).toBe('20px');
  }
};

export const OnLargeScreenLeaves20PixelsAroundItsContent: Story = {
  ...FORMAT_ON_LARGE_SCREEN,
  play: async (context) => {
    expect(style(await opened(context)).padding).toBe('20px 20px 22px');
  }
};

export const OnLargeScreenShowsNoHandle: Story = {
  ...FORMAT_ON_LARGE_SCREEN,
  play: async (context) => {
    expect(style(handle(await opened(context))).display).toBe('none');
  }
};

export const StandsInTheMiddleOfPhoneHeldSideways: Story = {
  ...FORMAT_STORY,
  args: { ...FORMAT_STORY.args, children: sources() },
  globals: { ...FORMAT_STORY.globals, viewport: { value: 'sidewaysPhone' } },
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(dialog).left + box(dialog).width / 2).toBe(422);
  }
};

export const ShowsTheTitleAt19Pixels: Story = {
  ...HEADING_STORY,
  play: async (context) => {
    await opened(context);
    expect(style(context.canvas.getByRole('heading', { name: 'Untracked Maps' })).fontSize).toBe('19px');
  }
};

export const HasRoundCloseButtonOf32Pixels: Story = {
  ...HEADING_STORY,
  play: async (context) => {
    await opened(context);
    expect(box(closeButton(context)).width).toBe(32);
  }
};

export const PutsTheCloseButton12PixelsFromTheTop: Story = {
  ...HEADING_ON_LARGE_SCREEN,
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(closeButton(context)).top - box(dialog).top).toBe(12);
  }
};

export const PutsTheCloseButton12PixelsFromTheRight: Story = {
  ...HEADING_ON_LARGE_SCREEN,
  play: async (context) => {
    const dialog = await opened(context);
    expect(box(dialog).right - box(closeButton(context)).right).toBe(12);
  }
};

export const ClosesTheWindowFrom6PixelsBesideTheCloseButton: Story = {
  ...HEADING_ON_LARGE_SCREEN,
  play: async (context) => {
    await opened(context);
    const { left, top } = box(closeButton(context));
    expect(document.elementFromPoint(left - 5, top - 5)?.closest('button')).toBe(closeButton(context));
  }
};

export const OpensAtOnceWithoutAnimation: Story = {
  ...HEADING_STORY,
  play: async (context) => {
    expect((await opened(context)).getAnimations({ subtree: true })).toHaveLength(0);
  }
};

export const ClosesWhenTheBackdropIsTouched: Story = {
  ...HEADING_SHORT_ON_LARGE_SCREEN,
  play: async (context) => {
    await opened(context);
    await page.elementLocator(document.body).click({ position: { x: 10, y: 10 } });
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const StaysOpenWhenTheWindowItselfIsTouched: Story = {
  ...HEADING_SHORT_ON_LARGE_SCREEN,
  play: async (context) => {
    await opened(context);
    await page.getByText('Sources').click();
    await waitFor(() => expect(context.canvas.getByRole('dialog')).toBeVisible());
  }
};

export const FollowsTheFinger: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await opened(context);
    swiped(context, 50);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ translate: MOVED_50 }));
  }
};

export const FollowsTheFingerAtOnceWithoutAnimation: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await opened(context);
    swiped(context, 50);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ transitionDuration: '0s' }));
  }
};

export const FadesTheBackdropAsItGoesDown: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await opened(context);
    swiped(context, 100);
    await waitFor(() =>
      expect(getComputedStyle(dialogSwipe(context), '::backdrop').backgroundColor).toBe('rgba(0, 0, 0, 0.3)')
    );
  }
};

export const DoesNotMoveWhenTheSwipeStartsFromTextField: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await opened(context);
    swiped(context, 50, 'Name');
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ translate: IN_PLACE }));
  }
};

export const DoesNotMoveWhenItsContentIsNotScrolledToTheTop: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await opened(context);
    dialogSwipe(context).scrollTop = 100;
    swiped(context, 50);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ translate: IN_PLACE }));
  }
};

export const ComesBackWhenLiftedAfterShortAndSlowSwipe: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await liftedAfterSlowSwipe(context);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ translate: IN_PLACE }));
  }
};

export const ComesBackWithSlide: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await liftedAfterSlowSwipe(context);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ transition: 'translate 0.2s' }));
  }
};

export const ClosesWhenLiftedAfterLongSwipe: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await swipedAway(context);
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const SlidesOutOfTheScreenWhenItCloses: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await swipedAway(context);
    await waitFor(() => expect(slidingTo(context)).toBe('0px 100%'));
  }
};

export const StaysOnTheScreenWhileItSlidesOut: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await swipedAway(context);
    expect(dialogSwipe(context).hasAttribute('open')).toBe(true);
  }
};

export const ClosesAtOnceWhenMotionIsReduced: Story = {
  ...SWIPE_STORY,
  beforeEach: async () => {
    await commands.reduceMotion(true);
  },
  play: async (context) => {
    await swipedAway(context);
    await pause(20);
    expect(context.canvas.queryByRole('dialog')).toBeNull();
  }
};

export const OpensAgainWhereItBelongsOnceSwipedAway: Story = {
  ...SWIPE_STORY,
  play: async (context) => {
    await swipedAway(context);
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).toBeNull());
    await opened(context);
    await waitFor(() => expect(dialogSwipe(context)).toHaveStyle({ translate: IN_PLACE }));
  }
};

export const DoesNotMoveWhenTheTouchStartsWithNoFinger: Story = {
  ...TOUCHES_STORY,
  play: async (context) => {
    const fingers = await shown(context);
    fingers('touchstart');
    fingers('touchmove', 400);
    await waitFor(() => expect(context.canvas.getByRole('dialog')).toHaveStyle({ translate: '0px' }));
  }
};

export const KeepsItsPlaceWhenMoveComesWithNoFinger: Story = {
  ...TOUCHES_STORY,
  play: async (context) => {
    const fingers = await shown(context);
    fingers('touchstart', 200);
    fingers('touchmove', 260);
    fingers('touchmove');
    await waitFor(() => expect(context.canvas.getByRole('dialog')).toHaveStyle({ translate: '0px 60px' }));
  }
};

export const ClosesAfterShortAndFastSwipe: Story = {
  ...TOUCHES_STORY,
  play: async (context) => {
    const fingers = await shown(context);
    fingers('touchstart', 200);
    fingers('touchmove', 250);
    fingers('touchend');
    await waitFor(() => expect(context.canvas.queryByRole('dialog')).not.toBeInTheDocument());
  }
};

export const StaysOnTheScreenForMomentWhileItSlidesOut: Story = {
  ...TOUCHES_STORY,
  play: async (context) => {
    const fingers = await shown(context);
    fingers('touchstart', 200);
    fingers('touchmove', 350);
    fingers('touchend');
    await new Promise((resolve) => {
      setTimeout(resolve, 60);
    });
    expect(context.canvas.getByRole('dialog').hasAttribute('open')).toBe(true);
  }
};

export const OnLargeScreenDoesNotMoveWhenSwipedDown: Story = {
  ...TOUCHES_STORY,
  globals: { ...TOUCHES_STORY.globals, viewport: { value: 'laptop' } },
  play: async (context) => {
    const fingers = await shown(context);
    fingers('touchstart', 200);
    fingers('touchmove', 260);
    await waitFor(() => expect(context.canvas.getByRole('dialog')).toHaveStyle({ translate: '0px' }));
  }
};

export const InlineOpensItsDialog: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, trigger: 'inline' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: NAME }));
    await waitFor(() => expect(canvas.getByRole('dialog', { name: 'Verified info' })).toBeVisible());
  }
};

export const InlineIs24PixelsWideAndHigh: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, trigger: 'inline' },
  play: ({ canvas }) => {
    expect(sizeOf(canvas.getByRole('button', { name: NAME }))).toEqual([24, 24]);
  }
};

export const InlineIsTouchedFrom10PixelsAroundIt: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, trigger: 'inline' },
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button', { name: NAME }), '::after').inset).toBe('-10px');
  }
};

export const StaysRoundButtonByDefault: Story = {
  ...TRIGGER_STORY,
  play: ({ canvas }) => {
    expect(sizeOf(canvas.getByRole('button', { name: NAME }))).toEqual([48, 48]);
  }
};

export const IsRoundButtonWhenAsked: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, trigger: 'round' },
  play: ({ canvas }) => {
    expect(sizeOf(canvas.getByRole('button', { name: NAME }))).toEqual([48, 48]);
  }
};

const OPENED_ELSEWHERE: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, trigger: 'none', id: 'about-dialog' }
};

const openerOf = (canvasElement: HTMLElement): HTMLButtonElement => {
  const opener = document.createElement('button');
  opener.textContent = 'Open the credits';
  opener.setAttribute('commandfor', 'about-dialog');
  opener.setAttribute('command', 'show-modal');
  canvasElement.append(opener);
  return opener;
};

export const ShowsNoButtonWhenOpenedElsewhere: Story = {
  ...OPENED_ELSEWHERE,
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button', { name: 'About this map' })).not.toBeInTheDocument();
  }
};

export const OpensFromAnyButtonThatNamesItsDialog: Story = {
  ...OPENED_ELSEWHERE,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(openerOf(canvasElement));
    await waitFor(() => expect(canvas.getByRole('dialog', { name: 'Untracked Maps' })).toBeVisible());
  }
};

export const ShowsRoundButtonWithoutIconWhenGivenNone: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, icon: undefined },
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: NAME }).querySelector('svg')).toBeNull();
  }
};

export const ShowsAnInlineButtonWithoutIconWhenGivenNone: Story = {
  ...TRIGGER_STORY,
  args: { ...TRIGGER_STORY.args, icon: undefined, trigger: 'inline' },
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: NAME }).querySelector('svg')).toBeNull();
  }
};

export const StaysOpenUnderDoubleClickOnItsButton: Story = {
  ...MAIN_STORY,
  ...onLargeScreen,
  play: async ({ canvas }) => {
    await realUser.dblClick(canvas.getByRole('button', { name: 'About this map' }));
    await expect(canvas.getByRole('dialog', { name: 'Untracked Maps' })).toBeVisible();
  }
};

const heights: number[] = [];

const OVER_SHEET: Story = {
  args: {
    ...ABOUT,
    children: sources(),
    look: 'sheet',
    onHeight: (height: number): void => {
      heights.push(height);
    }
  }
};

export const TellsHowMuchOfThePhoneItCovers: Story = {
  ...OVER_SHEET,
  globals: ON_PHONE,
  play: async (context) => {
    const dialog = await opened(context);
    await waitFor(() => expect(heights.at(-1)).toBe(dialog.offsetHeight));
  }
};

export const CoversNoPartOfLargeScreen: Story = {
  ...OVER_SHEET,
  ...onLargeScreen,
  args: { ...OVER_SHEET.args },
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(heights.at(-1)).toBe(0));
  }
};

export const TakesThePlaceOfTheSheetUnderIt: Story = {
  ...OVER_SHEET,
  globals: ON_PHONE,
  play: async (context) => {
    const sheet = document.createElement('div');
    sheet.dataset['sheetOpen'] = 'true';
    context.canvasElement.append(sheet);
    await opened(context);
    await expect(sheet).toHaveStyle({ opacity: '0' });
  }
};
