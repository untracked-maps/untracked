<script lang="ts">
  import type { Snippet } from 'svelte';
  import '#libraries/design/tokens.css';

  type Props = { readonly children: Snippet; readonly creditHeight: number };

  const { children, creditHeight }: Props = $props();

  const creditTold = (node: HTMLElement): void => node.style.setProperty('--credit-height', `${creditHeight}px`);
</script>

<div class="notice" {@attach creditTold}>
  {@render children()}
</div>

<style>
  .notice {
    --credit-height: 2.75rem;

    z-index: 4;
    justify-self: center;
    inline-size: min(26.25rem, 100%);
    margin-block-start: calc(var(--space-2) - var(--float-gap));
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

  @media (height < 27rem) {
    :global(:has([data-list-open])) div.notice {
      position: fixed;
      inset: auto auto max(var(--edge), env(safe-area-inset-bottom)) max(var(--edge), env(safe-area-inset-left));
      inline-size: min(26.25rem, 100% - 2 * var(--edge));
    }
  }

  :global(:has([data-guiding])) div.notice {
    --above-bar: max(var(--credit-height), 2.75rem);

    position: fixed;
    inset: auto max(var(--edge), env(safe-area-inset-right))
      calc(var(--lift) * 1px + max(var(--edge), env(safe-area-inset-bottom)) + var(--above-bar) + var(--space-2))
      max(var(--edge), env(safe-area-inset-left));
    inline-size: auto;
    max-inline-size: 26.25rem;
    margin-inline: auto;
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    :global(:has([data-guiding])) div.notice {
      inset-inline-start: calc(max(var(--edge), env(safe-area-inset-left)) + min(25rem, 58vw - 1rem) + var(--space-4));
      margin-inline: 0 auto;
    }
  }
</style>
