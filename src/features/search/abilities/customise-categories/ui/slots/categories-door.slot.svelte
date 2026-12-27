<script lang="ts">
  import '#libraries/design/tokens.css';
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly editor: string;
    readonly open?: Observable<boolean>;
    readonly ready?: boolean;
  };

  const { editor, open = of(false), ready = true }: Props = $props();
</script>

<button
  type="button"
  aria-label={m.customise_categories_open()}
  aria-haspopup="dialog"
  aria-expanded={$open}
  commandfor={editor}
  command="show-modal"
  disabled={!ready}
>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 5v14M5 12h14" />
  </svg>
</button>

<style>
  button {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 1.625rem;
    block-size: 1.625rem;
    padding: 0;
    color: var(--accent);
    pointer-events: auto;
    cursor: pointer;
    background: var(--surface);
    border: 0;
    border-radius: 50%;
    box-shadow: var(--shadow-chip);
  }

  button[aria-expanded="true"] {
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  svg {
    inline-size: 0.9375rem;
    block-size: 0.9375rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
</style>
