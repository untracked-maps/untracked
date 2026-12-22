import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { Subject } from 'rxjs';
import { expect, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet, mount, unmount } from 'svelte';
import { cdp, page, userEvent } from 'vitest/browser';
import { MAP_TYPE, paragraph } from './popover-button.story';
import AboutWindow from './popover-button.story.svelte';
import PopoverButton from './popover-button.svelte';

type Context = StoryContext<ComponentProps<typeof PopoverButton>>;

const openings: boolean[] = [];

const toggles: boolean[] = [];

const closings = new Subject<void>();

const openedMain = async ({ canvas, userEvent: user }: Context): Promise<void> => {
  await user.click(canvas.getByRole('button', { name: 'Map type' }));
};

const press = ({ canvasElement }: Context): void =>
  canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Map type"]')?.click();

const recording = (heard: boolean[]): Partial<Context['args']> => ({
  closable: {
    onToggle: (open: boolean): void => {
      heard.push(open);
    },
    closings
  }
});

const button = ({ canvas }: Context): HTMLElement => canvas.getByRole('button', { name: 'Map type' });

const background = (element: Element): string => getComputedStyle(element).backgroundColor;

const openedOpen = async (context: Context): Promise<HTMLElement> => {
  await page.elementLocator(button(context)).click();
  await waitFor(() => expect(context.canvas.getByText('Basemap')).toBeVisible());
  return button(context);
};

const mouseAt = async (type: 'mousePressed' | 'mouseReleased', element: Element): Promise<void> => {
  const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect(0, 0, window.innerWidth);
  const scale = frame.width / window.innerWidth;
  const { left, top, width, height } = element.getBoundingClientRect();
  await cdp().send('Input.dispatchMouseEvent', {
    type,
    x: frame.left + (left + width / 2) * scale,
    y: frame.top + (top + height / 2) * scale,
    button: 'left',
    clickCount: 1
  });
};

const pressing = async (element: Element): Promise<Element> => {
  await mouseAt('mousePressed', element);
  return element;
};

const released = (): Promise<void> => mouseAt('mouseReleased', document.body);

const inDarkTheme = (): (() => Promise<void>) => {
  document.documentElement.style.colorScheme = 'dark';
  return async (): Promise<void> => {
    document.documentElement.style.colorScheme = '';
    await released();
  };
};

const aside =
  ({ canvasElement }: Context) =>
  (): (() => Promise<void>) => {
    canvasElement.style.cssText = 'position: fixed; inset: auto 20px 100px auto';
    return async (): Promise<void> => {
      canvasElement.style.cssText = '';
      await released();
    };
  };

const nextFrame = (): Promise<number> =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

const movedTo = async (element: Element, right: number): Promise<void> => {
  await waitFor(() => expect(element.getBoundingClientRect().right).toBe(right));
  await nextFrame();
  await nextFrame();
};

const dark: Story = { beforeEach: [() => released, inDarkTheme] };

const openedAside: Story = {
  globals: { viewport: { value: 'smallPhone' } },
  beforeEach: [() => released, (context) => aside(context)()]
};

const TALL = 2000;

const pressedUnder: string[] = [];

const panel = ({ canvas }: Context): Element => canvas.getByText('Theme').closest('[data-menu-panel]') ?? document.body;

const menu = ({ canvas }: Context): HTMLElement | null => canvas.queryByRole('dialog', { name: 'Map type' });

const box = (element: Element): DOMRect => element.getBoundingClientRect();

const openedPlace = async (context: Context): Promise<void> => {
  await page.elementLocator(button(context)).click();
  await waitFor(() => expect(context.canvas.getByText('Theme')).toBeVisible());
};

const touchedAt = (context: Context, x: number, y: number): Promise<void> =>
  page.elementLocator(context.canvas.getByRole('dialog', { name: 'Map type' })).click({ position: { x, y } });

const outsideButton = (): (() => void) => {
  const element = document.createElement('button');
  element.textContent = 'Under the menu';
  element.style.cssText = 'position: fixed; inset: auto 0 0 auto; inline-size: 100px; block-size: 100px';
  element.onclick = (): void => {
    pressedUnder.push('pressed');
  };
  document.body.append(element);
  return (): void => element.remove();
};

const tall: Story = {
  args: { children: createRawSnippet(() => ({ render: (): string => `<p style="block-size: ${TALL}px">Theme</p>` })) }
};

const closedByTouchOutside = async (context: Context): Promise<void> => {
  await openedPlace(context);
  await touchedAt(context, 300, 600);
  await waitFor(() => expect(menu(context)).not.toBeInTheDocument());
};

