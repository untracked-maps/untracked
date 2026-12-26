<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    readonly children: Snippet;
  };

  const { children }: Props = $props();
</script>

<div class="controls" data-sheet-stack>
  {@render children()}
</div>

<style>
  .controls {
    display: grid;
    grid-area: controls;
    gap: var(--float-gap);
    justify-items: end;
  }

  @media (height < 31rem) {
    .controls > :global(button:first-child) {
      grid-area: 1 / 1;
    }

    .controls > :global(button:first-child ~ *) {
      grid-column: 2;
    }
  }

  @media (hover: hover) and (pointer: fine) and ((height < 24.25rem) or ((height < 30.5rem) and (width < 560px))) {
    .controls {
      grid-auto-flow: column;
    }

    .controls > :global(button:first-child ~ *) {
      grid-column: auto;
    }

    :global(main:has(+ footer > *)) .controls {
      margin-block-end: calc(-1 * (var(--control-size) + var(--float-gap)));
      margin-inline-end: calc(var(--control-size) + var(--space-3));
    }
  }

  @media (hover: hover) and (pointer: fine) and (height < 30.5rem) and (width < 425px) {
    :global(main:has(+ footer > *)) .controls {
      justify-self: end;
      margin: 0 0 var(--space-3);
    }
  }
</style>
