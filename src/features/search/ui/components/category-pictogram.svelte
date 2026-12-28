<script lang="ts">
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import './category-colours.css';
  import { CHIPS, type RowKey } from '../../domain/categories';

  const loadOriginalPictogram = onceOnline(() => import('./original-pictogram.svelte'));

  const loadAddedPictogram = onceOnline(() => import('./added-pictogram.svelte'));

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<svg class="pictogram" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
  {#if CHIPS.includes(category)}
    <OnDemand load={loadOriginalPictogram} look="none">
      {#snippet children({ default: OriginalPictogram })}
        <OriginalPictogram {category} />
      {/snippet}
    </OnDemand>
  {:else}
    <OnDemand load={loadAddedPictogram} look="none">
      {#snippet children({ default: AddedPictogram })}
        <AddedPictogram {category} />
      {/snippet}
    </OnDemand>
  {/if}
</svg>

<style>
  .pictogram {
    flex: none;
    inline-size: 0.875rem;
    block-size: 0.875rem;
    overflow: visible;
    fill: var(--pictogram-colour);
    stroke: var(--pictogram-colour);
    stroke-linejoin: round;
  }
</style>
