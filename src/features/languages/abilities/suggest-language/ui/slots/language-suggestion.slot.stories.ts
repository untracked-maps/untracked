import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { suggestLanguage } from '../../domain/suggest-language';
import { localDismissal } from '../../implementation/browser/local-dismissal';
import { browserPreferredLanguages } from '../../implementation/browser/preferred-languages';
import LanguageSuggestion from './language-suggestion.slot.svelte';

const meta: Meta<typeof LanguageSuggestion> = {
  component: LanguageSuggestion,
  args: { suggestion: of('fr'), path: '/privacy', onDismiss: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof LanguageSuggestion>;

const memoryStorage = (): Pick<Storage, 'getItem' | 'setItem'> => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value): void => {
      values.set(key, value);
    }
  };
};

const dismissal = localDismissal(memoryStorage());

export const SuggestsThePageInTheSuggestedLanguageWrittenInThatLanguage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'La lire en français' })).toHaveAttribute('href', '/fr/privacy');
  }
};

export const SaysInTheSuggestedLanguageThatThePageExistsInIt: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Cette page existe en français.')).toBeVisible();
  }
};

export const NamesTheBannerInTheSuggestedLanguage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('complementary', { name: 'Suggestion de langue' })).toBeVisible();
  }
};

export const MarksTheBannerWithTheSuggestedLanguage: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('complementary')).toHaveAttribute('lang', 'fr');
  }
};

export const ShowsNothingWhenThereIsNothingToSuggest: Story = {
  args: { suggestion: of(undefined) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('complementary')).not.toBeInTheDocument();
  }
};

export const DisappearsOnceDismissed: Story = {
  args: {
    suggestion: suggestLanguage({
      preferredLanguages: browserPreferredLanguages({ languages: ['fr-FR'] }),
      dismissed: dismissal.dismissed
    })(['en', 'fr'], 'en'),
    onDismiss: dismissal.dismiss
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(canvas.queryByRole('complementary')).not.toBeInTheDocument());
  }
};
