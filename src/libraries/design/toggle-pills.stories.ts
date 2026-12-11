import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, userEvent, waitFor } from 'storybook/test';
import TogglePills from './toggle-pills.svelte';

const meta: Meta<typeof TogglePills> = {
  component: TogglePills,
  args: {
    legend: 'Colours',
    options: [
      { value: 'red', label: 'Red' },
      { value: 'green', label: 'Green' },
      { value: 'blue', label: 'Blue' }
    ],
    chosen: ['red', 'green'],
    lastNote: 'One colour stays chosen',
    onToggle: (): undefined => undefined
  }
};

export default meta;

type Story = StoryObj<typeof TogglePills>;

export const GroupsItsPillsUnderItsLegend: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Colours' })).toHaveTextContent('Red Green Blue');
  }
};

export const PressesEachPillChosen: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Green' })).toHaveAttribute('aria-pressed', 'true');
  }
};

export const ReleasesEachPillNotChosen: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-pressed', 'false');
  }
};

export const StrikesThroughEachPillNotChosen: Story = {
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByRole('button', { name: 'Blue' })).textDecorationLine).toBe('line-through')
    );
  }
};

export const BordersEachPillChosenInBlue: Story = {
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvas.getByRole('button', { name: 'Red' })).borderTopColor).toBe('rgb(42, 91, 215)')
    );
  }
};

export const TicksEachPillChosen: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Red' }).querySelector('svg')).toBeInstanceOf(SVGElement));
  }
};

export const LeavesUnmarkedEachPillThatIsNotTheLast: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Red' })).not.toHaveAttribute('aria-describedby');
  }
};

export const MarksTheLastPillChosenAsUnavailable: Story = {
  args: { chosen: ['blue'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Blue' })).toHaveAttribute('aria-disabled', 'true');
  }
};

export const AnnouncesTheLastPillStaysChosen: Story = {
  args: { chosen: ['blue'] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Blue' })).toHaveAccessibleDescription('One colour stays chosen');
  }
};

const toggled: string[] = [];

export const TogglesEachPill: Story = {
  args: {
    onToggle: (value: string): void => {
      toggled.push(value);
    }
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Blue' }));
    expect(toggled).toEqual(['blue']);
  }
};
