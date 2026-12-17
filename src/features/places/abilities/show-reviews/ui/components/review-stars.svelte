<script lang="ts">
  import '#libraries/design/tokens.css';
  import { filledStars } from './reviews.presenter';

  type Props = {
    readonly rating: number;
    readonly label?: string;
    readonly large?: boolean;
  };

  const { rating, label, large = false }: Props = $props();
</script>

{#snippet drawn()}
  {#each filledStars(rating) as filled, index (index)}
    <svg class={{ filled }} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />
    </svg>
  {/each}
{/snippet}

{#if label === undefined}
  <span class={['stars', large && 'large']} aria-hidden="true">{@render drawn()}</span>
{:else}
  <span class={['stars', large && 'large']} role="img" aria-label={label}>{@render drawn()}</span>
{/if}

<style>
  .stars {
    display: inline-flex;
    gap: 0.0625rem;
    vertical-align: middle;
  }

  svg {
    inline-size: 0.875rem;
    block-size: 0.875rem;
    fill: none;
    stroke: light-dark(rgb(178 106 0), rgb(240 176 72));
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  .large svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
  }

  .filled {
    fill: light-dark(rgb(227 155 23), rgb(240 176 72));
  }
</style>
