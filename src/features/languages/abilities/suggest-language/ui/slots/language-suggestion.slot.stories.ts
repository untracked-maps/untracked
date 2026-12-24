import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { suggestLanguage } from '../../domain/suggest-language';
import LanguageSuggestion from './language-suggestion.slot.svelte';

const meta: Meta<typeof LanguageSuggestion> = {
  component: LanguageSuggestion,
  args: { suggestion: of('fr'), path: '/privacy', onDismiss: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof LanguageSuggestion>;

const dismissed = new BehaviorSubject(false);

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
      preferredLanguages: () => of(['fr-FR']),
      dismissed: () => dismissed
    })(['en', 'fr'], 'en'),
    onDismiss: (): void => dismissed.next(true)
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(canvas.queryByRole('complementary')).not.toBeInTheDocument());
  }
};

const VIEW = '#map=17/48.8606/2.3377';

export const LeadsToTheViewOfThePageAtTheClick: Story = {
  play: async ({ canvas, userEvent }) => {
    const link = canvas.getByRole<HTMLAnchorElement>('link', { name: 'La lire en français' });
    link.addEventListener('click', (event) => event.preventDefault());
    location.hash = VIEW;
    await userEvent.click(link);
    expect(link.hash).toBe(VIEW);
  }
};
