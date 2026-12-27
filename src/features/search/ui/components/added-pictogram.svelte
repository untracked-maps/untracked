<svelte:options namespace="svg" />

<script lang="ts">
  import type { RowKey } from '../../domain/categories';
  import { ADDED_PICTOGRAMS } from './added-pictograms';
  import { pictogramPathIn } from './pictogram-path';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<path d={pictogramPathIn(ADDED_PICTOGRAMS[category])} />
