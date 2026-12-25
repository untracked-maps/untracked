import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import RadioRow from './radio-row.svelte';

const picked: string[] = [];

const meta: Meta<typeof RadioRow> = {
  component: RadioRow,
  args: {
    legend: 'Departure',
    name: 'departure',
    look: 'pills',
    options: ['now', 'later', 'tomorrow'].map((value) => ({ value, label: `Leave ${value}` })),
    selected: 'later',
    onSelect: (value: string): void => {
      picked.push(value);
    }
  }
};

export default meta;

type Story = StoryObj<typeof RadioRow>;

const optionOf = (radio: HTMLElement): Element => radio.closest('label') ?? radio;

const ticked = (radios: readonly HTMLElement[]): boolean[] =>
  radios.map((radio) => optionOf(radio).querySelector('svg') !== null);

export const NamesItsRowForScreenReaders: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Departure' })).toHaveTextContent('Leave now Leave later Leave tomorrow');
  }
};

export const ChecksOnlyTheOptionSelected: Story = {
  play: ({ canvas }) => {
    expect(canvas.getAllByRole<HTMLInputElement>('radio').map(({ checked }) => checked)).toEqual([false, true, false]);
  }
};

export const TicksOnlyThePillSelected: Story = {
  play: ({ canvas }) => {
    expect(ticked(canvas.getAllByRole('radio'))).toEqual([false, true, false]);
  }
};

export const TellsWhichPillIsPressed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Leave tomorrow' }));
    expect(picked).toEqual(['tomorrow']);
  }
};

export const TicksNothingInBlock: Story = {
  args: { look: 'block' },
  play: ({ canvas }) => {
    expect(ticked(canvas.getAllByRole('radio'))).toEqual([false, false, false]);
  }
};

export const SharesTheWidthEquallyInBlock: Story = {
  args: { look: 'block' },
  play: async ({ canvas }) => {
    const [first, , last] = canvas.getAllByRole('radio').map((radio) => optionOf(radio).getBoundingClientRect().width);
    await waitFor(() => expect(first).toBe(last));
  }
};
