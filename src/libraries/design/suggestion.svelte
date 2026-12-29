<script lang="ts">
  import type { Snippet } from 'svelte';
  import './text-lines.css';
  import './tokens.css';

  type Props = {
    readonly icon: Snippet;
    readonly name: string;
    readonly details: string;
    readonly active?: boolean;
  };

  const { icon, name, details, active = false }: Props = $props();

  const classes = $derived(active ? 'suggestion active' : 'suggestion');
</script>

<span class={classes}>
  <span class="badge">{@render icon()}</span>
  <span class="text-lines">
    <span class="name">{name}</span>
    <span class="details">{details}</span>
  </span>
</span>

<style>
  .suggestion {
    display: grid;
    grid-template-columns: var(--control-size) minmax(0, 1fr);
    align-items: center;
    padding-block: 0.5625rem;
    padding-inline-end: var(--space-4);
    color: var(--text);
    text-align: start;
    cursor: pointer;
  }

  .suggestion.active {
    background: var(--surface-sunken);
  }

  @media (hover: hover) {
    .suggestion:hover {
      background: var(--surface-sunken);
    }
  }

  .text-lines > .name {
    font-size: var(--font-size-body);
    line-height: 1.25rem;
  }

  .text-lines > .details {
    font-size: 0.8125rem;
    line-height: 1.125rem;
  }

  .badge {
    display: grid;
    place-items: center;
    justify-self: center;
    inline-size: 2rem;
    block-size: 2rem;
    color: var(--text-muted);
    background: var(--surface-sunken);
    border-radius: 50%;
  }
</style>
