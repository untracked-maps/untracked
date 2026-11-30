import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import type { CategoryChoice, CategoryKey } from '../../../../domain/categories';
import KindNamed from './kind-named.slot.svelte';

const meta: Meta<typeof KindNamed> = {
  component: KindNamed,
  args: { named: of<CategoryKey | undefined>('bakeries'), onChoose: (): void => undefined, onClear: (): void => undefined }
};

export default meta;

type Story = StoryObj<typeof KindNamed>;

const BAKERIES_NEAR_YOU = /^Bakeries near you/u;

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
    onChoose: (category: CategoryKey): void => {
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
