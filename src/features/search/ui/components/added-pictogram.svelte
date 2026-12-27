<svelte:options namespace="svg" />

<script lang="ts">
  import type { RowKey } from '../../domain/categories';
  import { ADDED_PICTOGRAMS } from './added-pictograms';
  import DrawnPictogram from './drawn-pictogram.svelte';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<DrawnPictogram pictogram={ADDED_PICTOGRAMS[category]} />
