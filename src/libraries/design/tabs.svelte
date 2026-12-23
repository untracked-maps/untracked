<script lang="ts" generics="T extends string">
  import type { Snippet } from 'svelte';
  import { tabReached } from './tabs.presenter';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly tabs: readonly {
      readonly value: T;
      readonly label: string;
      readonly detail: string;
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
      <span class="label">{@render pictogram?.(tab.value)}{tab.label}</span>
      <span class="detail">{tab.detail}</span>
      {#if tab.hint !== undefined}
        <span class="visually-hidden">{tab.hint}</span>
      {/if}
    </button>
  {/each}
</div>
<div class="panel" role="tabpanel" id={panelId} aria-labelledby={tabId(selected)}>
  {@render children()}
</div>

<style>
  .tabs {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    container-type: inline-size;
    border-block-end: 1px solid var(--line);
  }

  button {
    display: grid;
    place-items: center;
    min-block-size: 2.625rem;
    padding: var(--space-1) 0;
    font: inherit;
    font-size: var(--font-size-small);
    color: var(--text-muted);
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 3px solid transparent;
  }

  [aria-selected="true"] {
    color: var(--accent);
    border-block-end-color: var(--accent);
  }

  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .label {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    font-weight: var(--font-weight-strong);
  }

  @container (inline-size < 23rem) {
    .label :global(svg) {
      display: none;
    }
  }

  .panel {
    padding-block-start: var(--space-3);
  }
</style>
