<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { listsHolding, type PlaceLists, type SavedPlace } from '../../../../domain/place-lists';

  type Props = {
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace;
    readonly opens: string;
  };

  const { lists, place, opens }: Props = $props();

  const saved = $derived(listsHolding($lists ?? [], place).length > 0);
</script>

<button
  type="button"
  aria-label={saved ? m.save_place_saved_label() : m.save_place_button_label()}
  aria-haspopup="dialog"
  commandfor={opens}
  command="show-modal"
  class={[saved && 'saved']}
>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7 3.5h10a1 1 0 0 1 1 1v15.5l-6-4-6 4V4.5a1 1 0 0 1 1-1z" />
  </svg>
  {saved ? m.save_place_saved() : m.save_place_button()}
</button>

<style>
  button {
    display: grid;
    gap: var(--space-1);
    place-content: center;
    place-items: center;
    inline-size: 100%;
    min-block-size: 3.125rem;
    padding: 0.3125rem 0.125rem;
    font: inherit;
    font-size: clamp(0.65625rem, 3vw, 0.71875rem);
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    white-space: nowrap;
    cursor: pointer;
    background: light-dark(rgb(232 238 252), rgb(34 48 74));
    border: 0;
    border-radius: 0.875rem;
  }

  svg {
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .saved svg {
    fill: currentcolor;
  }
</style>
