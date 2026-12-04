<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { Observable } from 'rxjs';
  import { listsHolding, type PlaceLists, type SavedPlace } from '../../../../domain/place-lists';
  import ListDot from './list-dot.svelte';
  import { listsNamed } from './list-names.presenter';

  type Props = {
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace;
    readonly opens: string;
  };

  const { lists, place, opens }: Props = $props();

  const holding = $derived(listsHolding($lists ?? [], place));
</script>

{#if holding.length > 0}
  <button type="button" aria-haspopup="dialog" commandfor={opens} command="show-modal">
    {#each holding as list (list.id)}
      <ListDot {list} small />
    {/each}
    <span class="names">{listsNamed(holding)}</span>
  </button>
{/if}

<style>
  button {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    justify-self: center;
    max-inline-size: 100%;
    min-block-size: 2rem;
    padding: 0 var(--space-3);
    margin-block-start: var(--space-2);
    font: inherit;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-full);
  }

  .names {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
