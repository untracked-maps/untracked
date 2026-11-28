<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import OpeningStatus from './opening-status.slot.svelte';

  const props: ComponentProps<typeof OpeningStatus> = $props();
</script>

<dl>
  <OpeningStatus {...props} />
</dl>
