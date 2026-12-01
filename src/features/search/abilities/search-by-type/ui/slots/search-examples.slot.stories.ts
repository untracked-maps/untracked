import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, fn, screen, userEvent } from 'storybook/test';
import SearchExamples from './search-examples.slot.svelte';

const meta: Meta<typeof SearchExamples> = {
  component: SearchExamples,
  args: { examples: of(['nearest metro', 'nearest pharmacy']), onChoose: fn() }
};

export default meta;

type Story = StoryObj<typeof SearchExamples>;

const examples = (): HTMLElement => screen.getByRole('list', { name: 'Examples' });

export const AreListedUnderTheirName: Story = {
  play: async () => {
    await expect(examples()).toHaveTextContent('nearest metro nearest pharmacy');
  }
};

export const ShowNothingWhileThereIsNone: Story = {
  args: { examples: of([]) },
  play: async () => {
    await expect(screen.queryByRole('list', { name: 'Examples' })).not.toBeInTheDocument();
  }
};

export const AreChosenByTouch: Story = {
  play: async ({ args }) => {
    await userEvent.click(screen.getByRole('button', { name: 'nearest pharmacy' }));
    await expect(args.onChoose).toHaveBeenCalledWith('nearest pharmacy');
  }
};