const icon = createRawSnippet(() => ({ render: (): string => '<svg aria-hidden="true"></svg>' }));

const withWindow = (): (() => Promise<void>) => {
  const target = document.body.appendChild(document.createElement('div'));
  const about = mount(AboutWindow, { target });
  return async (): Promise<void> => {
    await unmount(about);
    target.remove();
  };
};

const menuThenWindow = async ({ canvas, canvasElement }: Context): Promise<void> => {
  canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Map type"]')?.click();
  await waitFor(() => expect(canvas.getByText('Theme')).toBeVisible());
  page.getByRole('button', { name: 'About this map' }).element().focus();
  await userEvent.keyboard('{Enter}');
};

const meta: Meta<typeof PopoverButton> = {
  component: PopoverButton
};

export default meta;

type Story = StoryObj<typeof PopoverButton>;

const MAIN_STORY: Story = {
  args: { ...MAP_TYPE, children: paragraph('Theme') }
};

const OPEN_STORY: Story = {
  args: { ...MAP_TYPE, children: paragraph('Basemap') },
  beforeEach: () => released
};

const PLACE_STORY: Story = {
  args: { ...MAP_TYPE, children: paragraph('Theme') },
  globals: { viewport: { value: 'smallPhone' } }
};

const WINDOW_STORY: Story = {
  args: { label: 'Map type', icon, children: createRawSnippet(() => ({ render: (): string => '<p>Theme</p>' })) },
  beforeEach: withWindow
};

const OPEN_DARK: Story = {
  ...OPEN_STORY,
  ...dark,
  args: { ...OPEN_STORY.args, ...dark.args }
};

const OPEN_OPENED_ASIDE: Story = {
  ...OPEN_STORY,
  ...openedAside,
  args: { ...OPEN_STORY.args, ...openedAside.args }
};

const PLACE_TALL: Story = {
  ...PLACE_STORY,
  ...tall,
  globals: { ...PLACE_STORY.globals, ...tall.globals },
  args: { ...PLACE_STORY.args, ...tall.args }
};

export const KeepsItsPanelClosedAtFirst: Story = {
  ...MAIN_STORY,
  play: ({ canvas }) => {
    expect(canvas.queryByRole('dialog', { name: 'Map type' })).not.toBeInTheDocument();
  }
};

export const OpensPanelNamedByItsLabelOncePressed: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await openedMain(context);
    await waitFor(() => expect(context.canvas.getByRole('dialog', { name: 'Map type' })).toBeVisible());
  }
};

export const ShowsItsContentInThePanel: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await openedMain(context);
    await waitFor(() => expect(within(context.canvas.getByRole('dialog')).getByText('Theme')).toBeVisible());
  }
};

export const ClosesItsPanelWithTheEscapeKey: Story = {
  ...MAIN_STORY,
  play: async (context) => {
    await openedMain(context);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(context.canvas.queryByRole('dialog', { name: 'Map type' })).not.toBeInTheDocument());
  }
};

export const TellsAtOnceWhenItsPanelOpens: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, ...recording(openings) },
  play: (context) => {
    press(context);
    expect(openings).toEqual([true]);
  }
};

export const TellsWhenItsPanelCloses: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, ...recording(toggles) },
  play: async (context) => {
    press(context);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(toggles).toEqual([true, false]));
  }
};

export const ClosesItsPanelWhenAskedTo: Story = {
  ...MAIN_STORY,
  args: { ...MAIN_STORY.args, ...recording([]) },
  play: async (context) => {
    press(context);
    closings.next();
    await waitFor(() => expect(context.canvas.queryByRole('dialog', { name: 'Map type' })).not.toBeInTheDocument());
  }
};

export const OpenTakesPaleBlueBackground: Story = {
  ...OPEN_STORY,
  play: async (context) => {
    expect(background(await openedOpen(context))).toBe('rgb(232, 238, 252)');
  }
};

export const OpenShowsItsIconInTheAccentColour: Story = {
  ...OPEN_STORY,
  play: async (context) => {
    expect(getComputedStyle(await openedOpen(context)).color).toBe('rgb(42, 91, 215)');
  }
};

export const OpenTakesDarkBlueBackgroundInTheDarkTheme: Story = {
  ...OPEN_DARK,
  play: async (context) => {
    expect(background(await openedOpen(context))).toBe('rgb(44, 60, 94)');
  }
};

export const PressedDarkensItsWhiteBackground: Story = {
  ...OPEN_STORY,
  play: async (context) => {
    expect(background(await pressing(button(context)))).toBe('rgb(230, 230, 230)');
  }
};

