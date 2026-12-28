<script lang="ts">
  import ActionRow from '#libraries/design/action-row.svelte';
  import ActionRows from '#libraries/design/action-rows.svelte';
  import ChevronIcon from '#libraries/design/chevron-icon.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import SwipeRow from '#libraries/design/swipe-row.svelte';
  import '#libraries/design/sheet-section.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { FAVOURITES } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
  import type { DataShown } from './data-screen.presenter';
  import ListDeletion from './list-deletion.svelte';
  import ListDot from './list-dot.svelte';
  import { favouritesName, listName, placesCounted } from './list-names.presenter';
  import { foldedOf, isFoldable, lastDoneText, refusalOf } from './my-places.presenter';
  import NewListForm from './new-list-form.svelte';

  type Props = {
    readonly lists: readonly ListInUse[];
    readonly onEdit: (edit: ListEdit) => void;
    readonly onOpen: (id: string) => void;
    readonly customise?: string | undefined;
    readonly contributions?: Snippet | undefined;
    readonly transfers: boolean;
    readonly backup: { readonly last: string | undefined } | undefined;
    readonly onScreen: (shown: DataShown) => void;
  };

  const { lists, onEdit, onOpen, customise, contributions, transfers, backup, onScreen }: Props = $props();

  const uid = $props.id();

  const deletionOf = (list: string): string => `${uid}-${list}`;

  const unfolded = new BehaviorSubject(false);

  const folded = $derived(foldedOf(lists, $unfolded));

  const made = (name: string): string | undefined => {
    const refusal = refusalOf(lists, name, favouritesName());
    if (refusal === undefined) {
      onEdit({ kind: 'made', name });
    }
    return refusal;
  };

  const toggle = (): void => unfolded.next(!unfolded.getValue());
</script>

<section aria-labelledby="{uid}-lists">
  <h3 class="sheet-list-title" id="{uid}-lists">{m.my_places_lists()}</h3>
  <ul id="{uid}-rows">
    {#each folded.shown as inUse (inUse.list.id)}
      <li>
        {#snippet row()}
          <button type="button" class="row" onclick={(): void => onOpen(inUse.list.id)}>
            <ListDot list={inUse.list} />
            <span class="name">{listName(inUse.list)}</span>
            <span class="count">{placesCounted(inUse.list)}</span>
            {#if lastDoneText(inUse) !== undefined}
              <span class="added">{lastDoneText(inUse)}</span>
            {/if}
            <span class="chevron"><ChevronIcon /></span>
          </button>
        {/snippet}
        {#if inUse.list.id === FAVOURITES}
          {@render row()}
        {:else}
          <SwipeRow label={m.my_places_delete_list({ list: listName(inUse.list) })} opens={deletionOf(inUse.list.id)}>
            {@render row()}
          </SwipeRow>
          <ListDeletion id={deletionOf(inUse.list.id)} list={inUse.list} {onEdit} />
        {/if}
      </li>
    {/each}
  </ul>
  {#if isFoldable(lists)}
    <button type="button" class="more" aria-expanded={$unfolded} aria-controls="{uid}-rows" onclick={toggle}>
      {$unfolded ? m.my_places_less() : m.my_places_more({ count: folded.hidden })}
    </button>
  {/if}
  <NewListForm onMake={made} />
</section>
{@render contributions?.()}
<section aria-labelledby="{uid}-data">
  <h3 class="sheet-list-title" id="{uid}-data">{m.my_places_your_data()}</h3>
  <ActionRows>
    {#if backup !== undefined}
      <ActionRow label={m.my_places_import()} onclick={(): void => onScreen('import')}>
        {#snippet icon()}
          <LineIcon drawing="import" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if transfers}
      <ActionRow label={m.my_places_transfer()} onclick={(): void => onScreen('transfer')}>
        {#snippet icon()}
          <LineIcon drawing="transfer" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if backup !== undefined}
      <ActionRow label={m.my_places_backup()} detail={backup.last} onclick={(): void => onScreen('backup')}>
        {#snippet icon()}
          <LineIcon drawing="backup" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if backup !== undefined}
      <ActionRow label={m.my_places_restore()} onclick={(): void => onScreen('restore')}>
        {#snippet icon()}
          <LineIcon drawing="restore" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if customise !== undefined}
      <ActionRow label={m.customise_categories_open()} opens={customise}>
        {#snippet icon()}
          <LineIcon drawing="edit" />
        {/snippet}
      </ActionRow>
    {/if}
  </ActionRows>
  <p>{m.my_places_on_device()}</p>
</section>

<style>
  section {
    display: grid;
    padding: 0 var(--sheet-gutter);
  }

  ul {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: 2.125rem minmax(0, 1fr) auto auto;
    gap: 1px 0.75rem;
    align-content: center;
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0.375rem 0;
    font: inherit;
    font-size: 1rem;
    line-height: 1.25;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  .row:focus-visible {
    outline-offset: -3px;
  }

  .row:has(.added) :is(:global(.dot), .count, .chevron) {
    grid-row: 1 / span 2;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .count {
    grid-column: 3;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .added {
    grid-column: 2;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .chevron {
    display: grid;
    grid-column: 4;
    color: var(--faint);
  }

  .more {
    min-block-size: 3rem;
    padding: 0 0 0 2.875rem;
    font: inherit;
    font-size: 0.96875rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  p {
    margin: var(--space-3) 0;
    font-size: var(--font-size-small);
    line-height: 1.25;
    color: var(--text-muted);
  }
</style>
