<script lang="ts">
  import type { Observable } from 'rxjs';
  import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';

  type Props = {
    readonly look: 'button' | 'pill';
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace;
    readonly opens: string;
  };

  const { look, lists, place, opens }: Props = $props();
</script>

{#if look === 'button'}
  {#await import('../components/save-action.svelte') then { default: SaveAction }}
    <SaveAction {lists} {place} {opens} />
  {/await}
{:else}
  {#await import('../components/saved-pill.svelte') then { default: SavedPill }}
    <SavedPill {lists} {place} {opens} />
  {/await}
{/if}
