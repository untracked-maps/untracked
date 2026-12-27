<script lang="ts">
  import '#libraries/design/sheet-choice.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { noteIn } from '../../../../domain/notes';
  import { holds, listsHolding, type PlaceLists, type SavedPlace } from '../../../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { listName, placesCounted } from './list-names.presenter';
  import NewListForm from './new-list-form.svelte';
  import NoteForm from './note-form.svelte';

  type Props = {
    readonly lists: PlaceLists;
    readonly place: SavedPlace;
    readonly dialog: string;
    readonly onEdit: (edit: ListEdit) => void;
  };

  const { lists, place, dialog, onEdit }: Props = $props();

  const uid = $props.id();

  const made = (name: string): undefined => {
    onEdit({ kind: 'made', name, place });
  };
</script>

<section aria-labelledby="{uid}-lists">
  <h3 class="sheet-choices-title" id="{uid}-lists">{m.save_place_in_a_list()}</h3>
  <p class="sheet-choices-help">{m.save_place_in_a_list_help()}</p>
  <ul>
    {#each lists as list (list.id)}
      <li>
        <button
          type="button"
          class="sheet-choice"
          aria-pressed={holds(place)(list)}
          commandfor={dialog}
          command="close"
          onclick={(): void => onEdit({ kind: 'touched', list: list.id, place })}
        >
          <ListDot {list} />
          <span class="name">{listName(list)}</span>
          <span class="count">{placesCounted(list)}</span>
          <svg class="sheet-choice-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </button>
      </li>
    {/each}
  </ul>
  <NewListForm onMake={made} closesDialog />
</section>
{#if listsHolding(lists, place).length > 0}
  <NoteForm note={noteIn(lists, place)} onNote={(note): void => onEdit({ kind: 'noted', place, note })} />
{/if}

<style>
  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li :global(.dot) {
    inline-size: 2rem;
    block-size: 2rem;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .count {
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }
</style>
