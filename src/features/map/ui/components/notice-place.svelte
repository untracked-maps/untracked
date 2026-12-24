<script lang="ts">
  import type { Snippet } from 'svelte';
  import '#libraries/design/tokens.css';

  type Props = { readonly children: Snippet };

  const { children }: Props = $props();
</script>

<div class="notice">
  {@render children()}
</div>

<style>
  .notice {
    z-index: 4;
    justify-self: center;
    inline-size: min(26.25rem, 100%);
    margin-block-start: calc(var(--space-2) - var(--space-3));
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    div.notice {
      grid-area: 2 / 1 / auto / -1;
      justify-self: start;
      inline-size: min(26.25rem, 100% - 3.75rem);
    }

    :global(main:has([data-sheet-open])) .notice {
      grid-column: 2;
      margin-inline-start: var(--space-1);
    }
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    :global(main:has([data-sheet-at-top])) .notice {
      position: fixed;
      inset: max(var(--edge), env(safe-area-inset-top)) max(var(--edge), env(safe-area-inset-right)) auto
        max(var(--edge), env(safe-area-inset-left));
      inline-size: auto;
      max-inline-size: 26.25rem;
      margin-inline: auto;
    }
  }

  :global(main:has([data-guiding])) .notice {
    position: fixed;
    inset: auto max(var(--edge), env(safe-area-inset-right)) calc(var(--lift) * 1px + var(--space-3))
      max(var(--edge), env(safe-area-inset-left));
    inline-size: auto;
    max-inline-size: 26.25rem;
    margin-inline: auto;
  }
</style>
