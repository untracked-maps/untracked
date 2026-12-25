<script lang="ts">
  import '#libraries/design/sheet-form.css';
  import '#libraries/design/tokens.css';
  import { untrack } from 'svelte';
  import { m } from '#i18n/messages';
  import IconChoice from '#libraries/design/icon-choice.svelte';
  import PinIcon from '#libraries/design/pin-icon.svelte';
  import type { AddressLine } from '#libraries/postal-address/address-line.presenter';
  import type { ShortcutIcon } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import { iconFor, LONGEST_NAME } from '../../domain/shortcuts';
  import IconDrawing from './shortcut-icon.svelte';
  import { iconChoices, type WindowMode } from './shortcuts.presenter';

  type Props = {
    readonly mode: WindowMode;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly addressLine?: AddressLine | undefined;
  };

  const { mode, onEdit, addressLine }: Props = $props();

  const uid = $props.id();

  type Typed = { readonly name: string; readonly icon: ShortcutIcon };

  const initial = (from: WindowMode): Typed => {
    if (from.kind === 'add') {
      return { name: from.place.name.slice(0, LONGEST_NAME), icon: iconFor(from.place.kind) };
    }
    return from.kind === 'edit' ? { name: from.shortcut.name, icon: from.shortcut.icon } : { name: '', icon: 'other' };
  };

  const typed = $state({ ...untrack(() => initial(mode)) });

  const SUBMITS: Readonly<Record<WindowMode['kind'], () => string>> = {
    new: m.shortcuts_choose_address,
    add: m.shortcuts_add_button,
    edit: m.shortcuts_save
  };

  const editOf = ({ name, icon }: Typed): ShortcutEdit => {
    if (mode.kind === 'add') {
      return { kind: 'added', name, icon, place: mode.place };
    }
    return mode.kind === 'edit'
      ? { kind: 'changed', id: mode.shortcut.id, name, icon }
      : { kind: 'asked', waiting: { kind: 'new', name, icon } };
  };

  const submitted = (): void => onEdit(editOf(typed));
</script>

<form method="dialog" class="shortcut" onsubmit={submitted}>
  {#if mode.kind === 'add' && mode.place.address !== undefined && addressLine !== undefined}
    <p class="address"><PinIcon />{addressLine(mode.place.address)}</p>
  {/if}
  <label for="{uid}-name">{m.shortcuts_name()}</label>
  <input
    id="{uid}-name"
    type="text"
    class="sheet-input"
    autocomplete="off"
    maxlength={LONGEST_NAME}
    placeholder={m.shortcuts_name_example()}
    value={typed.name}
    oninput={(event): void => {
      typed.name = event.currentTarget.value;
    }}
  />
  <IconChoice
    legend={m.shortcuts_icon()}
    name="{uid}-icon"
    choices={iconChoices()}
    chosen={typed.icon}
    onChoose={(picked): void => {
      typed.icon = picked;
    }}
  >
    {#snippet icon(drawn)}
      <IconDrawing {drawn} />
    {/snippet}
  </IconChoice>
  {#if mode.kind === 'new'}
    <p class="next">{m.shortcuts_address_next()}</p>
  {/if}
  <button type="submit" class="sheet-submit" disabled={typed.name.trim() === ''}>{SUBMITS[mode.kind]()}</button>
</form>

<style>
  .shortcut {
    display: grid;
  }

  .address {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    padding: 0.6875rem 0.875rem;
    margin: 0;
    font-size: var(--font-size-body);
    background: var(--surface-sunken);
    border-radius: 0.75rem;
  }

  label {
    margin: 0.75rem 0 0.375rem;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
  }

  .shortcut :global(fieldset) {
    margin-block-start: 0.75rem;
  }

  .next {
    margin: 0.875rem 0 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .sheet-submit {
    min-block-size: 3.125rem;
    margin-block: 1rem 0;
    font-size: 1rem;
    font-weight: var(--font-weight-bold);
  }
</style>
