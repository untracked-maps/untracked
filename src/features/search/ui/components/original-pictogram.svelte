<svelte:options namespace="svg" />

<script lang="ts">
  import type { RowKey } from '../../domain/categories';
  import DrawnPictogram from './drawn-pictogram.svelte';
  import { ORIGINAL_PICTOGRAMS } from './original-pictograms';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<DrawnPictogram pictogram={ORIGINAL_PICTOGRAMS[category]} />
