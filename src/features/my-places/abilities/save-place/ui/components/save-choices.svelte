<script lang="ts">
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { holds, type PlaceLists, type SavedPlace } from '../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { listName, placesCounted } from './list-names.presenter';

  type Props = {
    readonly lists: PlaceLists;
    readonly place: SavedPlace;
    readonly dialog: string;
    readonly onEdit: (edit: ListEdit) => void;
  };

  const { lists, place, dialog, onEdit }: Props = $props();

  const uid = $props.id();

  const LONGEST_NAME = 40;

  type Submitting = SubmitEvent & { readonly currentTarget: HTMLFormElement };

  const made = (event: Submitting): void => {
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    if (name === '') {
      event.preventDefault();
      return;
    }
    onEdit({ kind: 'made', name, place });
    event.currentTarget.reset();
  };
</script>

<section aria-labelledby="{uid}-lists">
  <h3 id="{uid}-lists">{m.save_place_in_a_list()}</h3>
  <ul>
    {#each lists as list (list.id)}
      <li>
        <button
          type="button"
          aria-pressed={holds(place)(list)}
          commandfor={dialog}
          command="close"
          onclick={(): void => onEdit({ kind: 'touched', list: list.id, place })}
        >
          <ListDot {list} />
          <span class="name">{listName(list)}</span>
          <span class="count">{placesCounted(list)}</span>
          <svg class="check" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </button>
      </li>
    {/each}
  </ul>
  <form method="dialog" onsubmit={made}>
    <label for="{uid}-name" class="label">{m.save_place_new_list_name()}</label>
    <input
      id="{uid}-name"
      name="name"
      type="text"
      maxlength={LONGEST_NAME}
      placeholder={m.save_place_new_list()}
      autocomplete="off"
    />
    <button type="submit" class="create">{m.save_place_create()}</button>
  </form>
</section>

<style>
  h3 {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
  }

  ul {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li button {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: var(--space-3);
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0;
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .count {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .check {
    visibility: hidden;
    inline-size: 1.375rem;
    block-size: 1.375rem;
    fill: none;
    stroke: var(--accent);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  [aria-pressed="true"] .check {
    visibility: visible;
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-2);
    align-items: center;
    margin-block-start: var(--space-3);
  }

  .label {
    grid-column: 1 / -1;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  input {
    min-block-size: 2.75rem;
    padding: 0 var(--space-3);
    font: inherit;
    color: var(--text);
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-m);
  }

  .create {
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    cursor: pointer;
    background: var(--accent-strong);
    border: 0;
    border-radius: var(--radius-full);
  }
</style>
