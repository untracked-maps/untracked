<script lang="ts" generics="T extends string">
  import type { Snippet } from 'svelte';
  import { tabReached } from './tabs.presenter';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly tabs: readonly {
      readonly value: T;
      readonly label: string;
      readonly detail?: string | undefined;
      readonly hint?: string | undefined;
    }[];
    readonly selected: T;
    readonly onSelect: (value: T) => void;
    readonly children: Snippet;
    readonly pictogram?: Snippet<[value: T]>;
  };

  const { label, tabs, selected, onSelect, children, pictogram }: Props = $props();

  const uid = $props.id();

  const tabId = (value: T): string => `${uid}-${value}`;

  const panelId = `${uid}-panel`;

  const moved =
    (index: number) =>
    (event: KeyboardEvent): void => {
      const reached = tabs[tabReached(event.key, index, tabs.length) ?? -1];
      if (reached !== undefined) {
        event.preventDefault();
        onSelect(reached.value);
        document.querySelector<HTMLElement>(`#${CSS.escape(tabId(reached.value))}`)?.focus();
      }
    };
</script>

<div class="tabs" role="tablist" aria-label={label}>
  {#each tabs as tab, index (tab.value)}
    <button
      type="button"
      role="tab"
      id={tabId(tab.value)}
      aria-selected={tab.value === selected}
      aria-controls={panelId}
      tabindex={tab.value === selected ? 0 : -1}
      onclick={(): void => onSelect(tab.value)}
      onkeydown={moved(index)}
    >
      {@render pictogram?.(tab.value)}
      <span class={['name', { 'visually-hidden': tab.detail !== undefined }]}>{tab.label}</span>
      {#if tab.detail === ''}
        <span class="none"></span>
      {:else if tab.detail !== undefined}
        <span>{tab.detail}</span>
      {/if}
      {#if tab.hint !== undefined}
        <span class="visually-hidden">{tab.hint}</span>
      {/if}
    </button>
  {/each}
</div>
<div role="tabpanel" id={panelId} aria-labelledby={tabId(selected)}>
  {@render children()}
</div>

<style>
  .tabs {
    display: grid;
    grid-auto-columns: minmax(min-content, 1fr);
    grid-auto-flow: column;
    padding-inline: var(--space-2);
    margin-inline: calc(-1 * var(--gutter));
    border-block-end: 1px solid var(--line);
  }

  button {
    position: relative;
    display: flex;
    gap: var(--space-1);
    align-items: center;
    justify-content: center;
    block-size: 2.625rem;
    padding: 0 2px;
    font: inherit;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
    white-space: nowrap;
    cursor: pointer;
    background: none;
    border: 0;
  }

  [aria-selected="true"] {
    color: var(--accent);
  }

  [aria-selected="true"]::after {
    position: absolute;
    inset-block-end: -1px;
    inset-inline: 14%;
    block-size: 3px;
    content: "";
    background: var(--accent);
    border-radius: 3px 3px 0 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  @media (width < 22.5rem), (width < 700px) and (orientation: landscape) {
    .tabs {
      padding-inline: 0;
    }

    button {
      gap: 2px;
      font-size: var(--font-size-small);
    }
  }

  .none {
    inline-size: 0.5rem;
    border-block-start: 1.5px solid currentcolor;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
