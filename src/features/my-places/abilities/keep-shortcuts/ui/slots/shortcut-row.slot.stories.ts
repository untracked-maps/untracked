import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, of, Subject } from 'rxjs';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { page } from 'vitest/browser';
import type { SavedPlace } from '../../../../domain/place-lists';
import type { OwnShortcut, Shortcuts } from '../../../../domain/shortcuts';
import type { ShortcutEdit } from '../../domain/keep-shortcuts';
import type { WindowMode } from '../components/shortcuts.presenter';
import ShortcutRow from './shortcut-row.slot.svelte';

const PALAIS: SavedPlace = { id: 'palais', name: 'Grand Palais', coordinates: { longitude: 2.3125, latitude: 48.8661 } };

const FOOT: OwnShortcut = { id: 'shortcut-3', name: 'Foot', icon: 'sport', place: PALAIS };

const SOME: Shortcuts = { home: PALAIS, own: [FOOT] };

const FULL: Shortcuts = {
  own: [...new Array(30).keys()].map(
    (index): OwnShortcut => ({ id: `shortcut-${index + 1}`, name: 'Foot', icon: 'sport', place: PALAIS })
  )
};

type Told = ShortcutEdit | SavedPlace | WindowMode | string;

type Recorded = {
  readonly told: Told[];
  readonly args: {
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly onOpen: (place: SavedPlace) => void;
    readonly onWindow: (mode: WindowMode) => void;
    readonly vibrate: (milliseconds: number) => void;
  };
};

const recorded = (): Recorded => {
  const told: Told[] = [];
  return {
    told,
    args: {
      onEdit: (edit): void => {
        told.push(edit);
      },
      onOpen: (place): void => {
        told.push(place);
      },
      onWindow: (mode): void => {
        told.push(mode);
      },
      vibrate: (milliseconds): void => {
        told.push(`vibrated ${milliseconds} ms`);
      }
    }
  };
};

const meta: Meta<typeof ShortcutRow> = {
  component: ShortcutRow,
  args: { shortcuts: of(SOME), ...recorded().args }
};

export default meta;

type Story = StoryObj<typeof ShortcutRow>;

const HOME = { name: 'Home: directions to Grand Palais' };

const SHIFT_F10 = ['{Shift>}', '{F10}', '{/Shift}'].join('');

const FOOT_BUTTON = { name: 'Foot: directions to Grand Palais' };

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const pointerDown = (): PointerEvent =>
  new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10, pointerId: 1, isPrimary: true });

const button = async (canvasElement: HTMLElement, name: string | RegExp): Promise<HTMLElement> =>
  within(canvasElement).findByRole('button', { name });

const menuOf = async (canvasElement: HTMLElement, name: string): Promise<HTMLElement> => {
  await userEvent.pointer({ keys: '[MouseRight]', target: await button(canvasElement, name) });
  return within(document.body).findByRole('dialog', { name: 'Shortcut “Foot”' });
};

const homeMenuOf = async (canvasElement: HTMLElement): Promise<HTMLElement> => {
  await userEvent.pointer({ keys: '[MouseRight]', target: await button(canvasElement, HOME.name) });
  return within(document.body).findByRole('dialog', { name: 'Shortcut “Home”' });
};

export const NamesTheRowOfShortcuts: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('list', { name: 'Shortcuts' })).toBeVisible();
  }
};

export const ShowsHomeWorkTheirOwnThenNewWithWhatEachDoes: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('list');
    expect(canvas.getAllByRole('button').map((shown) => shown.textContent?.trim())).toEqual([
      'Home Directions',
      'Work Add',
      'Foot Directions',
      'New'
    ]);
  }
};

export const NamesOneDefinedShortcutWithItsPlace: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', HOME)).toBeVisible();
  }
};

export const TellsHowToOpenTheMenu: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', HOME)).toHaveAccessibleDescription(
      'Long press to edit, or the Menu key or Shift + F10 on a keyboard'
    );
  }
};

export const TellsOfNoMenuOnAnUndefinedShortcut: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Work Add' })).not.toHaveAccessibleDescription();
  }
};

export const InvitesToAddAnUndefinedShortcut: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Work Add' })).toBeVisible();
  }
};

const ACCENT = 'rgb(42, 91, 215)';

export const DrawsAnUndefinedShortcutInTheAccent: Story = {
  play: async ({ canvas }) => {
    const work = await canvas.findByRole('button', { name: 'Work Add' });
    await expect(work.querySelector('svg')).toHaveStyle({ stroke: ACCENT });
  }
};

export const WritesTheNameOfOneShortcutInStrongType: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Foot')).toHaveStyle({ fontWeight: '600' });
  }
};

