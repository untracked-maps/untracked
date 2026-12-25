<script lang="ts">
  import '#libraries/design/sheet-choice.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { SavedPlace } from '../../../../domain/place-lists';
  import type { Shortcuts } from '../../../../domain/shortcuts';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import { FIXED_SHORTCUTS, isFull, shortcutsHolding } from '../../domain/shortcuts';
  import ShortcutIcon from './shortcut-icon.svelte';
  import { heldBy, shortcutName } from './shortcuts.presenter';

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

<section class="sheet-choices" aria-labelledby="{uid}-title">
  <h3 class="sheet-choices-title" id="{uid}-title">{m.shortcuts_as_shortcut()}</h3>
  <p class="sheet-choices-help">{m.shortcuts_as_shortcut_help()}</p>
  {#each FIXED_SHORTCUTS as fixed (fixed)}
    <button
      type="button"
      class="sheet-choice"
      aria-pressed={holding.includes(fixed)}
      commandfor={dialog}
      command="close"
      onclick={(): void => onEdit({ kind: 'touched', shortcut: fixed, place })}
    >
      <span class="round"><ShortcutIcon drawn={fixed} /></span>
      <span class="label">
        {shortcutName(fixed)}
        <span class="detail">{heldBy(shortcuts, fixed)}</span>
      </span>
      <svg class="sheet-choice-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </button>
  {/each}
  {#if !isFull(shortcuts)}
    <button type="button" class="sheet-choice" commandfor={dialog} command="close" onclick={(): void => onOther(place)}>
      <span class="round"><ShortcutIcon drawn="new" /></span>
      <span class="label">
        {m.shortcuts_other()}
        <span class="detail">{m.shortcuts_other_help()}</span>
      </span>
    </button>
  {/if}
</section>

<style>
  .round {
    display: grid;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    background: var(--surface-sunken);
    border-radius: 50%;
  }

  .round :global(svg) {
    inline-size: 1.125rem;
    block-size: 1.125rem;
  }

  .label {
    display: grid;
    gap: 1px;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .detail {
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
