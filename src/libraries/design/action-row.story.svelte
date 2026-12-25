<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import ActionRow from './action-row.svelte';

  const row: ComponentProps<typeof ActionRow> = $props();
</script>

<ul style:padding="0">
  <ActionRow {...row} />
</ul>
