import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import Tabs from './tabs.svelte';

const EVERY_TAB = /^\s*Walk\s*25 min\s*Bike\s*9 min\s*Car\s*11 min\s*$/u;

const selections: string[] = [];

const meta: Meta<typeof Tabs> = {
  component: Tabs,
  args: {
    label: 'Modes',
    tabs: [
      { value: 'walk', label: 'Walk', detail: '25 min' },
      { value: 'bike', label: 'Bike', detail: '9 min' },
      { value: 'car', label: 'Car', detail: '11 min' }
    ],
    selected: 'bike',
    onSelect: (value: string): void => {
      selections.push(value);
    },
    children: createRawSnippet(() => ({ render: (): string => '<p>Route by bike</p>' }))
  }
};

export default meta;

type Story = StoryObj<typeof Tabs>;

export const NamesItsTabsWithTheirDetail: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tablist', { name: 'Modes' })).toHaveTextContent(EVERY_TAB);
  }
};

export const MarksTheTabSelected: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { name: 'Bike 9 min' })).toHaveAttribute('aria-selected', 'true');
  }
};

export const NamesThePanelAfterTheTabSelected: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tabpanel', { name: 'Bike 9 min' })).toHaveTextContent('Route by bike');
  }
};

export const KeepsOnlyTheTabSelectedInTheTabOrder: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'Bike 9 min' })).toHaveFocus();
  }
};

export const SelectsTheTabClicked: Story = {
  play: async ({ canvas }) => {
    selections.length = 0;
    await userEvent.click(canvas.getByRole('tab', { name: 'Car 11 min' }));
    expect(selections).toEqual(['car']);
  }
};

export const SelectsTheNextTabWithAnArrow: Story = {
  play: async ({ canvas }) => {
    selections.length = 0;
    canvas.getByRole('tab', { name: 'Bike 9 min' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(selections).toEqual(['car']);
  }
};

export const MovesTheFocusWithAnArrow: Story = {
  play: async ({ canvas }) => {
    canvas.getByRole('tab', { name: 'Bike 9 min' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('tab', { name: 'Walk 25 min' })).toHaveFocus();
  }
};

export const IgnoresOtherKeys: Story = {
  play: async ({ canvas }) => {
    selections.length = 0;
    canvas.getByRole('tab', { name: 'Bike 9 min' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(selections).toEqual(['bike']);
  }
};

export const DrawsThePictogramOfEachTab: Story = {
  args: {
    pictogram: createRawSnippet((value: () => string) => ({ render: (): string => `<i data-pictogram="${value()}"></i>` }))
  },
  play: ({ canvasElement }) => {
    expect(
      [...canvasElement.querySelectorAll('[role="tab"] [data-pictogram]')].map((drawn) => drawn.getAttribute('data-pictogram'))
    ).toEqual(['walk', 'bike', 'car']);
  }
};

export const AddsTheHintOfTheTabToItsName: Story = {
  args: {
    tabs: [
      { value: 'walk', label: 'Walk', detail: '25 min' },
      { value: 'transit', label: 'Transit', detail: '', hint: 'no useful transit' }
    ],
    selected: 'walk'
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('tab', { name: 'Transit no useful transit' })).toBeVisible();
  }
};

const drawnTabs: Story['args'] = {
  tabs: [
    { value: 'walk', label: 'On foot' },
    { value: 'bike', label: 'Bike' },
    { value: 'transit', label: 'Public lines' },
    { value: 'car', label: 'Voyage' }
  ],
  pictogram: createRawSnippet(() => ({
    render: (): string => '<svg viewBox="0 0 24 24" style="inline-size: 18px; block-size: 18px; flex: none"></svg>'
  }))
};

const widthsOf = (canvasElement: HTMLElement, selector: string): readonly number[] =>
  [...canvasElement.querySelectorAll(selector)].map((element) => element.getBoundingClientRect().width);

const heightOf = (element: Element): number => element.getBoundingClientRect().height;

export const ShowsOnlyTheDetailBesideThePictogram: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(heightOf(canvas.getByText('Bike'))).toBe(1));
  }
};

export const ShowsTheNameOfEachTabWithoutDetail: Story = {
  args: drawnTabs,
  play: async ({ canvas }) => {
    await waitFor(() => expect(heightOf(canvas.getByText('Bike'))).toBeGreaterThan(10));
  }
};

export const KeepsItsTabsOnOneLine: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(heightOf(canvas.getByRole('tab', { name: 'Bike 9 min' }))).toBe(42));
  }
};

export const DrawsThePictogramsOnPhones: Story = {
  args: drawnTabs,
  play: async ({ canvasElement }) => {
    canvasElement.style.setProperty('inline-size', '18rem');
    await waitFor(() => expect(widthsOf(canvasElement, '[role="tab"] svg')).toEqual([18, 18, 18, 18]));
  }
};

export const KeepsEachNameInItsTab: Story = {
  args: drawnTabs,
  play: async ({ canvasElement }) => {
    canvasElement.style.setProperty('inline-size', '18rem');
    await waitFor(() => {
      const tabs = widthsOf(canvasElement, 'button');
      expect(widthsOf(canvasElement, '.name').filter((width, index) => width > (tabs[index] ?? 0))).toEqual([]);
    });
  }
};
