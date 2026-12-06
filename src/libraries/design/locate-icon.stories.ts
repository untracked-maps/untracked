import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import LocateIcon from './locate-icon.svelte';

const meta: Meta<typeof LocateIcon> = {
  component: LocateIcon
};

export default meta;

type Story = StoryObj<typeof LocateIcon>;

export const HiddenFromAssistiveTechnologies: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
};

export const EmptyArrowWhileTheMapDoesNotFollow: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.arrow')).toHaveStyle({ fill: 'none' });
  }
};

export const FilledArrowWhileTheMapFollows: Story = {
  args: { state: 'following' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.arrow')).not.toHaveStyle({ fill: 'none' });
  }
};

export const NoNorthWhileTheMapIsNotTurned: Story = {
  args: { state: 'following' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.north')).not.toBeInTheDocument();
  }
};

export const NorthBesideTheArrowWhileTheMapIsTurned: Story = {
  args: { state: 'turned' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.north')).toBeInTheDocument();
  }
};