export const PressedDarkensItsDarkBackgroundInTheDarkTheme: Story = {
  ...OPEN_DARK,
  play: async (context) => {
    expect(background(await pressing(button(context)))).toBe('rgb(25, 28, 32)');
  }
};

export const PressedDarkensItsPaleBlueBackgroundWhileItsMenuIsOpen: Story = {
  ...OPEN_STORY,
  play: async (context) => {
    expect(background(await pressing(await openedOpen(context)))).toBe('rgb(209, 214, 227)');
  }
};

export const PressedDarkensItsDarkBlueBackgroundWhileItsMenuIsOpenInTheDarkTheme: Story = {
  ...OPEN_DARK,
  play: async (context) => {
    expect(background(await pressing(await openedOpen(context)))).toBe('rgb(40, 54, 85)');
  }
};

export const AwayFromTheCornerDarkensWhilePressed: Story = {
  ...OPEN_OPENED_ASIDE,
  play: async (context) => {
    expect(background(await pressing(await openedOpen(context)))).toBe('rgb(209, 214, 227)');
  }
};

export const AwayFromTheCornerDarkensWhilePressedAfterTheScreenChangedSize: Story = {
  ...OPEN_OPENED_ASIDE,
  play: async (context) => {
    const moved = await openedOpen(context);
    await page.viewport(600, 500);
    await movedTo(moved, 580);
    expect(background(await pressing(moved))).toBe('rgb(209, 214, 227)');
  }
};

export const InLayerThatLetsTouchesThroughClosesWhenTouchedOutside: Story = {
  ...PLACE_STORY,
  beforeEach: ({ canvasElement }) => {
    canvasElement.style.pointerEvents = 'none';
    return (): void => {
      canvasElement.style.pointerEvents = '';
    };
  },
  play: closedByTouchOutside
};

export const TouchedOutsideCloses: Story = {
  ...PLACE_STORY,
  play: closedByTouchOutside
};

export const TouchedOutsideDoesNotTriggerWhatIsUnderTheTouch: Story = {
  ...PLACE_STORY,
  beforeEach: outsideButton,
  play: async (context) => {
    await openedPlace(context);
    await touchedAt(context, 330, 620);
    expect(pressedUnder).toEqual([]);
  }
};

export const StaysOpenWhenItsOwnContentIsTouched: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    await page.elementLocator(context.canvas.getByText('Theme')).click();
    await waitFor(() => expect(menu(context)).toBeVisible());
  }
};

export const ClosesWhenItsButtonIsTouchedAgain: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    const { left, top } = box(button(context));
    await touchedAt(context, left + 10, top + 10);
    await waitFor(() => expect(menu(context)).not.toBeInTheDocument());
  }
};

export const WithItsButtonGoneStands8PixelsFromTheTop: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    button(context).remove();
    await page.viewport(360, 640);
    await waitFor(() => expect(box(panel(context)).top).toBe(8));
  }
};

export const Stands8PixelsBelowItsButtonWhenThereIsNoRoomAbove: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    expect(box(panel(context)).top).toBe(box(button(context)).bottom + 8);
  }
};

export const Stays8PixelsFromTheBottomWhenItIsTooTall: Story = {
  ...PLACE_TALL,
  play: async (context) => {
    await openedPlace(context);
    expect(box(panel(context)).bottom).toBe(659);
  }
};

export const ScrollsWhenItIsTooTall: Story = {
  ...PLACE_TALL,
  play: async (context) => {
    await openedPlace(context);
    expect(getComputedStyle(panel(context)).overflowY).toBe('auto');
  }
};

export const IsAtMost330PixelsWide: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    expect(box(panel(context)).width).toBe(330);
  }
};

export const Stays8PixelsFromTheRight: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    expect(box(panel(context)).right).toBeLessThanOrEqual(367);
  }
};

export const Stays8PixelsFromTheLeftWhenItsButtonIsNearTheLeftEdge: Story = {
  ...PLACE_STORY,
  play: async (context) => {
    await openedPlace(context);
    expect(box(panel(context)).left).toBe(8);
  }
};

export const WindowOpenedWhileMenuIsOpenClosesTheMenu: Story = {
  ...WINDOW_STORY,
  play: async (context) => {
    await menuThenWindow(context);
    await waitFor(() => expect(context.canvas.queryByRole('dialog', { name: 'Map type' })).not.toBeInTheDocument());
  }
};

export const WindowOpenedWhileMenuIsOpenOpens: Story = {
  ...WINDOW_STORY,
  play: async (context) => {
    await menuThenWindow(context);
    await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Untracked Maps' })).toBeVisible());
  }
};
