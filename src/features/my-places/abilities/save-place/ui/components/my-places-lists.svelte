<script lang="ts">
  import '#libraries/design/tokens.css';
  import { BehaviorSubject } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { ListInUse } from '../../domain/lists-in-use';
  import { isNamed } from '../../domain/place-lists';
  import ListDot from './list-dot.svelte';
  import { favouritesName, listName, placesCounted } from './list-names.presenter';
  import { addedText, foldedOf, isFoldable } from './my-places.presenter';
  import NewListForm from './new-list-form.svelte';

  type Props = {
    readonly lists: readonly ListInUse[];
    readonly onMake: (name: string) => void;
    readonly customise?: Snippet | undefined;
  };

  const { lists, onMake, customise }: Props = $props();

  const uid = $props.id();

  const unfolded = new BehaviorSubject(false);

  const folded = $derived(foldedOf(lists, $unfolded));

  const made = (name: string): boolean => {
    const fresh = !lists.some(({ list }) => isNamed(name, favouritesName())(list));
    onMake(name);
    return fresh;
  };

  const toggle = (): void => unfolded.next(!unfolded.getValue());
</script>

<section aria-labelledby="{uid}-lists">
  <h3 id="{uid}-lists">{m.my_places_lists()}</h3>
  <ul id="{uid}-rows">
    {#each folded.shown as inUse (inUse.list.id)}
      <li>
        <ListDot list={inUse.list} />
        <span class="name">{listName(inUse.list)}</span>
        <span class="count">{placesCounted(inUse.list)}</span>
        {#if addedText(inUse) !== undefined}
          <span class="added">{addedText(inUse)}</span>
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
<section aria-labelledby="{uid}-data">
  <h3 id="{uid}-data">{m.my_places_your_data()}</h3>
  <p>{m.my_places_on_device()}</p>
  {@render customise?.()}
</section>

<style>
  section {
    display: grid;
    padding: 0 var(--space-4) var(--space-3);
  }

  h3 {
    margin: var(--space-3) 0 var(--space-1);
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

  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    column-gap: var(--space-3);
    align-content: center;
    align-items: center;
    min-block-size: 3.25rem;
  }

  li :global(.dot) {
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
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
