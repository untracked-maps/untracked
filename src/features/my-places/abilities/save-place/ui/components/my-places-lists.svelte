<script lang="ts">
  import ActionRow from '#libraries/design/action-row.svelte';
  import ActionRows from '#libraries/design/action-rows.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/sheet-section.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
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
    readonly transfer?: string | undefined;
    readonly backup?: { readonly id: string; readonly last: string | undefined } | undefined;
    readonly restore?: string | undefined;
    readonly importing?: string | undefined;
  };

  const { lists, onEdit, onOpen, customise, contributions, transfer, backup, restore, importing }: Props = $props();

  const uid = $props.id();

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
        <button type="button" class="row" onclick={(): void => onOpen(inUse.list.id)}>
          <ListDot list={inUse.list} />
          <span class="name">{listName(inUse.list)}</span>
          <span class="count">{placesCounted(inUse.list)}</span>
          {#if lastDoneText(inUse) !== undefined}
            <span class="added">{lastDoneText(inUse)}</span>
          {/if}
        </button>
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
    {#if importing !== undefined}
      <ActionRow label={m.my_places_import()} opens={importing}>
        {#snippet icon()}
          <LineIcon drawing="import" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if transfer !== undefined}
      <ActionRow label={m.my_places_transfer()} opens={transfer}>
        {#snippet icon()}
          <LineIcon drawing="transfer" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if backup !== undefined}
      <ActionRow label={m.my_places_backup()} detail={backup.last} opens={backup.id}>
        {#snippet icon()}
          <LineIcon drawing="backup" />
        {/snippet}
      </ActionRow>
    {/if}
    {#if restore !== undefined}
      <ActionRow label={m.my_places_restore()} opens={restore}>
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
    padding: 0 var(--sheet-gutter) var(--space-3);
  }

  ul {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    column-gap: var(--space-3);
    align-content: center;
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .row:has(.added) :global(.dot) {
    grid-row: span 2;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .count,
  .added {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .added {
    grid-column: 2 / -1;
  }

  .more {
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    font-weight: 500;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  p {
    margin: var(--space-3) 0 0;
    font-size: var(--font-size-small);
    line-height: 1.25;
    color: var(--text-muted);
  }
</style>
