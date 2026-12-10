import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import TransitProposals from './transit-proposals.slot.svelte';

const METRO = { kind: 'line', text: 'M 21', spoken: 'Metro 21', background: '#7B3FA0', color: '#FFFFFF' } as const;

const RER = { kind: 'line', text: 'RER F', spoken: 'RER F', background: '#2D5F8B', color: '#FFFFFF' } as const;

const DURATION_AND_TIMES = /17 min\s*14:02 → 14:19/u;

const meta: Meta<typeof TransitProposals> = {
  component: TransitProposals,
  args: {
    proposals: [
      {
        rank: 0,
        chosen: true,
        chain: [{ kind: 'walk' }, METRO, { kind: 'walk' }],
        duration: '22 min',
        times: '14:01 → 14:23',
        departures: 'From Les Tilleuls: in 1, 4 and 7 min',
        lines: 'Metro 21'
      },
      {
        rank: 1,
        chosen: false,
        chain: [{ kind: 'walk' }, METRO, RER, { kind: 'walk' }],
        duration: '17 min',
        times: '14:02 → 14:19',
        departures: 'From Les Tilleuls: 14:05, towards Vallée Haute',
        lines: 'Metro 21 then RER F'
      }
    ],
    onRoute: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof TransitProposals>;

export const ListsTheProposals: Story = {
  play: async () => {
    await expect(screen.getByRole('list', { name: 'Route options' })).toBeVisible();
  }
};

export const ReadsEachProposal: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Metro 21 then RER F 17 min 14:02 → 14:19' })).toBeVisible();
  }
};

export const DescribesEachProposalByItsDepartures: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: false })).toHaveAccessibleDescription(
      'From Les Tilleuls: 14:05, towards Vallée Haute'
    );
  }
};

export const TellsTheProposalChosen: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('Metro 21 22 min 14:01 → 14:23');
  }
};

export const BordersTheProposalChosenInBlue: Story = {
  play: async () => {
    await waitFor(() =>
      expect(
        getComputedStyle(screen.getByRole('button', { pressed: true }).closest('li') ?? document.body).borderTopWidth
      ).toBe('2px')
    );
  }
};

export const ShowsTheLinesInTheirColours: Story = {
  play: async () => {
    const [badge] = screen.getAllByText('RER F');
    await waitFor(() => expect(getComputedStyle(badge ?? document.body).backgroundColor).toBe('rgb(45, 95, 139)'));
  }
};

export const ShowsTheDurationAndTheTimes: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: false })).toHaveTextContent(DURATION_AND_TIMES);
  }
};

const chosen: number[] = [];

export const ChoosesAnotherProposal: Story = {
  args: {
    onRoute: (rank: number): void => {
      chosen.push(rank);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { pressed: false }));
    expect(chosen).toEqual([1]);
  }
};
