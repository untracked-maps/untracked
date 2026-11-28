<script lang="ts">
  import DialogButton from './dialog-button.svelte';
</script>

<DialogButton label="About this map" title="Untracked Maps" closeLabel="Close">
  {#snippet icon()}
    <svg aria-hidden="true"></svg>
  {/snippet}
  <p>Sources</p>
</DialogButton>
