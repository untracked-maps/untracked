<script lang="ts">
  import type { Snippet } from 'svelte';
  import './tokens.css';

  type Props = {
    readonly look?: 'lines' | 'card';
    readonly children: Snippet;
  };

  const { look = 'lines', children }: Props = $props();
</script>

<ul class={look}>
  {@render children()}
</ul>

<style>
  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .lines {
    margin-block-start: var(--space-3);
    border-block-start: 1px solid var(--line);
  }

  .card {
    overflow: hidden;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }
</style>
