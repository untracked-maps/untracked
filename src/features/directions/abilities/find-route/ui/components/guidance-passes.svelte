<script lang="ts">
  import { m } from '#i18n/messages';

  type Props = {
    readonly current: number;
    readonly first: boolean;
    readonly last: boolean;
    readonly arrived: boolean;
    readonly onPass: (step: number) => void;
  };

  const { current, first, last, arrived, onPass }: Props = $props();
</script>

{#snippet pass(step: number, ended: boolean, label: string, path: string)}
  <button type="button" aria-disabled={ended} onclick={(): void => onPass(step)}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={path} /></svg>
    <span>{label}</span>
  </button>
{/snippet}

<div class="manual">
  <p>{m.guidance_manual()}</p>
  <div class="passes">
    {@render pass(current - 1, first, m.guidance_previous_step(), 'M15 5l-7 7 7 7')}
    {#if !arrived}
      {@render pass(current + 1, false, last ? m.guidance_confirm_arrival() : m.guidance_next_step(), 'M9 5l7 7-7 7')}
    {/if}
  </div>
</div>

<style>
  .manual {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3) var(--space-3);
    color: var(--text);
    background: var(--surface);
  }

  .manual p {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--text-muted);
    text-align: center;
  }

  .passes {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: var(--space-2);
  }

  .passes button {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    justify-content: center;
    min-block-size: 2.75rem;
    font: inherit;
    font-weight: 700;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-m);
  }

  .passes button[aria-disabled="true"] {
    color: var(--text-muted);
    cursor: default;
  }

  .passes button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .passes svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
