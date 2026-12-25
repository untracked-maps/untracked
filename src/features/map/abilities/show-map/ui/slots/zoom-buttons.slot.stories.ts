import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import type { ZoomStep } from '../components/zoom-overlay';
import ZoomButtons from './zoom-buttons.slot.svelte';

const meta: Meta<typeof ZoomButtons> = {
  component: ZoomButtons,
  args: { onZoom: (): void => undefined },
  parameters: {
    viewport: { options: { zoomedIn: { name: 'Window zoomed in', styles: { width: '427px', height: '240px' } } } }
  }
};

export default meta;

type Story = StoryObj<typeof ZoomButtons>;

const zoomedIn: ZoomStep[] = [];

const zoomedOut: ZoomStep[] = [];

export const CanBePressedOnceReady: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
  }
};

export const CannotZoomInUntilTheAppIsReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
  }
};

export const CannotZoomOutUntilTheAppIsReady: Story = {
  args: { ready: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  }
};

export const ZoomsInOnceThePlusButtonIsPressed: Story = {
  args: {
    onZoom: (step: ZoomStep): void => {
      zoomedIn.push(step);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom in' }));
    expect(zoomedIn).toEqual(['in']);
  }
};

export const ZoomsOutOnceTheMinusButtonIsPressed: Story = {
  args: {
    onZoom: (step: ZoomStep): void => {
      zoomedOut.push(step);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Zoom out' }));
    expect(zoomedOut).toEqual(['out']);
  }
};

export const JoinsBothButtonsInOnePillAsWideAsTheRoundButtons: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Zoom in' }).parentElement).toHaveStyle({ width: '48px', height: '88px' });
  }
};

export const LeavesItsRoomInWindowZoomedIn: Story = {
  globals: { viewport: { value: 'zoomedIn' } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Zoom in' })).toBeNull());
  }
};
