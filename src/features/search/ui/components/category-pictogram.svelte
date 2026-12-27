<script lang="ts">
  import { whenOnline } from '#libraries/network/when-online';
  import { CHIPS, type RowKey } from '../../domain/categories';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<svg class="pictogram" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
  {#if CHIPS.includes(category)}
    {#await whenOnline(() => import('./original-pictogram.svelte')) then { default: OriginalPictogram }}
      <OriginalPictogram {category} />
    {/await}
  {:else}
    {#await whenOnline(() => import('./added-pictogram.svelte')) then { default: AddedPictogram }}
      <AddedPictogram {category} />
    {/await}
  {/if}
</svg>

<style>
  .pictogram {
    flex: none;
    inline-size: 0.875rem;
    block-size: 0.875rem;
    fill: currentcolor;
  }
</style>
