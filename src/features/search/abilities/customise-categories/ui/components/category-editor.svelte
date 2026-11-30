<script lang="ts">
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import type { CategoryChoice, CategoryKey } from '../../../../domain/categories';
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

  const switched = (category: CategoryKey, on: boolean): void => onEdit({ kind: 'shown', category, shown: on });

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

{#snippet hiddenRows(rows: readonly HiddenRow[])}
  <ul class="hidden">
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
            {@render hiddenRows(group.hidden)}
          </details>
          <button type="button" class="link" aria-label={group.link.label} onclick={wholeGroup(group.group, group.showsAll)}>
            {group.link.text}
          </button>
        </li>
      {/each}
    </ul>
  {:else if found.length > 0}
    {@render hiddenRows(found)}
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
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  .groups {
    margin: var(--space-3) 0 var(--space-2);
  }

  .groups > li {
    position: relative;
    border-block-end: 1px solid var(--line);
  }

  .hidden {
    margin: 0;
  }

  .hidden li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    gap: var(--space-1);
    align-items: center;
    min-block-size: 3.25rem;
    padding-inline-start: 1.75rem;
    color: var(--text-muted);
    border-block-start: 1px solid var(--line);
  }

  input {
    box-sizing: border-box;
    inline-size: 100%;
    padding: 0.625rem 0.875rem;
    margin-block-start: var(--space-3);
    font: inherit;
    font-size: 1rem;
    color: var(--text);
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-s);
  }

  summary {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    min-block-size: 3.25rem;
    padding-inline-end: 7rem;
    font-size: 1rem;
    font-weight: var(--font-weight-strong);
    cursor: pointer;
    list-style: none;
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
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  details[open] summary svg {
    rotate: 90deg;
  }

  .count {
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
    font-weight: var(--font-weight-strong);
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
  }

  .reset {
    justify-self: start;
    margin-block-start: var(--space-2);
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
