<script lang="ts">
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { FAVOURITES, type PlaceList } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { colourChoices, deletionText, iconChoices, renameRefusal } from './list-editor.presenter';
  import { favouritesName, listName } from './list-names.presenter';
  import NewListForm from './new-list-form.svelte';

  type Props = {
    readonly list: PlaceList;
    readonly lists: readonly ListInUse[];
    readonly onEdit: (edit: ListEdit) => void;
    readonly onDone: () => void;
  };

  const { list, lists, onEdit, onDone }: Props = $props();

  const uid = $props.id();

  const renamed = (name: string): string | undefined => {
    const refusal = renameRefusal(lists, list, name, favouritesName());
    if (refusal === undefined) {
      onEdit({ kind: 'renamed', list: list.id, name });
      onDone();
    }
    return refusal;
  };

  const restyled = (look: Pick<PlaceList, 'icon' | 'colour'>): void =>
    onEdit({ kind: 'restyled', list: list.id, icon: look.icon, colour: look.colour });

  const deleted = (): void => onEdit({ kind: 'deleted', list: list.id });
</script>

<div class="editor">
  {#if list.id === FAVOURITES}
    <button type="button" class="done" onclick={onDone}>{m.my_places_done()}</button>
  {:else}
    <NewListForm
      onMake={renamed}
      renaming={{ name: listName(list), label: m.my_places_list_name(), submit: m.my_places_done() }}
    />
  {/if}
  <fieldset>
    <legend>{m.my_places_pictogram()}</legend>
    {#each iconChoices() as choice (choice.value)}
      <label class="choice">
        <input
          type="radio"
          name="{uid}-icon"
          value={choice.value}
          checked={choice.value === list.icon}
          onchange={(): void => restyled({ icon: choice.value, colour: list.colour })}
        />
        <ListDot list={{ ...list, icon: choice.value }} />
        <span class="hidden">{choice.label}</span>
      </label>
    {/each}
  </fieldset>
  <fieldset>
    <legend>{m.my_places_colour()}</legend>
    {#each colourChoices() as choice (choice.value)}
      <label class="choice">
        <input
          type="radio"
          name="{uid}-colour"
          value={choice.value}
          checked={choice.value === list.colour}
          onchange={(): void => restyled({ icon: list.icon, colour: choice.value })}
        />
        <ListDot list={{ ...list, colour: choice.value }} />
        <span class="hidden">{choice.label}</span>
      </label>
    {/each}
  </fieldset>
  <ul>
    {#each list.places as place (place.id)}
      <li>
        <span class="name">{place.name}</span>
        <button
          type="button"
          class="take-out"
          aria-label={m.my_places_take_out({ place: place.name })}
          onclick={(): void => onEdit({ kind: 'takenOut', list: list.id, place })}
        ></button>
      </li>
    {/each}
  </ul>
  {#if list.id !== FAVOURITES}
    <button type="button" class="delete" commandfor="{uid}-deletion" command="show-modal">
      {m.my_places_delete_list({ list: listName(list) })}
    </button>
    <dialog id="{uid}-deletion" aria-labelledby="{uid}-question" aria-describedby="{uid}-detail">
      <form method="dialog">
        <h4 id="{uid}-question">{m.my_places_delete_question({ list: listName(list) })}</h4>
        <p id="{uid}-detail">{deletionText(list)}</p>
        <button type="submit" class="delete" onclick={deleted}>{m.my_places_delete()}</button>
        <button type="submit">{m.my_places_cancel()}</button>
      </form>
    </dialog>
  {/if}
</div>

<style>
  .editor {
    display: grid;
    gap: var(--space-3);
  }

  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    margin-block-end: var(--space-1);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .choice {
    position: relative;
    display: grid;
    padding: 0.25rem;
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: 50%;
  }

  .choice:has(:checked) {
    border-color: var(--text);
  }

  .choice:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .choice input,
  .hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: 0;
    overflow: hidden;
    white-space: nowrap;
    opacity: 0;
    clip-path: inset(50%);
  }

  ul {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    min-block-size: 3.25rem;
  }

  .name {
    overflow-wrap: anywhere;
  }

  .take-out {
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .take-out::before {
    inline-size: 2.25rem;
    block-size: 2.25rem;
    content: "" / "";
    background:
      linear-gradient(var(--closed), var(--closed)) center / 0.875rem 2px no-repeat,
      color-mix(in srgb, var(--closed) 14%, transparent);
    border-radius: 50%;
  }

  .done,
  .delete,
  dialog button {
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-weight: var(--font-weight-strong);
    cursor: pointer;
    border: 0;
    border-radius: var(--radius-full);
  }

  .done {
    justify-self: end;
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  .delete {
    justify-self: start;
    color: var(--closed);
    background: none;
  }

  dialog {
    max-inline-size: min(22rem, calc(100vw - 2rem));
    padding: var(--space-4);
    color: var(--text);
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-m);
  }

  dialog form {
    display: grid;
    gap: var(--space-3);
  }

  h4 {
    margin: 0;
    font-size: var(--font-size-body);
  }

  dialog p {
    margin: 0;
    color: var(--text-muted);
  }

  dialog .delete {
    justify-self: stretch;
    color: var(--surface);
    background: var(--closed);
  }
</style>
