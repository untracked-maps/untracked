<script lang="ts">
  import { type Observable, of } from 'rxjs';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';

  const loadSaveAction = onceOnline(() => import('../components/save-action.svelte'));

  const loadSavedPill = onceOnline(() => import('../components/saved-pill.svelte'));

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
  <OnDemand load={loadSaveAction} look="tile">
    {#snippet children({ default: SaveAction })}
      <SaveAction {lists} {place} {opens} {shortcuts} />
    {/snippet}
  </OnDemand>
{:else}
  <OnDemand load={loadSavedPill} look="none">
    {#snippet children({ default: SavedPill })}
      <SavedPill {lists} {place} {opens} {shortcuts} />
    {/snippet}
  </OnDemand>
{/if}
