import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { ThemeChoice } from '../../domain/choose-theme';
import ThemeSwitcher from './theme-switcher.slot.svelte';

const meta: Meta<typeof ThemeSwitcher> = {
  component: ThemeSwitcher,
  args: { choice: of<ThemeChoice>('system'), onChoose: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof ThemeSwitcher>;

const chosenTheme = new BehaviorSubject<ThemeChoice>('system');

export const GroupsTheThemesUnderTheirLabel: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Theme' })).toBeVisible();
  }
};

export const ChecksTheChosenTheme: Story = {
  args: { choice: of<ThemeChoice>('dark') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Dark' })).toBeChecked();
  }
};

export const LeavesTheOtherThemesUnchecked: Story = {
  args: { choice: of<ThemeChoice>('dark') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Auto' })).not.toBeChecked();
  }
};

export const MarksTheDocumentWithTheChosenTheme: Story = {
  args: { choice: of<ThemeChoice>('light') },
  play: async () => {
    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('light'));
  }
};

export const ShowsTheDocumentInTheDarkColourSchemeOnceTheVisitorChoosesTheDarkTheme: Story = {
  args: { choice: chosenTheme, onChoose: (choice: ThemeChoice): void => chosenTheme.next(choice) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Dark' }));
    await waitFor(() => expect(getComputedStyle(document.documentElement).colorScheme).toBe('dark'));
  }
};
