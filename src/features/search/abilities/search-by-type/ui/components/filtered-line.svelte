<script lang="ts">
  import type { Filters } from '../../domain/filtered-places';
  import type { WallClock } from '../../domain/moments';
  import { filteredLineOf } from './list-filters.presenter';

  type Props = {
    readonly filters: Filters;
    readonly clock: WallClock;
    readonly fallback: string;
  };

  const { filters, clock, fallback }: Props = $props();

  const line = $derived(filteredLineOf(filters, clock) ?? fallback);
</script>

{line}