export const WritesNewInTheAccent: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('New')).toHaveStyle({ color: ACCENT });
  }
};

export const OpensTheMenuUnderItsShortcut: Story = {
  play: async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement, FOOT_BUTTON.name);
    const foot = await button(canvasElement, FOOT_BUTTON.name);
    expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(foot.getBoundingClientRect().bottom);
  }
};

export const DrawsEachChoiceOfTheMenu: Story = {
  play: async ({ canvasElement }) => {
    expect((await menuOf(canvasElement, FOOT_BUTTON.name)).querySelectorAll('button > svg')).toHaveLength(3);
  }
};

export const NamesTheButtonOfOneNewShortcut: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'New shortcut' })).toBeVisible();
  }
};

const opening = recorded();

export const OpensThePlaceOfOneDefinedShortcut: Story = {
  args: opening.args,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', FOOT_BUTTON));
    expect(opening.told).toEqual([PALAIS]);
  }
};

const asking = recorded();

export const AsksTheAddressOfAnUndefinedShortcut: Story = {
  args: asking.args,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Work Add' }));
    expect(asking.told).toEqual([{ kind: 'asked', waiting: { kind: 'fixed', shortcut: 'work' } }]);
  }
};

const making = recorded();

export const OpensTheWindowOfOneNewShortcut: Story = {
  args: making.args,
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'New shortcut' }));
    expect(making.told).toEqual([{ kind: 'new' }]);
  }
};

export const OffersNoNewShortcutBeyondThirty: Story = {
  args: { shortcuts: of(FULL) },
  play: async ({ canvas }) => {
    await canvas.findByRole('list');
    expect(canvas.queryByRole('button', { name: 'New shortcut' })).toBeNull();
  }
};

export const ShowsNothingUntilTheShortcutsAreRead: Story = {
  args: { shortcuts: NEVER },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('ul')).toBeNull());
  }
};

export const OffersTheMenuOnRightClick: Story = {
  play: async ({ canvasElement }) => {
    await expect(await menuOf(canvasElement, FOOT_BUTTON.name)).toBeVisible();
  }
};

export const OffersToChangeTheNameAndIconOfTheirOwn: Story = {
  play: async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement, FOOT_BUTTON.name);
    expect(
      within(menu)
        .getAllByRole('button')
        .map((item) => item.textContent)
    ).toEqual(['Name and icon', 'Change the address', 'Delete']);
  }
};

export const OffersNoNameForHomeOrWork: Story = {
  play: async ({ canvasElement }) => {
    const menu = await homeMenuOf(canvasElement);
    expect(
      within(menu)
        .getAllByRole('button')
        .map((item) => item.textContent)
    ).toEqual(['Change the address', 'Delete']);
  }
};

export const FocusesTheFirstItemOfTheMenu: Story = {
  play: async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement, FOOT_BUTTON.name);
    await expect(within(menu).getByRole('button', { name: 'Name and icon' })).toHaveFocus();
  }
};

export const OffersNoMenuOnAnUndefinedShortcut: Story = {
  play: async ({ canvas }) => {
    await userEvent.pointer({ keys: '[MouseRight]', target: await canvas.findByRole('button', { name: 'Work Add' }) });
    expect(within(document.body).queryByRole('dialog')).toBeNull();
  }
};

export const OffersTheMenuWithTheMenuKey: Story = {
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', FOOT_BUTTON)).focus();
    await userEvent.keyboard('{ContextMenu}');
    await expect(await within(document.body).findByRole('dialog')).toBeVisible();
  }
};

export const OffersTheMenuWithShiftF10: Story = {
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', FOOT_BUTTON)).focus();
    await userEvent.keyboard(SHIFT_F10);
    await expect(await within(document.body).findByRole('dialog')).toBeVisible();
  }
};

export const OffersNoMenuWithF10Alone: Story = {
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', FOOT_BUTTON)).focus();
    await userEvent.keyboard('{F10}');
    expect(within(document.body).queryByRole('dialog')).toBeNull();
  }
};

export const OffersTheMenuOnOneLongPress: Story = {
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', FOOT_BUTTON)).dispatchEvent(pointerDown());
    await expect(await within(document.body).findByRole('dialog', {}, { timeout: 2000 })).toBeVisible();
  }
};

const held = recorded();

export const VibratesOnOneLongPress: Story = {
  args: held.args,
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', FOOT_BUTTON)).dispatchEvent(pointerDown());
    await pause(600);
    expect(held.told).toEqual(['vibrated 10 ms']);
  }
};

const heldThenReleased = recorded();

