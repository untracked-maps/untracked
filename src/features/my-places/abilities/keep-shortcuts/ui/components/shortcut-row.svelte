<script lang="ts">
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import type { longPress, Vibrate } from '#libraries/design/long-press';
  import type { menuPlace } from '#libraries/design/menu-place';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { OwnShortcut, Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import { isFull } from '../../domain/shortcuts';
  import ShortcutIcon from './shortcut-icon.svelte';
  import ShortcutMenu from './shortcut-menu.svelte';
  import { type RowItem, rowOf, type WindowMode } from './shortcuts.presenter';

  type Props = {
    readonly shortcuts: Shortcuts;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly onOpen: (place: SavedPlace) => void;
    readonly onWindow: (mode: WindowMode) => void;
    readonly vibrate: Vibrate;
    readonly press: typeof longPress;
    readonly place: typeof menuPlace;
    readonly menuClosable: Closable;
  };

  const { shortcuts, onEdit, onOpen, onWindow, vibrate, press, place, menuClosable }: Props = $props();

  const uid = $props.id();

  type Shown = { readonly item: RowItem; readonly anchor: HTMLElement };

  const menu: { shown: Shown | undefined } = $state({ shown: undefined });

  const held = $state({ now: false });

  const asked = (shortcut: RowItem['shortcut']): ShortcutEdit =>
    typeof shortcut === 'string'
      ? { kind: 'asked', waiting: { kind: 'fixed', shortcut } }
      : { kind: 'asked', waiting: { kind: 'moved', id: shortcut.id } };

  const touched = (item: RowItem): void => {
    if (held.now) {
      held.now = false;
    } else if (item.place === undefined) {
      onEdit(asked(item.shortcut));
    } else {
      onOpen(item.place);
    }
  };

  const showMenu = (item: RowItem, anchor: HTMLElement): void => {
    if (item.place !== undefined) {
      menu.shown = { item, anchor };
    }
  };

  const ownEdited = (shortcut: OwnShortcut) => (): void => onWindow({ kind: 'edit', shortcut });

  const pressed =
    (item: RowItem) =>
    (button: HTMLElement): (() => void) =>
      press({
        onPress: (): void => {
          held.now = item.place !== undefined;
          showMenu(item, button);
        },
        vibrate
      })(button);

  const keyed =
    (item: RowItem) =>
    (event: KeyboardEvent & { readonly currentTarget: HTMLElement }): void => {
      if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
        event.preventDefault();
        showMenu(item, event.currentTarget);
      }
    };

  const clicked =
    (item: RowItem) =>
    (event: MouseEvent & { readonly currentTarget: HTMLElement }): void => {
      event.preventDefault();
      held.now = false;
      showMenu(item, event.currentTarget);
    };
</script>

<span hidden id="{uid}-menu-help">{m.shortcuts_menu_help()}</span>
<ul aria-label={m.shortcuts_row()}>
  {#each rowOf(shortcuts) as item (item.key)}
    <li>
      <button
        type="button"
        aria-label={item.place === undefined ? undefined : m.shortcuts_label({ name: item.name, place: item.place.name })}
        aria-describedby={item.place === undefined ? undefined : `${uid}-menu-help`}
        onclick={(): void => touched(item)}
        oncontextmenu={clicked(item)}
        onkeydown={keyed(item)}
        {@attach pressed(item)}
      >
        <span class={['round', item.place !== undefined && 'defined']}><ShortcutIcon drawn={item.drawn} /></span>
        <span class="name">{item.name}</span>
        <span class={['does', item.place === undefined && 'add']}
          >{item.place === undefined ? m.shortcuts_add() : m.shortcuts_directions()}</span
        >
      </button>
    </li>
  {/each}
  {#if !isFull(shortcuts)}
    <li>
      <button type="button" aria-label={m.shortcuts_new_label()} onclick={(): void => onWindow({ kind: 'new' })}>
        <span class="round new"><ShortcutIcon drawn="new" /></span>
        <span class="name named-new">{m.shortcuts_new()}</span>
      </button>
    </li>
  {/if}
</ul>
{#snippet shownMenu({ item, anchor }: Shown)}
  <ShortcutMenu
    {anchor}
    {place}
    closable={menuClosable}
    label={m.shortcuts_menu({ name: item.name })}
    onName={typeof item.shortcut === 'string' ? undefined : ownEdited(item.shortcut)}
    onAddress={(): void => onEdit(asked(item.shortcut))}
    onDelete={(): void => onEdit({ kind: 'deleted', shortcut: item.key })}
    onClose={(): void => {
      held.now = false;
      menu.shown = undefined;
    }}
  />
{/snippet}
{#if menu.shown !== undefined}
  {@render shownMenu(menu.shown)}
{/if}

<style>
  ul {
    display: flex;
    gap: 0.875rem;
    padding: 0.5rem calc(var(--sheet-gutter) + 0.125rem) 0.375rem;
    margin: 0;
    overflow-x: auto;
    list-style: none;
    scrollbar-width: none;
  }

  li {
    flex: none;
  }

  button {
    display: grid;
    gap: 0.1875rem;
    justify-items: center;
    inline-size: 4rem;
    padding: 0;
    font: inherit;
    line-height: 1.25;
    color: var(--text);
    cursor: pointer;
    user-select: none;
    background: none;
    border: 0;
    -webkit-touch-callout: none;
  }

  .round {
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    color: var(--accent);
    background: var(--surface-sunken);
    border-radius: 50%;
  }

  .defined {
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  .new {
    background: none;
    border: 1.5px dashed var(--faint);
  }

  .name {
    max-inline-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: var(--font-size-small);
    font-weight: var(--font-weight-strong);
    white-space: nowrap;
  }

  .does {
    font-size: 0.71875rem;
    color: var(--text-muted);
  }

  .add,
  .named-new {
    color: var(--accent);
  }
</style>
