import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, userEvent } from 'storybook/test';
import Licenses from './licenses.svelte';

const meta: Meta<typeof Licenses> = {
  component: Licenses,
  args: {
    licenses: [
      { name: 'sun-times', version: '2.0.0', text: 'Copyright the authors of sun-times' },
      { name: 'streams', version: '7.1.0', license: 'MIT', text: 'Copyright the authors of streams' }
    ],
    licenseTextsHref: '/licenses/LGPL-3.0-only.txt',
    deliveredSourceHref: 'https://github.com/untracked-maps/untracked/tree/v1.2.3'
  }
};

export default meta;

type Story = StoryObj<typeof Licenses>;

export const IsTitledLicenses: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Licenses');
  }
};

export const LeadsToTheSourceCodeOfTheDeliveredVersion: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Source code' })).toHaveAttribute(
      'href',
      'https://github.com/untracked-maps/untracked/tree/v1.2.3'
    );
  }
};

export const SaysTheOpeningHoursAreReadUnderTheLgpl: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('under the LGPL 3.0', { exact: false })).toBeVisible();
  }
};

export const LeadsToTheTextsOfTheLgpl: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'License texts' })).toHaveAttribute('href', '/licenses/LGPL-3.0-only.txt');
  }
};

export const NamesEachSoftwareWithItsVersionAndItsLicense: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')[1]).toHaveTextContent('streams 7.1.0 · MIT');
  }
};

export const NamesSoftwareThatDoesNotStateItsLicense: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent('sun-times 2.0.0');
  }
};

export const HidesTheTextsAtFirst: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Copyright the authors of streams')).not.toBeVisible();
  }
};

export const ShowsTheTextOfTheChosenSoftware: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('streams'));
    await expect(canvas.getByText('Copyright the authors of streams')).toBeVisible();
  }
};
