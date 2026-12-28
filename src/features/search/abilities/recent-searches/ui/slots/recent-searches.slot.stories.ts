import type { Meta, StoryObj } from '@storybook/sveltekit';
import { firstValueFrom, of, ReplaySubject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import type { RecentPlace } from '../../domain/recent-searches';
import RecentSearches from './recent-searches.slot.svelte';

const LOUVRE: RecentPlace = {
  id: 'musee-du-louvre',
  name: 'Musée du Louvre',
  kind: 'museum',
  address: { street: 'Rue de Rivoli', postalCode: '75001', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.337_64, latitude: 48.860_61 }
};

const GARE_DE_LYON: RecentPlace = {
  id: 'gare-de-lyon',
  name: 'Gare de Lyon',
  kind: 'station',
  address: { street: 'Place Louis-Armand', postalCode: '75012', addressLocality: 'Paris', addressCountry: 'FR' },
  coordinates: { longitude: 2.373_01, latitude: 48.844_34 }
};

const meta: Meta<typeof RecentSearches> = {
  component: RecentSearches,
  args: { recents: of([GARE_DE_LYON, LOUVRE]), onChoose: (): void => undefined, onClear: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof RecentSearches>;

const LOUVRE_BUTTON = /^Musée du Louvre/u;

const recentSearches = (): HTMLElement => screen.getByRole('region', { name: 'Recent' });

export const AreListedUnderTheirHeading: Story = {
  play: async () => {
    await expect(recentSearches()).toBeVisible();
  }
};

export const ShowNothingWhileThereIsNone: Story = {
  args: { recents: of([]) },
  play: async () => {
    await expect(screen.queryByRole('region', { name: 'Recent' })).not.toBeInTheDocument();
  }
};

export const ListTheMostRecentFirst: Story = {
  play: async () => {
    await waitFor(() =>
      expect(within(recentSearches()).getByRole('list')).toHaveTextContent(
        'Gare de Lyon Station · Place Louis-Armand, 75012 Paris Musée du Louvre Museum · Rue de Rivoli, 75001 Paris'
      )
    );
  }
};

export const TellTheKindAndTheAddressOfEachPlace: Story = {
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('button', { name: LOUVRE_BUTTON })).toHaveTextContent(
        'Musée du Louvre Museum · Rue de Rivoli, 75001 Paris'
      )
    );
  }
};

export const KeepTheAddressOnOneLine: Story = {
  args: { recents: of([LOUVRE]) },
  play: async ({ canvasElement }) => {
    canvasElement.style.setProperty('inline-size', '12rem');
    const address = await screen.findByText('Museum · Rue de Rivoli, 75001 Paris');
    expect(address.getBoundingClientRect().height).toBe(18);
  }
};

export const ShortenLongAddresses: Story = {
  args: { recents: of([LOUVRE]) },
  play: async () => {
    await expect(screen.getByText('Museum · Rue de Rivoli, 75001 Paris')).toHaveStyle({ textOverflow: 'ellipsis' });
  }
};

const chosen = new ReplaySubject<RecentPlace>(1);

export const PassOnThePlaceChosen: Story = {
  args: { onChoose: (recent: RecentPlace): void => chosen.next(recent) },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: LOUVRE_BUTTON }));
    expect(await firstValueFrom(chosen)).toBe(LOUVRE);
  }
};

const cleared = new ReplaySubject<true>(1);

export const CanBeCleared: Story = {
  args: { onClear: (): void => cleared.next(true) },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(await firstValueFrom(cleared)).toBe(true);
  }
};
