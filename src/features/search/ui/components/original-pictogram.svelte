<svelte:options namespace="svg" />

<script lang="ts">
  import type { RowKey } from '../../domain/categories';
  import { ORIGINAL_PICTOGRAMS } from './original-pictograms';
  import { pictogramPathIn } from './pictogram-path';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();
</script>

<path d={pictogramPathIn(ORIGINAL_PICTOGRAMS[category])} />
