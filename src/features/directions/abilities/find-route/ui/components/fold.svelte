<script lang="ts">
  import type { Snippet } from 'svelte';
  import '#libraries/design/tokens.css';

  type Props = { readonly label: string; readonly children: Snippet };

  const { label, children }: Props = $props();
</script>

<details>
  <summary>
    <span>{label}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 10 5 5 5-5" /></svg>
  </summary>
  {@render children()}
</details>

<style>
  summary {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    min-block-size: 2rem;
    font-size: var(--font-size-meta);
    font-weight: 600;
    color: var(--accent);
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  svg {
    flex: none;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  [open] svg {
    rotate: 180deg;
  }

  @media (prefers-reduced-motion: no-preference) {
    svg {
      transition: rotate 0.2s;
    }
  }
</style>
