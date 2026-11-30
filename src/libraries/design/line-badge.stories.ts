import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LineBadge from './line-badge.svelte';

const meta: Meta<typeof LineBadge> = {
  component: LineBadge,
  args: { reference: 'B', name: 'RER B', colour: '#5291CE', textColour: '#000000' }
};

export default meta;

type Story = StoryObj<typeof LineBadge>;

export const NamedByTheLine: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'RER B' })).toHaveTextContent('B');
  }
};

export const PaintedInTheColoursOfTheLine: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toHaveStyle({ backgroundColor: 'rgb(82, 145, 206)', color: 'rgb(0, 0, 0)' });
  }
};

export const RoundedCornersByDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toHaveStyle({ borderRadius: '7px' });
  }
};

export const CircleWhenRound: Story = {
  args: { reference: '4', name: 'Métro 4', colour: '#BB4D98', textColour: '#FFFFFF', round: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toHaveStyle({ borderRadius: '50%' });
  }
};

export const TwentyPixelsHighWhenSmall: Story = {
  args: { small: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toHaveStyle({ height: '20px', fontSize: '12px' });
  }
};

export const StillRoundWhenSmall: Story = {
  args: { reference: '4', name: 'Métro 4', colour: '#BB4D98', textColour: '#FFFFFF', small: true, round: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img')).toHaveStyle({ height: '26px', borderRadius: '50%' });
  }
};
