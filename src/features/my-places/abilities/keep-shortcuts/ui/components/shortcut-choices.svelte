<script lang="ts">
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import { FIXED_SHORTCUTS, isFull, shortcutsHolding } from '../../domain/shortcuts';
  import ShortcutIcon from './shortcut-icon.svelte';
  import { shortcutName } from './shortcuts.presenter';

  type Props = {
    readonly place: SavedPlace;
    readonly shortcuts: Shortcuts;
    readonly dialog: string;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly onOther: (place: SavedPlace) => void;
  };

  const { place, shortcuts, dialog, onEdit, onOther }: Props = $props();

  const uid = $props.id();

  const holding = $derived(shortcutsHolding(shortcuts, place));
</script>

<section class="as-shortcut" aria-labelledby="{uid}-title">
  <h3 id="{uid}-title">{m.shortcuts_as_shortcut()}</h3>
  <p class="help">{m.shortcuts_as_shortcut_help()}</p>
  {#each FIXED_SHORTCUTS as fixed (fixed)}
    <button
      type="button"
      aria-pressed={holding.includes(fixed)}
      commandfor={dialog}
      command="close"
      onclick={(): void => onEdit({ kind: 'touched', shortcut: fixed, place })}
    >
      <span class="round"><ShortcutIcon drawn={fixed} /></span>
      <span class="label">{shortcutName(fixed)}</span>
      <svg class="pressed-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </button>
  {/each}
  {#if !isFull(shortcuts)}
    <button type="button" commandfor={dialog} command="close" onclick={(): void => onOther(place)}>
      <span class="round"><ShortcutIcon drawn="new" /></span>
      <span class="label">
        {m.shortcuts_other()}
        <span class="detail">{m.shortcuts_other_help()}</span>
      </span>
    </button>
  {/if}
</section>

<style>
  .as-shortcut {
    display: grid;
    padding-block-start: var(--space-3);
    margin-block-start: var(--space-3);
    border-block-start: 1px solid var(--line);
  }

  h3,
  .help {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  h3 {
    font-weight: var(--font-weight-strong);
  }

  .help {
    margin-block-end: var(--space-2);
  }

  button {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    min-block-size: 3.25rem;
    padding: 0;
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .round {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.125rem;
    block-size: 2.125rem;
    color: var(--accent);
    background: var(--accent-soft);
    border-radius: 50%;
  }

  .label {
    display: grid;
    flex: 1;
  }

  .detail {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
