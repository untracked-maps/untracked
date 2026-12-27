<script lang="ts">
  import { whenOnline } from '#libraries/network/when-online';
  import type { RowKey } from '../../domain/categories';
  import { ORIGINAL_PICTOGRAMS } from './original-pictograms';
  import { pictogramPathIn } from './pictogram-path';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();

  const original = $derived(ORIGINAL_PICTOGRAMS[category]);
</script>

<svg class="pictogram" viewBox="0 -960 960 960" aria-hidden="true" focusable="false">
  {#if original === undefined}
    {#await whenOnline(() => import('./added-pictogram.svelte')) then { default: AddedPictogram }}
      <AddedPictogram {category} />
    {/await}
  {:else}
    <path d={pictogramPathIn(original)} />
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
