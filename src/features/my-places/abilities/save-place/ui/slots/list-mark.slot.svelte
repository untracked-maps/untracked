<script lang="ts">
  type Props = {
    readonly icon: string;
    readonly colour: string;
  };

  const { icon, colour }: Props = $props();
</script>

{#await import('../components/list-dot.svelte') then { default: ListDot }}
  <ListDot list={{ icon, colour }} />
{/await}
