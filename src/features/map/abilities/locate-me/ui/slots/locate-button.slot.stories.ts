import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of, Subject } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { locateMe } from '../../domain/locate-me';
import LocateButton from './locate-button.slot.svelte';

const meta: Meta<typeof LocateButton> = {
  component: LocateButton,
  args: { status: NEVER, onLocate: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof LocateButton>;

const NOTRE_DAME = { kind: 'located', position: { longitude: 2.3499, latitude: 48.853 } } as const;

const REFUSED = /You have not allowed this site/u;

const requests = new Subject<void>();

const moves = new Subject<void>();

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
  args: {
    status: locateMe({ locate: () => of(NOTRE_DAME) })({ requests, moves: NEVER }),
    onLocate: (): void => requests.next()
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('The map is centred on your position.');
  }
};

export const ShowsNoMessageOnceTheMapIsCentredOnTheVisitor: Story = {
  args: { status: of({ kind: 'located', view: { center: NOTRE_DAME.position, zoom: 16 } } as const) },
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
    status: locateMe({ locate: () => of({ kind: 'permission-denied' } as const) })({ requests, moves }),
    onLocate: (): void => requests.next()
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await canvas.findByText(REFUSED);
    moves.next();
    await waitFor(() => expect(canvas.getByRole('status')).toBeEmptyDOMElement());
  }
};

export const TellsTheVisitorTheirPositionIsOnItsWay: Story = {
  args: { status: of({ kind: 'locating' } as const) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Looking for your position…');
  }
};

export const TellsTheVisitorHowToAllowTheSiteToSeeTheirPosition: Story = {
  args: { status: of({ kind: 'permission-denied' } as const) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'You have not allowed this site to see your position. Allow it in your browser’s settings, then try again.'
    );
  }
};

export const TellsTheVisitorWhenTheirPositionCannotBeFound: Story = {
  args: { status: of({ kind: 'position-unavailable' } as const) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Your position cannot be found right now. Try again in a moment.'
    );
  }
};
