import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import type { DistrictSheet } from '../../domain/open-district';
import DistrictSheetCard from './district-sheet.slot.svelte';

const MARAIS: DistrictSheet = {
  status: 'open',
  district: {
    name: 'Le Marais',
    postalCode: '75004',
    addressLocality: 'Paris',
    coordinates: { longitude: 2.36, latitude: 48.859 }
  },
  outline: []
};

const meta: Meta<typeof DistrictSheetCard> = {
  component: DistrictSheetCard,
  args: { sheet: of(MARAIS), onClose: (): void => undefined },
  parameters: {
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        shortPhone: { name: 'Short phone', styles: { width: '390px', height: '160px' } }
      }
    }
  }
};

export default meta;

type Story = StoryObj<typeof DistrictSheetCard>;

const marais = (): HTMLElement => screen.getByRole('region', { name: 'Le Marais' });

export const IsRegionNamedByTheDistrict: Story = {
  play: async () => {
    await waitFor(() => expect(marais()).toBeVisible());
  }
};

export const GivesTheCityOfTheDistrictUnderItsName: Story = {
  play: async () => {
    await waitFor(() => expect(within(marais()).getByText('Paris', { exact: true })).toBeVisible());
  }
};

export const ShowsNothingWhileNoDistrictIsOpen: Story = {
  args: { sheet: of<DistrictSheet>({ status: 'closed' }) },
  play: async () => {
    await expect(screen.queryByRole('region')).not.toBeInTheDocument();
  }
};

const closedByButton: string[] = [];

export const ClosesWithItsButton: Story = {
  args: {
    onClose: (): void => {
      closedByButton.push('closed');
    }
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Close the sheet' }));
    expect(closedByButton).toEqual(['closed']);
  }
};

const closedFromOutside: string[] = [];

const closings = new Subject<void>();

export const ClosesOnceAskedFromOutside: Story = {
  args: {
    onClose: (): void => {
      closedFromOutside.push('closed');
    },
    closings
  },
  play: async () => {
    await screen.findByRole('region', { name: 'Le Marais' });
    closings.next();
    expect(closedFromOutside).toEqual(['closed']);
  }
};

const followed = new BehaviorSubject<DistrictSheet>(MARAIS);

export const FollowsTheDistrictOpened: Story = {
  args: { sheet: followed },
  play: async () => {
    followed.next({ ...MARAIS, district: { ...MARAIS.district, name: 'Batignolles' } });
    await waitFor(() => expect(screen.getByRole('region', { name: 'Batignolles' })).toBeVisible());
  }
};

const heights: number[] = [];

export const TellsItsHeightToThePage: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    onSheetHeight: (height: number): void => {
      heights.push(height);
    }
  },
  play: async () => {
    await waitFor(() => expect(heights.some((height) => height > 0)).toBe(true));
  }
};

export const HasNoShareButton: Story = {
  play: async () => {
    await screen.findByRole('region', { name: 'Le Marais' });
    await expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
  }
};

export const CanBeEnlargedThenReducedOnceItFillsSmallScreen: Story = {
  globals: { viewport: { value: 'shortPhone' } },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Enlarge the sheet' }));
    await expect(await screen.findByRole('button', { name: 'Reduce the sheet' })).toBeInTheDocument();
  }
};
