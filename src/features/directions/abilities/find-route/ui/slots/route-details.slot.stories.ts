import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import RouteDetails from './route-details.slot.svelte';

const meta: Meta<typeof RouteDetails> = {
  component: RouteDetails,
  args: {
    others: [
      { rank: 1, duration: '21 min', compared: '3 min longer' },
      { rank: 2, duration: '18 min', compared: 'Another route, same time' }
    ],
    steps: [
      { text: 'Head off', distance: '340 m' },
      { text: 'Turn left', distance: '1.2 km' },
      { text: 'Arrive at Boulangerie Lune', distance: undefined }
    ],
    onRoute: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof RouteDetails>;

export const NamesTheOtherRoutesAsAlsoOnTheMap: Story = {
  play: async () => {
    await expect(screen.getByRole('heading', { name: 'Other routes (also on the map)' })).toBeVisible();
  }
};

export const ComparesEachOtherRoute: Story = {
  play: async () => {
    await waitFor(() =>
      expect(screen.getAllByRole('button').map(({ textContent }) => textContent?.trim())).toEqual([
        '21 min 3 min longer',
        '18 min Another route, same time'
      ])
    );
  }
};

const chosen: number[] = [];

export const ChoosesAnotherRoute: Story = {
  args: {
    onRoute: (rank: number): void => {
      chosen.push(rank);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: '18 min Another route, same time' }));
    expect(chosen).toEqual([2]);
  }
};

export const ListsTheStepsInOrder: Story = {
  play: async () => {
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('listitem')
          .slice(2)
          .map(({ textContent }) => textContent?.replaceAll(/\s+/gu, ' ').trim())
      ).toEqual(['Head off 340 m', 'Turn left 1.2 km', 'Arrive at Boulangerie Lune'])
    );
  }
};

export const WritesTheArrivalInBold: Story = {
  play: async () => {
    await waitFor(() =>
      expect(getComputedStyle(screen.getByText('Arrive at Boulangerie Lune').closest('li') ?? document.body).fontWeight).toBe(
        '600'
      )
    );
  }
};

export const NamesTheSteps: Story = {
  play: async () => {
    await expect(screen.getByRole('heading', { name: 'Steps' })).toBeVisible();
  }
};

export const ShowsNothingWithoutOtherRoutesNorSteps: Story = {
  args: { others: [], steps: [] },
  play: async () => {
    await expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  }
};

export const WritesTheComparisonUnderTheDuration: Story = {
  play: async () => {
    await waitFor(() =>
      expect(screen.getByText('3 min longer').getBoundingClientRect().top).toBeGreaterThanOrEqual(
        screen.getByText('21 min').getBoundingClientRect().bottom
      )
    );
  }
};

export const GivesTheNotesBeforeTheSteps: Story = {
  args: { notes: ['Quiet streets first'] },
  play: async () => {
    const followed = screen.getByText('Quiet streets first').compareDocumentPosition(screen.getByText('Head off'));
    await waitFor(() => expect(followed).toBe(Node.DOCUMENT_POSITION_FOLLOWING));
  }
};
