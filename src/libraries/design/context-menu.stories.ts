import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, Subject } from 'rxjs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { page, userEvent as realUser } from 'vitest/browser';
import ContextMenu from './context-menu.story.svelte';

const meta: Meta<typeof ContextMenu> = {
  component: ContextMenu
};

export default meta;

type Story = StoryObj<typeof ContextMenu>;

const anchorIn = (canvasElement: HTMLElement): Promise<HTMLElement> =>
  within(canvasElement).findByRole('button', { name: 'Foot' });

const opened = async (canvasElement: HTMLElement): Promise<HTMLElement> => {
  await userEvent.pointer({ keys: '[MouseRight]', target: await anchorIn(canvasElement) });
  return within(document.body).findByRole('dialog', { name: 'Shortcut “Foot”' });
};

const noMenu = (): Promise<void> => waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());

export const IsNamedByItsLabel: Story = {
  play: async ({ canvasElement }) => {
    await expect(await opened(canvasElement)).toBeVisible();
  }
};

export const FocusesItsFirstItem: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(await opened(canvasElement)).getByRole('button', { name: 'Rename' })).toHaveFocus();
  }
};

export const OpensBelowItsAnchorWhenNothingIsAbove: Story = {
  play: async ({ canvasElement }) => {
    const menu = await opened(canvasElement);
    const anchor = await anchorIn(canvasElement);
    expect(menu.getBoundingClientRect().top).toBeGreaterThan(anchor.getBoundingClientRect().bottom);
  }
};

const choices: string[] = [];

export const MakesTheChoiceTouched: Story = {
  args: {
    onChoose: (choice: string): void => {
      choices.push(choice);
    }
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(await opened(canvasElement)).getByRole('button', { name: 'Delete' }));
    expect(choices).toEqual(['delete']);
  }
};

export const ClosesOnceOneChoiceIsMade: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(await opened(canvasElement)).getByRole('button', { name: 'Delete' }));
    await noMenu();
  }
};

export const GivesTheFocusBackToItsAnchor: Story = {
  play: async ({ canvasElement }) => {
    (await opened(canvasElement)).hidePopover();
    await waitFor(async () => expect(await anchorIn(canvasElement)).toHaveFocus());
  }
};

export const ClosesOnOnePressOutside: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await page.elementLocator(document.body).click({ position: { x: 300, y: 500 } });
    await noMenu();
  }
};

export const ClosesOnOnePressOnItsAnchor: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await page.elementLocator(await anchorIn(canvasElement)).click();
    await noMenu();
  }
};

export const ClosesWithEscape: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await realUser.keyboard('{Escape}');
    await noMenu();
  }
};

const escapes: string[] = [];

export const KeepsEscapeFromWhatIsUnderIt: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    document.addEventListener(
      'keydown',
      ({ key }) => {
        escapes.push(key);
      },
      { once: true }
    );
    await realUser.keyboard('{Escape}');
    expect(escapes).toEqual([]);
  }
};

export const StaysOpenOnAnotherKey: Story = {
  play: async ({ canvasElement }) => {
    const menu = await opened(canvasElement);
    await realUser.keyboard('{Tab}');
    await expect(menu).toBeVisible();
  }
};

const closes: string[] = [];

export const TellsWhenItCloses: Story = {
  args: {
    onClose: (): void => {
      closes.push('closed');
    }
  },
  play: async ({ canvasElement }) => {
    (await opened(canvasElement)).hidePopover();
    await waitFor(() => expect(closes).toEqual(['closed']));
  }
};

const toggles: boolean[] = [];

export const TellsWhenItOpens: Story = {
  args: {
    closable: {
      onToggle: (open: boolean): void => {
        toggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    expect(toggles).toEqual([true]);
  }
};

const closings = new Subject<void>();

export const ClosesWhenAsked: Story = {
  args: { closable: { onToggle: (): void => undefined, closings } },
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    closings.next();
    await noMenu();
  }
};

export const SeparatesItsItems: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(await opened(canvasElement)).getByRole('button', { name: 'Delete' })).toHaveStyle({
      borderBlockStartWidth: '1px'
    });
  }
};
