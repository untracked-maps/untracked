import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, waitFor } from 'storybook/test';
import { page } from 'vitest/browser';
import { NEVER_ASKED } from '#libraries/design/closable';
import type { StreetView as View } from '../../domain/show-street-view';
import StreetView from './street-view.slot.svelte';

const NAME = 'Café de Flore';

const PANORAMA = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"/>')}`;

const SHOWN: View = { status: 'shown', name: NAME, image: 'street-views/cafe-01.svg', facing: 0.75 };

const THUMBNAIL = 'See the street view';

type Context = Parameters<NonNullable<Story['play']>>[0];

const opened = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: THUMBNAIL }));
  await screen.findByRole('dialog', { name: `Street view: ${NAME}` });
};

const panorama = (): Element => document.querySelector('.pano') ?? document.body;

const heights = new BehaviorSubject(700);

const closings = new Subject<void>();

const toldOpening: boolean[] = [];

const toldClosing: boolean[] = [];

const RODIN = { status: 'shown', name: 'Musée Rodin', image: 'street-views/sight-01.svg', facing: 0.5 } as const;

const viewer = (): Element => screen.getByRole('dialog');

const fingerAt =
  (target: EventTarget) =>
  (clientY: number): Touch =>
    new Touch({ identifier: 0, target, clientX: 200, clientY });

const touchedAt = (type: string, ...fingers: readonly number[]): void => {
  viewer().dispatchEvent(new TouchEvent(type, { bubbles: true, touches: fingers.map(fingerAt(viewer())) }));
};

const droppedTo = (height: number): void => {
  touchedAt('touchstart', 300);
  touchedAt('touchmove', height);
};

const property = (name: string): string => getComputedStyle(viewer()).getPropertyValue(name);

const shown = async ({ canvas, userEvent }: Context): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: 'See the street view' }));
  await screen.findByRole('dialog', { name: 'Street view: Musée Rodin' });
};

const meta: Meta<typeof StreetView> = {
  component: StreetView,
  args: { view: of(SHOWN), sheetHeight: of(0), source: (): string => PANORAMA },
  beforeEach: async () => {
    await page.viewport(390, 844);
  }
};

export default meta;

type Story = StoryObj<typeof StreetView>;

const onTallPhone = (): Promise<void> => page.viewport(412, 915);

const touching = (story: Story): Story => ({
  beforeEach: onTallPhone,
  ...story,
  args: { view: of(RODIN), sheetHeight: of(0), source: (): string => PANORAMA, ...story.args }
});

export const ShowsTheFrontOfThePlace: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('img', { name: `Front of ${NAME}` })).toBeVisible());
  }
};

export const IsNotThereWithoutStreetView: Story = {
  args: { view: of({ status: 'none' }) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button', { name: THUMBNAIL })).toBeNull();
  }
};

export const IsHiddenOnceTheSheetReaches60PercentOfTheScreen: Story = {
  args: { sheetHeight: of(507) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button', { name: THUMBNAIL })).toBeNull();
  }
};

export const StaysBelowThat: Story = {
  args: { sheetHeight: of(506) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: THUMBNAIL })).toBeVisible());
  }
};

export const ComesBackWhenTheSheetGoesDown: Story = {
  args: { sheetHeight: heights },
  play: async ({ canvas }) => {
    heights.next(200);
    await waitFor(() => expect(canvas.getByRole('button', { name: THUMBNAIL })).toBeVisible());
  }
};

export const IsCutWhereThePlaceStands: Story = {
  play: ({ canvas }) => {
    expect(getComputedStyle(canvas.getByRole('button', { name: THUMBNAIL })).getPropertyValue('--facing')).toBe('0.75');
  }
};

export const Is112PxWideOnPhone: Story = {
  play: ({ canvas }) => {
    expect(canvas.getByRole('button', { name: THUMBNAIL })).toHaveProperty('offsetWidth', 112);
  }
};

export const TellsHowToLookAround: Story = {
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(screen.getByText('Street view · scroll to look around')).toBeVisible());
  }
};

export const ShowsTheWholePicture: Story = {
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(screen.getByRole('img', { name: `360° view in front of ${NAME}` })).toBeVisible());
  }
};

export const CreditsThePictureAsSample: Story = {
  play: async (context) => {
    await opened(context);
    await waitFor(() => expect(screen.getByText('Sample image')).toBeVisible());
  }
};

export const OpensFacingThePlace: Story = {
  play: async (context) => {
    await opened(context);
    expect(Math.round(panorama().scrollLeft)).toBe(Math.round(0.75 * panorama().scrollWidth - panorama().clientWidth / 2));
  }
};

export const IsOnBlack: Story = {
  play: async (context) => {
    await opened(context);
    expect(getComputedStyle(screen.getByRole('dialog')).backgroundColor).toBe('rgb(0, 0, 0)');
  }
};

export const ClosesWithItsRoundButton: Story = {
  play: async (context) => {
    await opened(context);
    await context.userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
};

export const ClosesWhenAskedTo: Story = {
  args: { closable: { ...NEVER_ASKED, closings } },
  play: async (context) => {
    await opened(context);
    closings.next();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
};

export const TellsWhenItOpens: Story = {
  args: {
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        toldOpening.push(open);
      }
    }
  },
  play: async (context) => {
    await opened(context);
    expect(toldOpening).toEqual([true]);
  }
};

export const TellsWhenItCloses: Story = {
  args: {
    closable: {
      ...NEVER_ASKED,
      onToggle: (open: boolean): void => {
        toldClosing.push(open);
      }
    }
  },
  play: async (context) => {
    await opened(context);
    await context.userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(toldClosing).toEqual([true, false]));
  }
};

export const ClosesItWhenItDropsPast110Px: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(450);
    touchedAt('touchend');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
});

export const LeavesItOpenWhenItDrops100Px: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(400);
    touchedAt('touchend');
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible());
  }
});

export const TakesThePictureDownWithIt: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(400);
    await waitFor(() => expect(property('--drop')).toBe('100px'));
  }
});

export const FadesThePictureAsItDrops: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(550);
    await waitFor(() => expect(property('--fade')).toBe('0.5'));
  }
});

export const StopsThePictureFromScrollingAsItDrops: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(400);
    await waitFor(() => expect(viewer().classList.contains('dropping')).toBe(true));
  }
});

export const PutsThePictureBackWhenItLeavesTheScreen: Story = touching({
  play: async (context) => {
    await shown(context);
    droppedTo(400);
    touchedAt('touchcancel');
    await waitFor(() => expect(property('--drop')).toBe('0px'));
  }
});

export const LetsTheKeyboardReachThePanorama: Story = {
  play: async (context) => {
    await opened(context);
    await context.userEvent.tab();
    await waitFor(() => expect(screen.getByRole('region', { name: 'Panorama, scroll it with the arrow keys' })).toHaveFocus());
  }
};

const covered = new BehaviorSubject(true);

export const LeavesTheMapToTheDirectionsThatCoverTheSheet: Story = {
  args: { covered: of(true) },
  play: ({ canvas }) => {
    expect(canvas.queryByRole('button', { name: THUMBNAIL })).toBeNull();
  }
};

export const ComesBackWithTheSheetOfThePlace: Story = {
  args: { covered },
  play: async ({ canvas }) => {
    covered.next(false);
    await waitFor(() => expect(canvas.getByRole('button', { name: THUMBNAIL })).toBeVisible());
  }
};
