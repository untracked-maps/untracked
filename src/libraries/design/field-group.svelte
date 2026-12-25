<script lang="ts">
  import type { Snippet } from 'svelte';
  import './tokens.css';

  type Props = {
    readonly legend: string;
    readonly layout?: 'row' | 'bare';
    readonly children: Snippet;
  };

  const { legend, layout, children }: Props = $props();
</script>

<fieldset class={layout}>
  <legend><span>{legend}</span></legend>
  {@render children()}
</fieldset>

<style>
  fieldset {
    display: grid;
    gap: var(--space-2);
    min-inline-size: 0;
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    display: contents;
  }

  span {
    font-size: 0.8125rem;
    font-weight: var(--font-weight-strong);
  }

  .bare span {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    align-items: center;
    justify-content: space-between;
  }
</style>
