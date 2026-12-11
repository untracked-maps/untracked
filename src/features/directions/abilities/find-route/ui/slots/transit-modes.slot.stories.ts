import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { LineKind } from '../../domain/itinerary';
import TransitModes from './transit-modes.slot.svelte';

const meta: Meta<typeof TransitModes> = {
  component: TransitModes,
  args: {
    chosen: ['subway', 'rail', 'tram'],
    onKind: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof TransitModes>;

export const GroupsTheTransitModes: Story = {
  play: async () => {
    await expect(screen.getByRole('group', { name: 'Transit modes' })).toHaveTextContent('Metro RER and train Tram Bus');
  }
};

export const TellsEachModeChosen: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'RER and train' })).toHaveAttribute('aria-pressed', 'true');
  }
};

export const StrikesThroughEachModeRemoved: Story = {
  play: async () => {
    await waitFor(() =>
      expect(getComputedStyle(screen.getByRole('button', { name: 'Bus' })).textDecorationLine).toBe('line-through')
    );
  }
};

export const BordersEachModeChosenInBlue: Story = {
  play: async () => {
    await waitFor(() =>
      expect(getComputedStyle(screen.getByRole('button', { name: 'Tram' })).borderTopColor).toBe('rgb(42, 91, 215)')
    );
  }
};

export const TicksEachModeChosen: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tram' }).querySelector('svg')).toBeInstanceOf(SVGElement));
  }
};

export const AnnouncesTheLastModeStaysChosen: Story = {
  args: { chosen: ['rail'] },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'RER and train' })).toHaveAccessibleDescription(
      'At least one transit mode stays chosen'
    );
  }
};

export const MarksTheLastModeAsUnavailable: Story = {
  args: { chosen: ['rail'] },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'RER and train' })).toHaveAttribute('aria-disabled', 'true');
  }
};

const chosen: LineKind[] = [];

export const RemovesOneMode: Story = {
  args: {
    onKind: (kind: LineKind): void => {
      chosen.push(kind);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Metro' }));
    expect(chosen).toEqual(['subway']);
  }
};
