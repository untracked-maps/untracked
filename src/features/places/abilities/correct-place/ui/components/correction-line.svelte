<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly label: string;
    readonly value: string | undefined;
    readonly before?: string | undefined;
    readonly editing: boolean;
    readonly locked: boolean;
    readonly onEdit: () => void;
    readonly editor: Snippet;
  };

  const { label, value, before, editing, locked, onEdit, editor }: Props = $props();
</script>

<li>
  {#if editing}
    <span class="label">{label}</span>
    {@render editor()}
  {:else}
    <div class="text">
      <span class="label">
        {label}
        {#if before !== undefined}
          <span class="corrected">{m.correct_corrected()}</span>
        {/if}
      </span>
      <span class="value">{value ?? m.correct_unknown()}</span>
      {#if before !== undefined}
        <del>{before}</del>
      {/if}
    </div>
    <button type="button" aria-label={m.correct_edit({ line: label })} disabled={locked} onclick={onEdit}>
      <LineIcon drawing="edit" />
    </button>
  {/if}
</li>

<style>
  li {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    padding-block: 0.625rem;
    border-block-end: 1px solid var(--line);
  }

  .text {
    display: grid;
    flex: 1;
    min-inline-size: 0;
  }

  .label {
    margin-block-end: 0.125rem;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  li > .label {
    inline-size: 100%;
  }

  .corrected {
    margin-inline-start: 0.375rem;
    font-size: 0.75rem;
    font-weight: var(--font-weight-strong);
    color: var(--open);
  }

  .corrected::before {
    content: "● " / "";
  }

  .value {
    font-size: 0.96875rem;
    overflow-wrap: anywhere;
  }

  del {
    font-size: 0.8125rem;
    color: var(--text-muted);
    overflow-wrap: anywhere;
  }

  button {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.375rem;
    block-size: 2.375rem;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 50%;
  }

  button::after {
    position: absolute;
    inset: -3px;
    content: "";
  }

  button:disabled {
    cursor: default;
    opacity: 0.4;
  }

  button :global(svg) {
    inline-size: 1.0625rem;
    block-size: 1.0625rem;
    stroke-width: 2;
  }
</style>
