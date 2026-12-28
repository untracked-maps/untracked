<script lang="ts">
  import type { Snippet } from 'svelte';
  import './tokens.css';

  type Props = {
    readonly children: Snippet;
  };

  const { children }: Props = $props();
</script>

<div class="results">
  <div class="rows">
    {@render children()}
  </div>
</div>

<style>
  .results {
    position: relative;
    box-sizing: border-box;
    max-block-size: calc(60dvh + 0.375rem + var(--space-2) + 1px);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-block-start: 1px solid var(--line);
  }

  .rows {
    padding-block: 0.375rem var(--space-2);
  }

  .rows:not(:has(:global(.panel > *), > :global([role="listbox"]:not([hidden])), > :global(p:not(.announced):not(:empty)))) {
    padding: 0;
  }

  .results:not(:has(:global(.panel > *), :global([role="listbox"]:not([hidden])), :global(p:not(.announced):not(:empty)))) {
    border: 0;
  }
</style>