export const OpensNoPlaceOnTheClickOfOneLongPress: Story = {
  args: heldThenReleased.args,
  play: async ({ canvas }) => {
    const foot = await canvas.findByRole('button', FOOT_BUTTON);
    foot.dispatchEvent(pointerDown());
    await pause(600);
    foot.click();
    expect(heldThenReleased.told).toEqual(['vibrated 10 ms']);
  }
};

export const KeepsTheMenuOnceTheLongPressIsReleased: Story = {
  play: async ({ canvas }) => {
    await page.elementLocator(await canvas.findByRole('button', FOOT_BUTTON)).click({ delay: 700 });
    await pause(200);
    await expect(within(document.body).getByRole('dialog', { name: 'Shortcut “Foot”' })).toBeVisible();
  }
};

const heldThenClosed = recorded();

export const OpensThePlaceOnTheFirstTouchAfterOneLongPressWithoutClick: Story = {
  args: heldThenClosed.args,
  play: async ({ canvas }) => {
    const foot = await canvas.findByRole('button', FOOT_BUTTON);
    foot.dispatchEvent(pointerDown());
    await pause(600);
    foot.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1 }));
    await page.elementLocator(foot).click();
    expect(heldThenClosed.told.at(-1)).toEqual(PALAIS);
  }
};

const heldUndefined = recorded();

export const AsksTheAddressAfterOneLongPressOnAnUndefinedShortcut: Story = {
  args: heldUndefined.args,
  play: async ({ canvas }) => {
    const work = await canvas.findByRole('button', { name: 'Work Add' });
    work.dispatchEvent(pointerDown());
    await pause(600);
    work.click();
    expect(heldUndefined.told.at(-1)).toEqual({ kind: 'asked', waiting: { kind: 'fixed', shortcut: 'work' } });
  }
};

const heldThenMenu = recorded();

export const OpensThePlaceAgainOnceTheMenuIsClosed: Story = {
  args: heldThenMenu.args,
  play: async ({ canvasElement }) => {
    (await menuOf(canvasElement, FOOT_BUTTON.name)).hidePopover();
    await userEvent.click(await button(canvasElement, FOOT_BUTTON.name));
    expect(heldThenMenu.told).toEqual([PALAIS]);
  }
};

const renamed = recorded();

export const OpensTheWindowToChangeTheNameAndIcon: Story = {
  args: renamed.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(await menuOf(canvasElement, FOOT_BUTTON.name)).getByRole('button', { name: 'Name and icon' }));
    expect(renamed.told).toEqual([{ kind: 'edit', shortcut: FOOT }]);
  }
};

const moved = recorded();

export const AsksOneNewAddressForTheirOwn: Story = {
  args: moved.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(await menuOf(canvasElement, FOOT_BUTTON.name)).getByRole('button', { name: 'Change the address' })
    );
    expect(moved.told).toEqual([{ kind: 'asked', waiting: { kind: 'moved', id: 'shortcut-3' } }]);
  }
};

const movedHome = recorded();

export const AsksOneNewAddressForHome: Story = {
  args: movedHome.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(await homeMenuOf(canvasElement)).getByRole('button', { name: 'Change the address' }));
    expect(movedHome.told).toEqual([{ kind: 'asked', waiting: { kind: 'fixed', shortcut: 'home' } }]);
  }
};

const deleted = recorded();

export const DeletesTheShortcut: Story = {
  args: deleted.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(await menuOf(canvasElement, FOOT_BUTTON.name)).getByRole('button', { name: 'Delete' }));
    expect(deleted.told).toEqual([{ kind: 'deleted', shortcut: 'shortcut-3' }]);
  }
};

export const ClosesTheMenuOnceOneChoiceIsMade: Story = {
  play: async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement, FOOT_BUTTON.name);
    await userEvent.click(within(menu).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  }
};

export const GivesTheFocusBackToTheShortcut: Story = {
  play: async ({ canvasElement }) => {
    (await menuOf(canvasElement, FOOT_BUTTON.name)).hidePopover();
    await waitFor(async () => expect(await button(canvasElement, FOOT_BUTTON.name)).toHaveFocus());
  }
};

const menuToggles: boolean[] = [];

const menuClosings = new Subject<void>();

export const TellsWhenTheMenuOpens: Story = {
  args: {
    menu: {
      onToggle: (open: boolean): void => {
        menuToggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async ({ canvasElement }) => {
    await menuOf(canvasElement, FOOT_BUTTON.name);
    expect(menuToggles).toEqual([true]);
  }
};

export const ClosesTheMenuWhenAsked: Story = {
  args: { menu: { onToggle: (): void => undefined, closings: menuClosings } },
  play: async ({ canvasElement }) => {
    await menuOf(canvasElement, FOOT_BUTTON.name);
    menuClosings.next();
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull());
  }
};
