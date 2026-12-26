import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { Subject } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { type ComponentProps, createRawSnippet, mount as mountComponent, unmount as unmountComponent } from 'svelte';
import { commands, page } from 'vitest/browser';
import {
  clicked,
  dragged,
  finger,
  FULL as full,
  ON_PHONE,
  pause,
  SHEET_LABELS,
  type SheetContext,
  SIDEWAYS_SHEET,
  scrollerIn as scroller,
  scrollerIn,
  sheetIn as sheet,
  sheetContent,
  sheetIn,
  sheetTall,
  sheetShown as shown,
  sheetTall as tall,
  pause as waited,
  wheeled
} from './bottom-sheet.story';
import BottomSheet from './bottom-sheet.svelte';
import GLOBAL_STYLES from './global.css?inline';

const WITH_ACTIONS = sheetContent(
  2000,
  '<p style="block-size: 100px; margin: 0">Details</p><p data-sheet-actions style="margin: 0">Actions</p>'
);

const sheetMain = sheetIn;

const scrollerMain = (context: SheetContext): HTMLElement => scrollerIn(context);

const tallMain = sheetContent;

const sheetLife = sheetIn;

const tallLife = sheetTall;

const swipeDown = (context: SheetContext, by: number): void => {
  const target = scrollerIn(context);
  const touchAt = (clientY: number): Touch => new Touch({ identifier: 0, target, clientX: 100, clientY });
  target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touchAt(700)] }));
  target.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [touchAt(700 + by)] }));
  target.dispatchEvent(new TouchEvent('touchend', { bubbles: true }));
};

const pauseLife = (): Promise<void> => waited(200);

const recorded =
  <Value>(values: Value[]) =>
  (value: Value): void => {
    values.push(value);
  };

const closedOnce: string[] = [];

const closedAfterSwipeUp: string[] = [];

const shownHeights: number[] = [];

const largeScreenHeights: number[] = [];

const coveredHeights: number[] = [];

const goneHeights: number[] = [];

const closable = (closes: string[]): Story => ({
  args: { opening: 'peek', onClose: (): void => recorded(closes)('closed') }
});

const content = sheetContent;

const sheetNotice = sheetIn;

const barEndingAt104 = (): (() => void) => {
  const bar = document.createElement('div');
  bar.setAttribute('data-notice-under', '');
  bar.setAttribute('style', 'position: fixed; inset: 0 0 auto; block-size: 104px');
  document.body.append(bar);
  return (): void => bar.remove();
};

const inTheStylesOfTheApp = (): (() => void) => {
  const styles = document.createElement('style');
  styles.textContent = GLOBAL_STYLES;
  document.head.prepend(styles);
  return (): void => styles.remove();
};

const sheetPanel = sheetIn;

type Context = StoryContext<ComponentProps<typeof BottomSheet>>;

const swiped = (from: Element, fromY: number, toY: number): void => {
  const at = (clientY: number): Touch => new Touch({ identifier: 0, target: from, clientX: 120, clientY });
  from.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [at(fromY)] }));
  from.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [at(toY)] }));
};

const heightAfterSwipeOn = async ({ canvas }: Context, text: string): Promise<'still' | 'moved'> => {
  const panel = canvas.getByText('Opening hours').closest<HTMLElement>('.sheet') ?? document.body;
  await waitFor(() => expect(panel.style.getPropertyValue('--sheet-height')).not.toBe(''));
  const before = panel.style.getPropertyValue('--sheet-height');
  swiped(canvas.getByText(text), 500, 380);
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
  return before === panel.style.getPropertyValue('--sheet-height') ? 'still' : 'moved';
};

const meta: Meta<typeof BottomSheet> = {
  component: BottomSheet
};

export default meta;

type Story = StoryObj<typeof BottomSheet>;

const MAIN_STORY: Story = {
  args: { ...SHEET_LABELS, children: sheetContent(2000) },
  globals: ON_PHONE
};

const GESTURES_STORY: Story = {
  args: SIDEWAYS_SHEET,
  globals: ON_PHONE
};

