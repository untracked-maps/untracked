<script lang="ts">
  import BackLink from '#libraries/design/back-link.svelte';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { FAVOURITES, type PlaceList } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { colourChoices, deletionText, iconChoices, renameRefusal } from './list-editor.presenter';
  import { favouritesName, listName } from './list-names.presenter';
  import NewListForm from './new-list-form.svelte';
  import PlaceLine from './place-line.svelte';

  type Props = {
    readonly list: PlaceList;
    readonly lists: readonly ListInUse[];
    readonly onEdit: (edit: ListEdit) => void;
    readonly typeOf: (kind: string | undefined) => string | undefined;
    readonly onBack: () => void;
    readonly onDone: () => void;
  };

  const { list, lists, typeOf, onEdit, onBack, onDone }: Props = $props();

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

<div class="bar">
  <BackLink label={m.my_places_back()} text={m.my_places_title()} onclick={onBack} />
  {#if list.id === FAVOURITES}
    <button type="button" class="done" onclick={onDone}>{m.my_places_done()}</button>
  {:else}
    <button type="submit" class="done" form="{uid}-name">{m.my_places_done()}</button>
  {/if}
</div>
<div class="identity">
  <ListDot {list} />
  {#if list.id === FAVOURITES}
    <h2>{listName(list)}</h2>
  {:else}
    <NewListForm id="{uid}-name" onMake={renamed} renaming={{ name: listName(list), label: m.my_places_list_name() }} />
  {/if}
</div>
<fieldset class="icons">
  <legend>{m.my_places_pictogram()}</legend>
  {#each iconChoices() as choice (choice.value)}
    <label class="icon">
      <input
        type="radio"
        name="{uid}-icon"
        value={choice.value}
        checked={choice.value === list.icon}
        onchange={(): void => restyled({ icon: choice.value, colour: list.colour })}
      />
      <ListDot list={{ ...list, icon: choice.value }} look={choice.value === list.icon ? 'chosen' : 'drawing'} />
      <span class="hidden">{choice.label}</span>
    </label>
  {/each}
</fieldset>
<fieldset class="colours">
  <legend>{m.my_places_colour()}</legend>
  {#each colourChoices() as choice (choice.value)}
    <label class="colour">
      <input
        type="radio"
        name="{uid}-colour"
        value={choice.value}
        checked={choice.value === list.colour}
        onchange={(): void => restyled({ icon: list.icon, colour: choice.value })}
      />
      <ListDot list={{ ...list, colour: choice.value }} small />
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 12.5 4 4 8-9" /></svg>
      <span class="hidden">{choice.label}</span>
    </label>
  {/each}
</fieldset>
<ul>
  {#each list.places as place (place.id)}
    <li>
      <PlaceLine {list} {place} {typeOf}>
        {#snippet end()}
          <button
            type="button"
            class="take-out"
            aria-label={m.my_places_take_out({ place: place.name })}
            onclick={(): void => onEdit({ kind: 'takenOut', list: list.id, place })}
          >
            <LineIcon drawing="bin" />
          </button>
        {/snippet}
      </PlaceLine>
    </li>
  {/each}
</ul>
{#if list.id !== FAVOURITES}
  <div class="deletion">
    <button type="button" class="delete" commandfor="{uid}-deletion" command="show-modal">
      {m.my_places_delete_list({ list: listName(list) })}
    </button>
    <DialogButton
      id="{uid}-deletion"
      trigger="none"
      title={m.my_places_delete_question({ list: listName(list) })}
      description={deletionText(list)}
      closeLabel={m.my_places_transfer_close()}
    >
      <form method="dialog">
        <button type="submit" class="confirm" onclick={deleted}>{m.my_places_delete()}</button>
        <button type="submit" class="cancel">{m.my_places_cancel()}</button>
      </form>
    </DialogButton>
  </div>
{/if}

<style>
  .bar,
  .identity,
  fieldset,
  .deletion {
    margin-inline: var(--sheet-gutter);
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-inline-end: calc(var(--sheet-gutter) + 2.75rem);
  }

  .bar > :global(:first-child) {
    margin-block: 0;
  }

  .done {
    padding: 0.5rem 1.125rem;
    font: inherit;
    font-size: var(--font-size-body);
    font-weight: 650;
    line-height: 1.25;
    color: var(--text-on-accent);
    cursor: pointer;
    background: var(--accent-strong);
    border: 0;
    border-radius: var(--radius-full);
  }

  .identity {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.875rem;
    align-items: center;
    margin-block: 0.75rem 1.125rem;
  }

  .identity > :global(.dot) {
    inline-size: 3.25rem;
    block-size: 3.25rem;
  }

  h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: var(--font-weight-bold);
  }

  fieldset {
    position: relative;
    min-inline-size: 0;
    padding: 0;
    border: 0;
  }

  .icons {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.625rem;
    place-items: center;
    margin-block: 0;
  }

  .colours {
    display: flex;
    justify-content: space-between;
    margin-block: 1.125rem 0.75rem;
  }

  .icon,
  .colour {
    position: relative;
    display: grid;
    place-items: center;
    cursor: pointer;
    border-radius: 50%;
  }

  .icon {
    inline-size: 2.875rem;
    block-size: 2.875rem;
    background: var(--surface-sunken);
  }

  .icon :global(.dot) {
    inline-size: 2.875rem;
    block-size: 2.875rem;
  }

  .colour,
  .colour :global(.dot) {
    inline-size: 1.875rem;
    block-size: 1.875rem;
  }

  .colour svg {
    position: absolute;
    display: none;
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: rgb(255 255 255);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .colour:has(:checked) {
    box-shadow:
      0 0 0 3px var(--surface),
      0 0 0 5px var(--text);
  }

  .colour:has(:checked) svg {
    display: block;
  }

  .icon:has(:focus-visible),
  .colour:has(:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 6px;
  }

  input,
  legend,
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
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    border-block-start: 1px solid var(--line);
  }

  .take-out {
    display: grid;
    place-items: center;
    inline-size: 2.25rem;
    block-size: 2.25rem;
    padding: 0;
    color: var(--closed);
    cursor: pointer;
    background: var(--closed-soft);
    border: 0;
    border-radius: 50%;
  }

  .take-out :global(svg) {
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
  }

  .delete,
  .confirm,
  .cancel {
    inline-size: 100%;
    font: inherit;
    font-weight: var(--font-weight-strong);
    overflow-wrap: anywhere;
    cursor: pointer;
    border: 0;
    border-radius: 0.875rem;
  }

  .delete {
    padding: 0.8125rem;
    margin-block: 1.125rem 0.5rem;
    color: var(--closed);
    background: var(--surface-sunken);
  }

  .confirm {
    min-block-size: 2.875rem;
    font-weight: 650;
    color: var(--text-on-accent);
    background: rgb(197 34 31);
  }

  .cancel {
    min-block-size: 2.75rem;
    color: var(--accent);
    background: none;
  }
</style>
