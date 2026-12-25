import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor, within } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import type { CategoryChoice } from '../../../../domain/categories';
import type { CategoryEdit } from '../../domain/customise-categories';
import CategoriesEditor from './categories-editor.slot.svelte';

const CHOICE: CategoryChoice = [
  { category: 'restaurants' },
  { category: 'cafes', name: 'Mes cafés' },
  { category: 'pharmacies' },
  { category: 'bakeries', hidden: true },
  { category: 'parks', hidden: true }
];

const meta: Meta<typeof CategoriesEditor> = {
  component: CategoriesEditor,
  args: {
    id: 'categories-editor',
    choice: of(CHOICE),
    open: of(true),
    onEdit: (): void => undefined,
    onTell: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof CategoriesEditor>;

type Context = StoryContext<ComponentProps<typeof CategoriesEditor>>;

const opened = async ({ canvasElement }: Context): Promise<HTMLElement> => {
  const dialog = canvasElement.querySelector('dialog');
  dialog?.showModal();
  const editor = within(canvasElement).getByRole('dialog', { name: 'Categories' });
  await waitFor(() => expect(within(editor).getByRole('switch', { name: 'Show Restaurants' })).toBeVisible());
  return editor;
};

const edits: CategoryEdit[] = [];

const told: string[] = [];

const recording: Partial<ComponentProps<typeof CategoriesEditor>> = {
  onEdit: (edit: CategoryEdit): void => {
    edits.push(edit);
  },
  onTell: (text: string): void => {
    told.push(text);
  }
};

const lastEdit = (): CategoryEdit | undefined => edits.at(-1);

export const HidesMyPlacesSwitchedOff: Story = {
  args: { ...recording, choice: of([{ category: 'my-places' }, ...CHOICE]) },
  play: async (context) => {
    await context.userEvent.click(within(await opened(context)).getByRole('switch', { name: 'Show My places' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'shown', category: 'my-places', shown: false }));
  }
};

export const IsTitledCategories: Story = {
  play: async (context) => {
    await expect(await opened(context)).toHaveAccessibleName('Categories');
  }
};

export const SaysWhatTheVisitorChooses: Story = {
  play: async (context) => {
    await expect(await opened(context)).toHaveAccessibleDescription('Choose which ones show, their order and their name.');
  }
};

export const DrawsNothingWhileClosed: Story = {
  args: { open: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('switch', { hidden: true })).not.toBeInTheDocument();
  }
};

export const ListsTheRowWithEveryCategorySwitchedOn: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByRole('switch', { name: 'Show Mes cafés' })).toBeChecked();
  }
};

export const GivesEachCategoryOfTheRowOwnField: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByRole('textbox', { name: 'Name of the category Mes cafés' })).toHaveValue('Mes cafés');
  }
};

export const HidesAnyCategorySwitchedOff: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('switch', { name: 'Show Pharmacies' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'shown', category: 'pharmacies', shown: false }));
  }
};

export const NamesAnyCategoryOnceTheFieldIsLeft: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    const field = within(editor).getByRole('textbox', { name: 'Name of the category Restaurants' });
    await context.userEvent.clear(field);
    await context.userEvent.type(field, 'Tables');
    await context.userEvent.tab();
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'named', category: 'restaurants', name: 'Tables' }));
  }
};

export const WritesTheNameAgainInTheFieldLeftBlank: Story = {
  play: async (context) => {
    const editor = await opened(context);
    const field = within(editor).getByRole('textbox', { name: 'Name of the category Restaurants' });
    await context.userEvent.clear(field);
    await context.userEvent.type(field, '   ');
    await context.userEvent.tab();
    await waitFor(() => expect(field).toHaveValue('Restaurants'));
  }
};

export const MovesAnyCategoryUp: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('button', { name: 'Move Pharmacies up' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'moved', category: 'pharmacies', by: -1 }));
  }
};

export const MovesAnyCategoryDown: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('button', { name: 'Move Restaurants down' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'moved', category: 'restaurants', by: 1 }));
  }
};

export const MovesTheFirstCategoryNoHigher: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByRole('button', { name: 'Move Restaurants up' })).toBeDisabled();
  }
};

export const MovesTheLastCategoryNoLower: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByRole('button', { name: 'Move Pharmacies down' })).toBeDisabled();
  }
};

export const CountsTheHiddenCategoriesOfAnyGroup: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByText('Food and drink').parentElement).toHaveTextContent('1 available');
  }
};

export const ShowsAnyCategoryOfAnyGroupSwitchedOn: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByText('Food and drink'));
    await context.userEvent.click(within(editor).getByRole('switch', { name: 'Show Bakeries' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'shown', category: 'bakeries', shown: true }));
  }
};

export const ShowsAnyWholeGroup: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('button', { name: 'Show all “Food and drink”' }));
    await waitFor(() => expect(lastEdit()).toEqual({ kind: 'group', group: 'food-and-drink', shown: true }));
  }
};

export const TellsHowManyCategoriesAnyWholeGroupAdds: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('button', { name: 'Show all “Sport and outdoors”' }));
    await waitFor(() => expect(told.at(-1)).toBe('1 category added to the bar'));
  }
};

export const OffersToHideAnyGroupWithNothingHidden: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await expect(within(editor).getByRole('button', { name: 'Hide all “Health and animals”' })).toHaveTextContent('Hide all');
  }
};

export const FindsAnyHiddenCategoryByPartOfItsName: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.type(within(editor).getByRole('searchbox', { name: 'Search for a category' }), 'arks and');
    await waitFor(() => expect(within(editor).getByRole('switch', { name: 'Show Parks and gardens' })).toBeVisible());
  }
};

export const SaysWhenNoHiddenCategoryHasTheName: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.type(within(editor).getByRole('searchbox', { name: 'Search for a category' }), 'Mes cafés');
    await waitFor(() => expect(within(editor).getByText('No category of that name.')).toBeVisible());
  }
};

export const GoesBackToTheOriginalCategories: Story = {
  args: recording,
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByRole('button', { name: 'Back to the original categories' }));
    await waitFor(() => expect([lastEdit(), told.at(-1)]).toEqual([{ kind: 'reset' }, 'Original categories restored']));
  }
};

export const OutlinesEverySwitchedOffSwitch: Story = {
  play: async (context) => {
    const editor = await opened(context);
    await context.userEvent.click(within(editor).getByText('Food and drink'));
    await expect(within(editor).getByRole('switch', { name: 'Show Bakeries' })).toHaveStyle({
      boxShadow: 'rgb(103, 107, 114) 0px 0px 0px 1px inset'
    });
  }
};

const reached = (element: Element): Element | null => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return document.elementFromPoint(x + width / 2, y + height / 2);
};

export const KeepsTheNoticeWithinReachOverTheEditor: Story = {
  args: { notice: createRawSnippet(() => ({ render: (): string => '<button type="button">Undo</button>' })) },
  globals: { viewport: { value: 'phone' } },
  play: async (context) => {
    const undo = within(await opened(context)).getByRole('button', { name: 'Undo' });
    await waitFor(() => expect(reached(undo)).toBe(undo));
  }
};

export const ShowsNoNoticeWithoutOne: Story = {
  play: async (context) => {
    expect((await opened(context)).querySelector('[data-window-notice]')).toBeNull();
  }
};