const LIFE_STORY: Story = {
  args: { ...SHEET_LABELS, children: sheetContent(2000) },
  globals: ON_PHONE
};

const LIFTED_STORY: Story = {
  args: SIDEWAYS_SHEET,
  globals: ON_PHONE
};

const NOTICE_STORY: Story = {
  args: { ...SHEET_LABELS, opening: 'full' },
  globals: { viewport: { value: 'lowPhone' } },
  beforeEach: barEndingAt104
};

const PANEL_STORY: Story = {
  args: { ...SHEET_LABELS, children: sheetContent(2000) },
  globals: { viewport: { value: 'desktop' } }
};

const WINDOW_STORY: Story = {
  args: {
    growLabel: 'Grow',
    contentLabel: 'Sheet content',
    reduceLabel: 'Reduce',
    children: createRawSnippet(() => ({
      render: (): string => '<div><p>Opening hours</p><dialog><p>Photo 1 of 3</p></dialog></div>'
    }))
  },
  globals: { viewport: { value: 'phone' } }
};

const GESTURES_FULL: Story = {
  ...GESTURES_STORY,
  ...full,
  globals: { ...GESTURES_STORY.globals, ...full.globals },
  args: { ...GESTURES_STORY.args, ...full.args }
};

const LIFE_CLOSABLE_CLOSED_ONCE: Story = {
  ...LIFE_STORY,
  ...closable(closedOnce),
  globals: { ...LIFE_STORY.globals, ...closable(closedOnce).globals },
  args: { ...LIFE_STORY.args, ...closable(closedOnce).args }
};

const LIFE_CLOSABLE: Story = {
  ...LIFE_STORY,
  ...closable([]),
  globals: { ...LIFE_STORY.globals, ...closable([]).globals },
  args: { ...LIFE_STORY.args, ...closable([]).args }
};

const LIFE_CLOSABLE_CLOSED_AFTER_SWIPE_UP: Story = {
  ...LIFE_STORY,
  ...closable(closedAfterSwipeUp),
  globals: { ...LIFE_STORY.globals, ...closable(closedAfterSwipeUp).globals },
  args: { ...LIFE_STORY.args, ...closable(closedAfterSwipeUp).args }
};

const LIFTED_FULL: Story = {
  ...LIFTED_STORY,
  ...full,
  globals: { ...LIFTED_STORY.globals, ...full.globals },
  args: { ...LIFTED_STORY.args, ...full.args }
};

export const ShowsItsContent: Story = {
  ...MAIN_STORY,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('Details')).toBeVisible());
  }
};

export const FixedAlongTheBottomOfTheScreen: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ position: 'fixed', bottom: '0px' }));
  }
};

export const OpensOn46PercentOfTheScreen: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ blockSize: '388px' }));
  }
};

export const OpensAsPeekOf150PixelsWhenAsked: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'peek' },
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ blockSize: '150px' }));
  }
};

export const PeeksDownAboveTheActionsItsContentMarks: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, children: WITH_ACTIONS, opening: 'peek' },
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ blockSize: '118px' }));
  }
};

export const NeverTallerThanItsContentAndItsGrip: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, children: tallMain(200) },
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ blockSize: '224px' }));
  }
};

export const RoundsItsTopCornersBy26Pixels: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ borderTopLeftRadius: '26px' }));
  }
};

export const DoesNotLetItsContentScrollBelowItsFullHeight: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await waitFor(() => expect(scrollerMain(context)).toHaveStyle({ overflowY: 'hidden' }));
  }
};

export const GripOffersToEnlargeSheetThatIsNotFull: Story = {
  ...MAIN_STORY,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Enlarge the sheet' })).toBeVisible());
  }
};

export const FullSheetStopsBelowWhatCoversTheTopOfTheScreen: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'full' },
  beforeEach: ({ canvasElement }) => {
    canvasElement.style.setProperty('--covered-top', '103px');
    return (): void => {
      canvasElement.style.removeProperty('--covered-top');
    };
  },
  play: async (context) => {
    await sheetTall(context, '741px');
  }
};

