import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, type Observable, of, Subject } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { type LocateMeStatus, type LocateResult, locateMe } from '../../domain/locate-me';
import LocateButton from './locate-button.slot.svelte';

const meta: Meta<typeof LocateButton> = {
  component: LocateButton,
  args: { status: NEVER, onLocate: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof LocateButton>;

const NOTRE_DAME = { kind: 'located', position: { longitude: 2.3499, latitude: 48.853 } } as const;

const REFUSED = /You have not allowed this site/u;

const requests = new Subject<number>();

const moves = new Subject<void>();

const facing60 = (): Observable<number | undefined> => of(60);

const pressed = (): void => requests.next(13);

const locatedBy = (result: LocateResult, interruptions: Observable<unknown> = NEVER): Observable<LocateMeStatus> =>
  locateMe({ locate: () => of(result), heading: facing60 })({ requests, norths: NEVER, interruptions, openings: NEVER });

const pressableAtNotreDame = (): { status: Observable<LocateMeStatus>; onLocate: () => void } => ({
  status: locatedBy(NOTRE_DAME),
  onLocate: pressed
});

const LOCATED: LocateMeStatus = {
  kind: 'located',
  move: 'flight',
  turn: 'kept',
  view: { center: NOTRE_DAME.position, zoom: 16 }
};

const OPENED: LocateMeStatus = { ...LOCATED, kind: 'following', move: 'jump' };

const TURNED: LocateMeStatus = { ...LOCATED, move: 'glide', turn: 'heading' };

const telling = (now: LocateMeStatus, text: string): Story => ({
  args: { status: of(now) },
  play: async ({ canvas }): Promise<void> => {
    await expect(canvas.getByRole('status')).toHaveTextContent(text);
  }
});

export const OffersToShowThePositionOfTheVisitor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Show my position' })).toBeVisible();
  }
};

export const CanBePressedOnceReady: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Show my position' })).toBeEnabled();
  }
};

export const CannotBePressedUntilTheAppIsReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Show my position' })).toBeDisabled();
  }
};

export const SaysNothingBeforeTheVisitorAsks: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const TellsScreenReadersTheMapIsCentredOnTheVisitorOncePressed: Story = {
  args: pressableAtNotreDame(),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('The map is centred on your position.');
  }
};

export const ShowsNoMessageOnceTheMapIsCentredOnTheVisitor: Story = {
  args: { status: of(LOCATED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveStyle({ clipPath: 'inset(50%)' });
  }
};

export const LeavesInSightWhyThePositionCannotBeFound: Story = {
  args: { status: of({ kind: 'position-unavailable' } as const) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveStyle({ clipPath: 'none' });
  }
};

export const SaysNothingMoreOnceTheVisitorMovesTheMap: Story = {
  args: {
    status: locatedBy({ kind: 'permission-denied' }, moves),
    onLocate: pressed
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await canvas.findByText(REFUSED);
    moves.next();
    await waitFor(() => expect(canvas.getByRole('status')).toBeEmptyDOMElement());
  }
};

export const TellsTheVisitorTheirPositionIsOnItsWay: Story = telling({ kind: 'locating' }, 'Looking for your position…');

export const TellsTheVisitorHowToAllowTheSiteToSeeTheirPosition: Story = telling(
  { kind: 'permission-denied' },
  'You have not allowed this site to see your position. Allow it in your browser’s settings, then try again.'
);

export const TellsTheVisitorWhenTheirPositionCannotBeFound: Story = telling(
  { kind: 'position-unavailable' },
  'Position not found: check that location is turned on on your device.'
);

export const TellsTheVisitorWhenTheirPositionTakesTooLong: Story = telling(
  { kind: 'timeout' },
  'Position not found yet (it took too long). Try again, ideally near a window.'
);

export const TellsTheVisitorTheMapLostThemWhileFollowing: Story = telling(
  { ...LOCATED, told: 'timeout' },
  'Position not found yet (it took too long). Try again, ideally near a window.'
);

export const LeavesInSightThatTheMapLostTheVisitor: Story = {
  args: { status: of({ ...LOCATED, told: 'timeout' } as const) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveStyle({ clipPath: 'none' });
  }
};

export const TellsTheVisitorTheirHeadingIsNotKnownYet: Story = telling(
  { ...TURNED, told: 'heading-unavailable' },
  'Direction not available yet: turn around a little or walk a few steps.'
);

export const OffersToTurnTheMapOnceItFollowsTheVisitor: Story = {
  args: { status: of(LOCATED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Turn the map to your heading' })).toBeVisible();
  }
};

export const OffersToPutNorthBackUpOnceTheMapIsTurned: Story = {
  args: { status: of(TURNED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Put north back up' })).toBeVisible();
  }
};

export const SaysNothingWhenTheMapOpensOnTheVisitor: Story = {
  args: { status: of(OPENED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
  }
};

export const OffersToTurnTheMapItOpenedOn: Story = {
  args: { status: of(OPENED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Turn the map to your heading' })).toBeVisible();
  }
};

export const TurnsTheMapThenPutsNorthBackUpAsTheVisitorPresses: Story = {
  args: pressableAtNotreDame(),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Turn the map to your heading' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Put north back up' }));
    await expect(await canvas.findByRole('button', { name: 'Turn the map to your heading' })).toBeVisible();
  }
};

export const OffersToLocateTheVisitorAgainOnceTheMapMoves: Story = {
  args: {
    status: locatedBy(NOTRE_DAME, moves),
    onLocate: pressed
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await canvas.findByRole('button', { name: 'Turn the map to your heading' });
    moves.next();
    await expect(await canvas.findByRole('button', { name: 'Show my position' })).toBeVisible();
  }
};
