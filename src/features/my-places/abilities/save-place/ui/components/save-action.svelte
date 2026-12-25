<script lang="ts">
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { listsHolding } from '../../../../domain/place-lists';
  import type { SavedProps } from './list-names.presenter';

  const { lists, place, opens, shortcuts }: SavedProps = $props();

  const saved = $derived(listsHolding($lists ?? [], place).length > 0 || ($shortcuts?.(place) ?? []).length > 0);
</script>

<button
  type="button"
  aria-label={saved ? m.save_place_saved_label() : m.save_place_button_label()}
  aria-haspopup="dialog"
  commandfor={opens}
  command="show-modal"
  class={['sheet-action', saved && 'saved']}
>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7.5 4h9a1 1 0 0 1 1 1v15l-5.5-3.8L6.5 20V5a1 1 0 0 1 1-1z" />
  </svg>
  {saved ? m.save_place_saved() : m.save_place_button()}
</button>

<style>
  button {
    inline-size: 100%;
    color: var(--accent);
    background: var(--surface-action);
  }

  .saved svg {
    fill: currentcolor;
  }
</style>