export const GripGrowsTheSheetToAllTheScreenBut80Pixels: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await context.userEvent.click(await context.canvas.findByRole('button', { name: 'Enlarge the sheet' }));
    await waitFor(() => expect(sheetMain(context)).toHaveStyle({ blockSize: '764px' }));
  }
};

export const MarksSheetGrownToTheTopOfTheScreen: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'full' },
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).toHaveAttribute('data-sheet-at-top'));
  }
};

export const LeavesUnmarkedFullSheetHeldLowerByItsShortContent: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, children: tallMain(500), opening: 'full' },
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).not.toHaveAttribute('data-sheet-at-top'));
  }
};

export const LeavesUnmarkedSheetOpenOnHalfTheScreen: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetMain(context)).not.toHaveAttribute('data-sheet-at-top'));
  }
};

export const GripOffersToReduceFullSheet: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'full' },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Reduce the sheet' })).toBeVisible());
  }
};

export const LetsTheContentOfFullSheetScroll: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'full' },
  play: async (context) => {
    await waitFor(() => expect(scrollerMain(context)).toHaveStyle({ overflowY: 'auto' }));
  }
};

export const GripIsAbsentFromSheetThatHasSingleHeight: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, children: tallMain(80) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button')).not.toBeInTheDocument());
  }
};

export const GripIsBarOf36By5Pixels: Story = {
  ...MAIN_STORY,
  play: async ({ canvas }) => {
    await waitFor(() => {
      const bar = getComputedStyle(canvas.getByRole('button'), '::before');
      expect([bar.inlineSize, bar.blockSize]).toEqual(['36px', '5px']);
    });
  }
};

export const FingerDragsTheSheetUp: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 400]);
    await tall(context, '488px');
  }
};

export const FingerDragsTheSheetAtOnceWithoutAnimation: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 400]);
    await waitFor(() => expect(sheet(context)).toHaveStyle({ transitionProperty: 'none' }));
  }
};

export const FingerNeverMovesTheSheetWhenItGoesSideways: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [160, 480]);
    await tall(context, '388px');
  }
};

export const FingerMovesTheSheetWhenItGoesLittleSideways: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [110, 475]);
    await tall(context, '413px');
  }
};

export const FingerDoesNotMoveTheSheetFromRowThatScrollsSideways: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [110, 475], 'Photos');
    await tall(context, '388px');
  }
};

export const FingerDoesNotDragTheSheetWithSecondFingerDown: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await shown(context);
    finger('touchstart', scroller(context), [
      [100, 500],
      [200, 500]
    ]);
    finger('touchmove', scroller(context), [[100, 400]]);
    await tall(context, '388px');
  }
};

export const IgnoresTouchThatNoFingerMakes: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await shown(context);
    finger('touchstart', scroller(context), []);
    finger('touchmove', scroller(context), [[100, 400]]);
    await tall(context, '388px');
  }
};

export const IgnoresMoveThatNoFingerMakes: Story = {
  ...GESTURES_STORY,
  play: async (context) => {
    await shown(context);
    finger('touchstart', scroller(context), [[100, 500]]);
    finger('touchmove', scroller(context), []);
    await tall(context, '388px');
  }
};

export const PullsFullSheetDownFromTheTopOfItsContent: Story = {
  ...GESTURES_FULL,
  play: async (context) => {
    await dragged(context, [100, 300], [100, 500]);
    await tall(context, '564px');
  }
};

export const ScrollsTheContentOfFullSheetBackBeforeItPullsTheSheetDown: Story = {
  ...GESTURES_FULL,
  play: async (context) => {
    await shown(context);
    scroller(context).scrollTo({ top: 300 });
    finger('touchstart', scroller(context), [[100, 300]]);
    finger('touchmove', scroller(context), [[100, 500]]);
    await tall(context, '764px');
  }
};

export const ClosesOnceSwipedDownUnderItsPeek: Story = {
  ...LIFE_CLOSABLE_CLOSED_ONCE,
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, 60);
    await waitFor(() => expect(closedOnce).toEqual(['closed']));
  }
};

