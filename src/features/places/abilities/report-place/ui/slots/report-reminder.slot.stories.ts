import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import ReportReminder from './report-reminder.slot.svelte';

const meta: Meta<typeof ReportReminder> = {
  component: ReportReminder,
  args: { reportedOn: '2026-12-18T12:00:00.000Z', locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof ReportReminder>;

export const RecallsTheDayOfTheReport: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('You reported this place on December 18.')).toBeVisible();
  }
};

export const SaysNothingWithoutReport: Story = {
  args: { reportedOn: undefined },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent('');
  }
};
