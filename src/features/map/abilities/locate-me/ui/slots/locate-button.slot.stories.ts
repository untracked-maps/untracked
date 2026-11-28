import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of, Subject } from 'rxjs';
import { expect } from 'storybook/test';
import { locateMe } from '../../domain/locate-me';
import { inMemoryLocate } from '../../implementation/in-memory/in-memory-locate';
import LocateButton from './locate-button.slot.svelte';

const meta: Meta<typeof LocateButton> = {
  component: LocateButton,
  args: { status: NEVER, onLocate: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof LocateButton>;

const NOTRE_DAME = { kind: 'located', position: { longitude: 2.3499, latitude: 48.853 } } as const;

const requests = new Subject<void>();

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

export const TellsTheVisitorTheMapIsCentredOnThemOncePressed: Story = {
  args: { status: locateMe({ locate: inMemoryLocate(NOTRE_DAME) })(requests), onLocate: (): void => requests.next() },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show my position' }));
    await expect(await canvas.findByText('The map is centred on your position.')).toBeVisible();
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
