<script lang="ts">
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import type { CategoryChoice, RowKey } from '../../../../domain/categories';
  import type { GroupKey } from '../../domain/category-groups';
  import type { CategoryEdit } from '../../domain/customise-categories';
  import { foundIn, groupNoticeOf, groupsOf, type HiddenRow, shownRowsOf } from './category-editor.presenter';
  import CategorySwitch from './category-switch.svelte';
  import ShownCategories from './shown-categories.svelte';

  type Props = {
    readonly choice: Observable<CategoryChoice>;
    readonly onEdit: (edit: CategoryEdit) => void;
    readonly onTell: (text: string) => void;
  };

  const { choice, onEdit, onTell }: Props = $props();

  type Typing = Event & { readonly currentTarget: HTMLInputElement };

  const typed = new BehaviorSubject('');

  const found = $derived(foundIn($choice, $typed));

  const switched = (category: RowKey, on: boolean): void => onEdit({ kind: 'shown', category, shown: on });

  const wholeGroup = (group: GroupKey, showsAll: boolean) => (): void => {
    onTell(groupNoticeOf($choice, group, showsAll));
    onEdit({ kind: 'group', group, shown: showsAll });
  };

  const reset = (): void => {
    onTell(m.customise_categories_reset_done());
    onEdit({ kind: 'reset' });
  };

  const sought = (event: Typing): void => typed.next(event.currentTarget.value);
</script>

{#snippet hiddenRows(rows: readonly HiddenRow[], place: string)}
  <ul class={place}>
    {#each rows as { category, name } (category)}
      <li>
        <CategorySwitch {category} label={m.customise_categories_show({ nom: name })} on={false} onSwitch={switched} />
        <span>{name}</span>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="editor">
  <h3>{m.customise_categories_shown()}</h3>
  <ShownCategories rows={shownRowsOf($choice)} {onEdit} />
  <h3>{m.customise_categories_others()}</h3>
  <input
    type="search"
    placeholder={m.customise_categories_search()}
    aria-label={m.customise_categories_search()}
    oninput={sought}
  />
  {#if found === undefined}
    <ul class="groups">
      {#each groupsOf($choice) as group (group.group)}
        <li>
          <details>
            <summary>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9.5 6 6 6-6 6" /></svg>
              <span>{group.title}</span>
              {#if group.hidden.length > 0}
                <span class="count">
                  <span aria-hidden="true">{group.hidden.length}</span>
                  <span class="announced">{m.customise_categories_available({ count: group.hidden.length })}</span>
                </span>
              {/if}
            </summary>
            {@render hiddenRows(group.hidden, 'inside')}
          </details>
          <button type="button" class="link" aria-label={group.link.label} onclick={wholeGroup(group.group, group.showsAll)}>
            {group.link.text}
          </button>
        </li>
      {/each}
    </ul>
  {:else if found.length > 0}
    {@render hiddenRows(found, 'found')}
  {:else}
    <p>{m.customise_categories_none_found()}</p>
  {/if}
  <button type="button" class="reset" onclick={reset}>{m.customise_categories_reset()}</button>
</div>

<style>
  .editor {
    display: grid;
  }

  h3 {
    margin: 1.125rem 0 0.125rem;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-strong);
    line-height: 1.25;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  h3:first-child {
    margin-block-start: 0.25rem;
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .groups > li {
    position: relative;
  }

  .inside {
    margin: 0 0 var(--space-1) 1.75rem;
  }

  .found {
    margin: var(--space-3) 0 var(--space-2);
  }

  .inside li,
  .found li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    gap: var(--space-1);
    align-items: center;
    min-block-size: 3.25rem;
    color: var(--text-muted);
    border-block-end: 1px solid var(--line);
  }

  .inside span,
  .found span {
    font-size: 1rem;
    line-height: 1.25;
  }

  input {
    box-sizing: border-box;
    inline-size: 100%;
    padding: 0.625rem 0.875rem;
    margin-block: var(--space-2) var(--space-1);
    font: inherit;
    font-size: 1rem;
    line-height: 1.25;
    color: var(--text);
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-s);
  }

  summary {
    display: flex;
    gap: 0.625rem;
    align-items: center;
    min-block-size: 3.25rem;
    padding-inline-end: 6.75rem;
    font-size: 1rem;
    font-weight: var(--font-weight-strong);
    line-height: 1.25;
    cursor: pointer;
    list-style: none;
    border-block-end: 1px solid var(--line);
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    color: var(--text-muted);
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  details[open] summary svg {
    rotate: 90deg;
  }

  .count {
    flex: none;
    padding: 1px var(--space-2);
    font-size: 0.8125rem;
    color: var(--text-muted);
    background: var(--surface-sunken);
    border-radius: 0.625rem;
  }

  .announced {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  button {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    font-weight: var(--font-weight-medium);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .link {
    position: absolute;
    inset-block-start: 0;
    inset-inline-end: 0;
    min-block-size: 3.25rem;
    padding-inline: var(--space-1);
  }

  .reset {
    justify-self: start;
  }

  p {
    margin: var(--space-3) 0;
    color: var(--text-muted);
  }

  @media (prefers-reduced-motion: no-preference) {
    summary svg {
      transition: rotate 0.15s;
    }
  }
</style>
