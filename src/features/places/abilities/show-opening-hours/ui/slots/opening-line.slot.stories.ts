import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import OpeningLine from './opening-line.slot.svelte';

const textOf = (canvas: HTMLElement): string => (canvas.textContent ?? '').replace(/\s+/gu, ' ').trim();

const meta: Meta<typeof OpeningLine> = {
  component: OpeningLine,
  args: { locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof OpeningLine>;

export const SaysThePlaceIsOpenAndWhenItCloses: Story = {
  args: { status: { state: 'open', closes: { day: 'today', at: { hour: 19, minute: 0 } } } },
  play: ({ canvasElement }) => {
    expect(textOf(canvasElement)).toBe('· Open · closes at 19:00');
  }
};

export const SaysThePlaceIsClosed: Story = {
  args: { status: { state: 'closed' } },
  play: ({ canvasElement }) => {
    expect(textOf(canvasElement)).toBe('· Closed');
  }
};

export const WritesAnOpenPlaceInGreen: Story = {
  args: { status: { state: 'open' } },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.open')).not.toBeNull();
  }
};

export const WritesClosedPlaceInRed: Story = {
  args: { status: { state: 'closed' } },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.closed')).not.toBeNull();
  }
};

export const SaysNothingOfUncertainHours: Story = {
  args: { status: { state: 'uncertain' } },
  play: ({ canvasElement }) => {
    expect(textOf(canvasElement)).toBe('');
  }
};

export const SaysNothingOfPlaceWithoutHours: Story = {
  args: { status: undefined },
  play: ({ canvasElement }) => {
    expect(textOf(canvasElement)).toBe('');
  }
};