export const ShrinksToNothingIn200MillisecondsAsItCloses: Story = {
  ...LIFE_CLOSABLE,
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, 60);
    await waitFor(() => expect(sheetLife(context)).toHaveStyle({ blockSize: '0px', transitionDuration: '0.2s' }));
  }
};

export const StaysOpenAfterSwipeUp: Story = {
  ...LIFE_CLOSABLE_CLOSED_AFTER_SWIPE_UP,
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, -60);
    await tallLife(context, '388px');
    expect(closedAfterSwipeUp).toEqual([]);
  }
};

export const ThatCannotBeClosedGoesBackToItsPeekOnceSwipedDown: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, opening: 'peek' },
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, 60);
    await pauseLife();
    expect(sheetLife(context).getBoundingClientRect().height).toBe(150);
  }
};

const WITH_STRIP = sheetContent(
  2000,
  '<p style="block-size: 60px; margin: 0">Details</p><p data-sheet-strip style="margin: 0">Summary</p>'
);

export const ReducesToTheStripItsContentMarksOnceSwipedDown: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, children: WITH_STRIP, opening: 'peek' },
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, 60);
    await tallLife(context, '78px');
  }
};

export const TellsTheHeightItShowsOnPhone: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, onHeight: recorded(shownHeights) },
  play: async () => {
    await waitFor(() => expect(shownHeights.at(-1)).toBe(388));
  }
};

export const TellsNoHeightOnLargeScreen: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, onHeight: recorded(largeScreenHeights) },
  globals: { ...LIFE_STORY.globals, viewport: { value: 'desktop' } },
  play: async () => {
    await page.getByText('Details').click();
    expect(largeScreenHeights.filter((height) => height > 0)).toEqual([]);
  }
};

const narrowedHeights: number[] = [];

export const TellsItsHeightOnceTheWindowBecomesAsNarrowAsPhone: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, onHeight: recorded(narrowedHeights) },
  globals: { ...LIFE_STORY.globals, viewport: { value: 'desktop' } },
  play: async () => {
    await page.viewport(390, 800);
    await waitFor(() => expect(narrowedHeights.at(-1)).toBeGreaterThan(0));
  }
};

export const TellsNoHeightWhileAnotherSheetCoversIt: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, onHeight: recorded(coveredHeights), covered: true },
  play: async () => {
    await pauseLife();
    expect(coveredHeights.filter((height) => height > 0)).toEqual([]);
  }
};

export const TellsNoHeightOnceTheSheetIsGone: Story = {
  ...LIFE_STORY,
  play: async ({ args }) => {
    const target = document.body.appendChild(document.createElement('div'));
    const mounted = mountComponent(BottomSheet, { target, props: { ...args, onHeight: recorded(goneHeights) } });
    await waitFor(() => expect(target.querySelector('.sheet')).toHaveStyle({ blockSize: '388px' }));
    await unmountComponent(mounted);
    target.remove();
    expect(goneHeights.at(-1)).toBe(0);
  }
};

export const CastsShadowOnTheMap: Story = {
  ...LIFE_STORY,
  play: async (context) => {
    await tallLife(context, '388px');
    expect(getComputedStyle(sheetLife(context)).boxShadow).not.toBe('none');
  }
};

export const CastsNoShadowOnceItHasClosed: Story = {
  ...LIFE_CLOSABLE,
  play: async (context) => {
    await tallLife(context, '150px');
    swipeDown(context, 60);
    await pauseLife();
    expect(getComputedStyle(sheetLife(context)).boxShadow).toBe('none');
  }
};

export const HiddenWhileAnotherSheetCoversIt: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, covered: true },
  play: async (context) => {
    await waitFor(() => expect(sheetLife(context)).toHaveStyle({ visibility: 'hidden' }));
  }
};

export const NotMarkedAtTheTopWhileAnotherSheetCoversIt: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, covered: true, opening: 'full' },
  play: async (context) => {
    await tallLife(context, '764px');
    expect(sheetLife(context).hasAttribute('data-sheet-at-top')).toBe(false);
  }
};

