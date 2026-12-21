import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject } from 'rxjs';
import { expect } from 'storybook/test';
import InstallReminder from './install-reminder.slot.svelte';

const ICON = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E';

const answer = new BehaviorSubject('none');

const meta: Meta<typeof InstallReminder> = {
  component: InstallReminder,
  args: { icon: ICON, onLater: (): void => answer.next('later'), onInstall: (): void => answer.next('install') }
};

export default meta;

type Story = StoryObj<typeof InstallReminder>;

export const NamesItsRegionAfterItsTitle: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Add the app to your home screen' })).toBeVisible();
  }
};

export const SaysWhatTheAppBrings: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('It opens like an app, and your places are better protected in it.')).toBeVisible();
  }
};

export const ShowsTheIconOfTheApp: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('presentation')).toHaveAttribute('src', ICON);
  }
};

export const CanBePutOff: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Later' }));
    expect(answer.value).toBe('later');
  }
};

export const InstallsTheApp: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Install' }));
    expect(answer.value).toBe('install');
  }
};
