<script lang="ts">
  import type { Snippet } from 'svelte';
  import './tokens.css';

  type Props = {
    readonly children: Snippet;
  };

  const { children }: Props = $props();
</script>

<div>
  {@render children()}
</div>

<style>
  div {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: var(--reading-width);
    padding: var(--space-1) var(--space-2) var(--space-5);
    margin: 0 auto auto;
    font-size: 1rem;
    color: var(--text);
    pointer-events: auto;
  }

  div::before {
    position: fixed;
    inset: 0;
    z-index: -1;
    content: "";
    background: var(--surface);
  }
</style>