export const GoesBackToItsOpeningHeightWhenItsSubjectChanges: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, subject: 'Louvre' },
  play: async ({ mount, ...context }) => {
    await mount(BottomSheet, { props: context.args });
    await context.userEvent.click(await context.canvas.findByRole('button', { name: 'Enlarge the sheet' }));
    await mount(BottomSheet, { props: { ...context.args, subject: 'Orsay' } });
    await tallLife({ mount, ...context }, '388px');
  }
};

const lowerings = new Subject<void>();

export const GoesDownToItsOpeningHeightWhenAsked: Story = {
  ...LIFE_STORY,
  args: { ...LIFE_STORY.args, lowerings },
  play: async (context) => {
    await context.userEvent.click(await context.canvas.findByRole('button', { name: 'Enlarge the sheet' }));
    await tallLife(context, '764px');
    lowerings.next();
    await tallLife(context, '388px');
  }
};

export const FollowsItsContentWhenItGrowsOrShrinks: Story = {
  ...LIFE_STORY,
  play: async (context) => {
    await tallLife(context, '388px');
    context.canvas.getByText('Details').parentElement?.setAttribute('style', 'block-size: 100px');
    await tallLife(context, '124px');
  }
};

export const FollowsTheScreenWhenItIsResized: Story = {
  ...LIFE_STORY,
  play: async (context) => {
    await tallLife(context, '388px');
    await page.viewport(390, 600);
    await tallLife(context, '276px');
  }
};

export const LiftedSendsTheSheetOneStopUpAfterFlick: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 440]);
    finger('touchend', scroller(context), []);
    await tall(context, '764px');
  }
};

export const LiftedLeavesTheSheetOnTheNearestStopAfterSlowGesture: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 440]);
    await pause(400);
    finger('touchend', scroller(context), []);
    await tall(context, '388px');
  }
};

export const LiftedAnimatesTheSheetToItsStopAgain: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 440]);
    finger('touchend', scroller(context), []);
    await waitFor(() => expect(sheet(context)).toHaveStyle({ transitionProperty: 'block-size' }));
  }
};

export const SettlesTheSheetWhenTheGestureIsCancelled: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await dragged(context, [100, 500], [100, 440]);
    finger('touchcancel', scroller(context), []);
    await tall(context, '764px');
  }
};

export const WheelGrowsTheSheetToFullWhenItTurnsDown: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await shown(context);
    wheeled(context, 40);
    await tall(context, '764px');
  }
};

export const WheelLeavesTheSheetAsItIsWhenItTurnsUp: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await shown(context);
    wheeled(context, -40);
    await tall(context, '388px');
  }
};

export const WheelLeavesTheSheetAtHalfWhenItDoesNotTurn: Story = {
  ...LIFTED_STORY,
  play: async (context) => {
    await shown(context);
    wheeled(context, 0);
    clicked(context, 'Enlarge the sheet');
    await tall(context, '764px');
  }
};

export const LeavingItsFullHeightPutsItsContentBackAtTheTop: Story = {
  ...LIFTED_FULL,
  play: async (context) => {
    await shown(context);
    await pause(400);
    scroller(context).scrollTo({ top: 300 });
    clicked(context, 'Reduce the sheet');
    await pause(400);
    expect(scroller(context).scrollTop).toBe(0);
  }
};

export const KeepsItsContentWhereItIsWhileItStaysFull: Story = {
  ...LIFTED_FULL,
  play: async (context) => {
    await shown(context);
    scroller(context).scrollTo({ top: 300 });
    wheeled(context, 40);
    await pause(100);
    expect(scroller(context).scrollTop).toBe(300);
  }
};

export const RisesTo80PixelsOfTheTopRatherThanStopInTheRoomOfNotice: Story = {
  ...NOTICE_STORY,
  args: { ...NOTICE_STORY.args, children: content(438) },
  play: async (context) => {
    await waitFor(() => expect(sheetNotice(context)).toHaveStyle({ blockSize: '560px' }));
  }
};

