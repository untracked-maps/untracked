<script lang="ts">
  import { type Observable, of } from 'rxjs';
  import { whenOnline } from '#libraries/network/when-online';
  import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';

  type Props = {
    readonly look: 'button' | 'pill';
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace;
    readonly opens: string;
    readonly shortcuts?: Observable<(place: SavedPlace) => readonly string[]>;
  };

  const { look, lists, place, opens, shortcuts = of((): readonly string[] => []) }: Props = $props();
</script>

{#if look === 'button'}
  {#await whenOnline(() => import('../components/save-action.svelte')) then { default: SaveAction }}
    <SaveAction {lists} {place} {opens} {shortcuts} />
  {/await}
{:else}
  {#await whenOnline(() => import('../components/saved-pill.svelte')) then { default: SavedPill }}
    <SavedPill {lists} {place} {opens} {shortcuts} />
  {/await}
{/if}
