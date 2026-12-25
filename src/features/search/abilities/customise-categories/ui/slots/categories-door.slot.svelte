<script lang="ts">
  import '#libraries/design/tokens.css';
  import { type Observable, of } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly editor: string;
    readonly look: 'round' | 'line' | 'data';
    readonly open?: Observable<boolean>;
    readonly ready?: boolean;
  };

  const { editor, look, open = of(false), ready = true }: Props = $props();
</script>

{#if look === 'round'}
  <button
    type="button"
    class="round"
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
{:else}
  <button type="button" class={look} aria-haspopup="dialog" commandfor={editor} command="show-modal" disabled={!ready}>
    {m.customise_categories_open()}
  </button>
{/if}

<style>
  button {
    padding: 0;
    cursor: pointer;
    border: 0;
  }

  .round {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    color: var(--accent);
    pointer-events: auto;
    background: var(--surface);
    border-radius: 50%;
    box-shadow: var(--shadow-chip);
  }

  .round[aria-expanded="true"] {
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .line,
  .data {
    display: block;
    inline-size: 100%;
    min-block-size: 3rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    text-align: start;
    background: none;
  }

  .line {
    padding: 0 var(--space-4) 0 var(--control-size);
  }

  .line:focus-visible {
    outline-offset: -3px;
  }
</style>
