<script lang="ts">
  import { whenOnline } from '#libraries/network/when-online';

  type Props = {
    readonly icon: string;
    readonly colour: string;
  };

  const { icon, colour }: Props = $props();
</script>

{#await whenOnline(() => import('../components/list-dot.svelte')) then { default: ListDot }}
  <ListDot list={{ icon, colour }} />
{/await}