export const StopsAtItsContentWhenThatLeavesTheRoomOfNoticeFree: Story = {
  ...NOTICE_STORY,
  args: { ...NOTICE_STORY.args, children: content(436) },
  play: async (context) => {
    await waitFor(() => expect(sheetNotice(context)).toHaveStyle({ blockSize: '460px' }));
  }
};

export const PanelFixedOnTheLeftUnderTheSearchField: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ position: 'fixed', left: '16px', top: '76px' }));
  }
};

export const PanelIs400PixelsWideAtMost: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ inlineSize: '400px' }));
  }
};

export const PanelKeepsTo58PercentOfNarrowerScreen: Story = {
  ...PANEL_STORY,
  globals: { ...PANEL_STORY.globals, viewport: { value: 'narrowScreen' } },
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ inlineSize: '390px' }));
  }
};

export const PanelStops16PixelsAboveTheBottomAndScrolls: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ blockSize: '708px', overflowY: 'auto' }));
  }
};

export const PanelIsNoTallerThanItsContent: Story = {
  ...PANEL_STORY,
  args: { ...PANEL_STORY.args, children: content(200) },
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ blockSize: '200px' }));
  }
};

export const PanelStaysWhereItIsWhenAskedDown: Story = {
  ...PANEL_STORY,
  args: { ...PANEL_STORY.args, lowerings },
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ blockSize: '708px' }));
    sheetPanel(context).scrollTo({ top: 300 });
    lowerings.next();
    await waited(100);
    expect(sheetPanel(context).scrollTop).toBe(300);
  }
};

export const PanelRoundsItsCornersBy20Pixels: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ borderRadius: '20px' }));
  }
};

export const PanelHasNoGrip: Story = {
  ...PANEL_STORY,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button')).not.toBeInTheDocument());
  }
};

export const PanelIsAlsoTheLookOfPhoneHeldSideways: Story = {
  ...PANEL_STORY,
  globals: { ...PANEL_STORY.globals, viewport: { value: 'squareScreen' } },
  play: async (context) => {
    await page.viewport(844, 390);
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ top: '76px' }));
  }
};

export const PanelTakesNoRoomWhileAnotherOneCoversIt: Story = {
  ...PANEL_STORY,
  args: { ...PANEL_STORY.args, covered: true },
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ display: 'none' }));
  }
};

export const PanelShowsOnceOpenAndUncovered: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveStyle({ display: 'block' }));
  }
};

export const PanelTellsThePageItIsOpen: Story = {
  ...PANEL_STORY,
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).toHaveAttribute('data-sheet-open', 'true'));
  }
};

export const PanelDoesNotTellThePageItIsOpenWhileAnotherOneCoversIt: Story = {
  ...PANEL_STORY,
  args: { ...PANEL_STORY.args, covered: true },
  play: async (context) => {
    await waitFor(() => expect(sheetPanel(context)).not.toHaveAttribute('data-sheet-open'));
  }
};

export const UnderWindowMovesWithFingerOnItsContent: Story = {
  ...WINDOW_STORY,
  play: async (context) => {
    expect(await heightAfterSwipeOn(context, 'Opening hours')).toBe('moved');
  }
};

export const UnderWindowStaysStillUnderFingerOnWindowOpenedFromIt: Story = {
  ...WINDOW_STORY,
  play: async (context) => {
    expect(await heightAfterSwipeOn(context, 'Photo 1 of 3')).toBe('still');
  }
};

export const LetsTheKeyboardReachItsContent: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, opening: 'full' },
  play: async (context) => {
    await context.userEvent.tab();
    await waitFor(() => expect(context.canvas.getByRole('group', { name: 'Sheet content' })).toHaveFocus());
  }
};

export const ChangesAtOnceWhenTheVisitorReducesMotion: Story = {
  ...MAIN_STORY,
  beforeEach: inTheStylesOfTheApp,
  play: async (context) => {
    await commands.reduceMotion(true);
    await waitFor(() => expect(sheetIn(context)).toHaveStyle({ transitionDuration: '0s', animationDuration: '0s' }));
  }
};
