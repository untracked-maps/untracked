<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly label: string;
    readonly value: string | undefined;
    readonly before?: string | undefined;
    readonly editing: boolean;
    readonly onEdit: () => void;
    readonly editor: Snippet;
    readonly aside: Snippet;
  };

  const { label, value, before, editing, onEdit, editor, aside }: Props = $props();
</script>

<li class={['line', editing && 'editing']}>
  <div class="text">
    <span class="label">
      {label}
      {#if before !== undefined}
        <span class="corrected">{m.correct_corrected()}</span>
      {/if}
    </span>
    {#if editing}
      {@render editor()}
    {:else}
      {#if before !== undefined}
        <del>{before}</del>
      {/if}
      <span class={['value', value === undefined && 'unknown']}>{value ?? m.correct_unknown()}</span>
      {@render aside()}
    {/if}
  </div>
  {#if !editing}
    <button type="button" class="pencil" aria-label={m.correct_edit({ line: label })} onclick={onEdit}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
      </svg>
    </button>
  {/if}
</li>

<style>
  .line {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding-block: var(--space-2);
    border-block-end: 1px solid var(--line);
  }

  .editing {
    padding: var(--space-3);
    border: 2px solid var(--accent);
    border-radius: var(--radius-m);
  }

  .text {
    display: grid;
    flex: 1;
    gap: 0.125rem;
    min-inline-size: 0;
  }

  .label {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .corrected {
    margin-inline-start: var(--space-1);
    font-weight: var(--font-weight-strong);
    color: var(--open);
  }

  del {
    color: var(--text-muted);
  }

  .value {
    overflow-wrap: anywhere;
  }

  .unknown {
    color: var(--text-muted);
  }

  .pencil {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.375rem;
    block-size: 2.375rem;
    padding: 0;
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 50%;
  }

  .pencil svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
