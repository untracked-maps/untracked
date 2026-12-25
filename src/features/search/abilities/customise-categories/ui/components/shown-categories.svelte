<script lang="ts">
  import '#libraries/design/tokens.css';
  import { tick } from 'svelte';
  import { m } from '#i18n/messages';
  import type { RowKey } from '../../../../domain/categories';
  import type { CategoryEdit } from '../../domain/customise-categories';
  import type { ShownRow } from './category-editor.presenter';
  import CategorySwitch from './category-switch.svelte';

  type Props = {
    readonly rows: readonly ShownRow[];
    readonly onEdit: (edit: CategoryEdit) => void;
  };

  const { rows, onEdit }: Props = $props();

  type Typing = Event & { readonly currentTarget: HTMLInputElement };

  const switched = (category: RowKey, on: boolean): void => onEdit({ kind: 'shown', category, shown: on });

  const named =
    (category: RowKey, nameKept: () => string) =>
    async ({ currentTarget: field }: Typing): Promise<void> => {
      onEdit({ kind: 'named', category, name: field.value });
      await tick();
      field.value = nameKept();
    };

  const moved = (category: RowKey, by: -1 | 1) => (): void => onEdit({ kind: 'moved', category, by });
</script>

<ul>
  {#each rows as row (row.category)}
    <li>
      <CategorySwitch category={row.category} label={m.customise_categories_show({ nom: row.name })} on onSwitch={switched} />
      <input
        type="text"
        value={row.name}
        maxlength="20"
        aria-label={m.customise_categories_name({ nom: row.name })}
        onchange={named(row.category, () => row.name)}
      />
      <button
        type="button"
        aria-label={m.customise_categories_up({ nom: row.name })}
        disabled={row.first}
        onclick={moved(row.category, -1)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 14 5-5 5 5" /></svg>
      </button>
      <button
        type="button"
        aria-label={m.customise_categories_down({ nom: row.name })}
        disabled={row.last}
        onclick={moved(row.category, 1)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 10 5 5 5-5" /></svg>
      </button>
    </li>
  {/each}
</ul>

<style>
  ul {
    padding: 0;
    margin: var(--space-3) 0 var(--space-2);
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr) 2.5rem 2.5rem;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 3.25rem;
    border-block-end: 1px solid var(--line);
  }

  input {
    min-inline-size: 0;
    min-block-size: 2.75rem;
    padding: 0 var(--space-2);
    font: inherit;
    font-size: 1rem;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: var(--radius-s);
  }

  button {
    display: grid;
    place-items: center;
    inline-size: 2.5rem;
    block-size: 2.5rem;
    padding: 0;
    color: var(--text-muted);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  button:disabled {
    cursor: default;
    opacity: 0.25;
  }

  svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
