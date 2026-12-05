import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { CategoryChoice } from '../../../../domain/categories';
import type { Named, NamedCategory } from '../../domain/named-category';
import KindNamed from './kind-named.slot.svelte';

const meta: Meta<typeof KindNamed> = {
  component: KindNamed,
  args: {
    named: of<Named | undefined>({ category: 'bakeries' }),
    onChoose: (): void => undefined,
    onClear: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof KindNamed>;

const BAKERIES_NEAR_YOU = /^Bakeries near you/u;

const BAKERIES = /^Bakeries /u;

const PAIN_FRAIS_NEAR_YOU = /^Pain frais near you/u;

const seen: string[] = [];

export const OffersThePlacesOfTheKindNearTheVisitor: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES_NEAR_YOU })).toBeVisible();
  }
};

export const SaysTheyAreAroundTheCentreOfTheMap: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES_NEAR_YOU })).toHaveAccessibleName(
      'Bakeries near you Around the centre of the map'
    );
  }
};

export const OffersNothingWhileNoKindIsNamed: Story = {
  args: { named: of(undefined) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
  }
};

export const ClearsTheFieldThenChoosesTheKind: Story = {
  args: {
    onChoose: ({ category }: Named): void => {
      seen.push(category);
    },
    onClear: (): void => {
      seen.push('cleared');
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: BAKERIES_NEAR_YOU }));
    await waitFor(() => expect(seen).toEqual(['cleared', 'bakeries']));
  }
};

export const NamesTheKindAsTheVisitorDid: Story = {
  args: { choice: of<CategoryChoice>([{ category: 'bakeries', name: 'Pain frais' }]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: PAIN_FRAIS_NEAR_YOU })).toBeVisible();
  }
};

const ELEVENTH: NamedCategory = {
  category: 'bakeries',
  zone: {
    name: 'Paris 11e Arrondissement',
    postcode: '75011',
    center: { longitude: 2.3801, latitude: 48.859 },
    bounds: { west: 2.37, south: 48.85, east: 2.39, north: 48.87 }
  }
};

export const SaysTheArrondissementNamed: Story = {
  args: { named: of(ELEVENTH) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES })).toHaveAccessibleName('Bakeries Arrondissement 11');
  }
};

export const SaysTheFirstArrondissementNamed: Story = {
  args: { named: of({ ...ELEVENTH, zone: { ...ELEVENTH.zone, postcode: '75001' } }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES })).toHaveAccessibleName('Bakeries Arrondissement 1');
  }
};

export const SaysTheStationNamed: Story = {
  args: { named: of({ ...ELEVENTH, zone: { ...ELEVENTH.zone, name: 'Bastille', postcode: undefined } }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES })).toHaveAccessibleName('Bakeries Bastille');
  }
};

export const SaysThePlaceIsNotFound: Story = {
  args: { named: of<NamedCategory>({ category: 'bakeries', unknown: 'saint-malo' }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: BAKERIES })).toHaveAccessibleName(
      'Bakeries “saint-malo” not found: searching around the map'
    );
  }
};

const ASKED: NamedCategory = { ...ELEVENTH, when: { kind: 'day', daysAhead: 1 }, active: ['takeaway'] };

const BAKERIES_OPEN = /^Bakeries open/u;

export const SaysWhatTheVisitorAsked: Story = {
  args: { named: of(ASKED) },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: BAKERIES_OPEN })).toHaveAccessibleName(
      'Bakeries open tomorrow with takeaway Arrondissement 11 · from the known hours'
    );
  }
};

const askedChosen: Named[] = [];

export const ChoosesWhatTheVisitorAsked: Story = {
  args: {
    named: of(ASKED),
    onChoose: (named: Named): void => {
      askedChosen.push(named);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: BAKERIES_OPEN }));
    await waitFor(() => expect(askedChosen).toEqual([ASKED]));
  }
};

const MY_PLACES_ROW = /^My places/u;

const MES_COINS_ROW = /^Mes coins/u;

const MY_PLACES_NAMED: Named = { category: 'my-places' };

export const OffersMyPlacesForTheirWords: Story = {
  args: { named: of(MY_PLACES_NAMED) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: MY_PLACES_ROW })).toHaveAccessibleName('My places Your saved places');
  }
};

export const NamesMyPlacesAsTheVisitorDid: Story = {
  args: { named: of(MY_PLACES_NAMED), choice: of<CategoryChoice>([{ category: 'my-places', name: 'Mes coins' }]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: MES_COINS_ROW })).toBeVisible();
  }
};

const myPlacesChosen: Named[] = [];

export const ChoosesMyPlaces: Story = {
  args: {
    named: of(MY_PLACES_NAMED),
    onChoose: (named: Named): void => {
      myPlacesChosen.push(named);
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: MY_PLACES_ROW }));
    await waitFor(() => expect(myPlacesChosen).toEqual([MY_PLACES_NAMED]));
  }
};
