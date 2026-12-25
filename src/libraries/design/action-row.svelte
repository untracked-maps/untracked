<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChevronIcon from './chevron-icon.svelte';
  import './tokens.css';

  type Action = {
    readonly href?: string;
    readonly newTab?: boolean;
    readonly opens?: string;
    readonly onclick?: () => void;
    readonly toDialog?: boolean;
    readonly focused?: boolean;
  };

  type Link = 'href' | 'newTab';

  type Press = 'onclick' | 'toDialog' | 'focused';

  type None<Name extends keyof Action> = { readonly [Key in Name]?: never };

  type Props = (
    | None<keyof Action>
    | (Required<Pick<Action, 'href'>> & Pick<Action, 'newTab'> & None<Press | 'opens'>)
    | (Required<Pick<Action, 'opens'>> & None<Link | Press>)
    | (Required<Pick<Action, 'onclick'>> & Pick<Action, Press> & None<Link | 'opens'>)
  ) & {
    readonly label: string;
    readonly detail?: string | undefined;
    readonly icon: Snippet;
    readonly tint?: 'blue' | 'green' | 'grey' | 'orange' | 'purple';
    readonly chevron?: boolean;
    readonly badge?: string | undefined;
  };

  const {
    label,
    detail,
    icon,
    tint,
    chevron = false,
    badge,
    href,
    newTab = false,
    opens,
    onclick,
    toDialog = opens !== undefined,
    focused = false
  }: Props = $props();

  const focusedWhenAsked = (button: HTMLButtonElement): void => {
    if (focused) {
      button.focus();
    }
  };
</script>

{#snippet content()}
  <span class={['icon', tint]}>{@render icon()}</span>
  <span class="text">
    <span>{label}</span>
    {#if detail !== undefined}
      <small>{detail}</small>
    {/if}
  </span>
  {#if badge !== undefined}
    <span class="badge">{badge}</span>
  {/if}
  {#if chevron}
    <span class="chevron"><ChevronIcon /></span>
  {/if}
{/snippet}

<li class={tint === undefined ? 'line' : 'tinted'}>
  {#if href !== undefined}
    <a class="row" {href} rel={newTab ? 'noopener' : undefined} target={newTab ? '_blank' : undefined}> {@render content()} </a>
  {:else if opens === undefined && onclick === undefined}
    <div class="row">{@render content()}</div>
  {:else}
    <button
      type="button"
      class="row"
      aria-haspopup={toDialog ? 'dialog' : undefined}
      commandfor={opens}
      command={opens === undefined ? undefined : 'show-modal'}
      {onclick}
      {@attach focusedWhenAsked}
    >
      {@render content()}
    </button>
  {/if}
</li>

<style>
  .line {
    border-block-end: 1px solid var(--line);
  }

  .tinted:not(:first-child) {
    border-block-start: 1px solid var(--line);
  }

  .row {
    box-sizing: border-box;
    display: flex;
    gap: 1.125rem;
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0.8125rem 0;
    font: inherit;
    font-size: 0.96875rem;
    line-height: 1.25;
    color: var(--text);
    text-align: start;
    text-decoration: none;
    background: none;
    border: 0;
  }

  .tinted .row {
    gap: var(--space-3);
    min-block-size: 3rem;
    padding: 0.5625rem 0.75rem 0.5625rem 0.875rem;
    font-size: var(--font-size-body);
    line-height: 1.3;
  }

  button.row {
    cursor: pointer;
  }

  .tinted :is(a, button).row:hover {
    background: color-mix(in srgb, var(--text) 5%, transparent);
  }

  .row:focus-visible {
    outline-offset: -3px;
  }

  .icon {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--tint, var(--accent));
  }

  .tinted .icon {
    inline-size: 1.875rem;
    block-size: 1.875rem;
    background: color-mix(in srgb, var(--tint) 15%, var(--surface));
    border-radius: 0.5rem;
  }

  .tinted .icon :global(svg) {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    stroke-width: 1.9;
  }

  .green {
    --tint: rgb(30 142 62);
  }

  .blue {
    --tint: var(--accent);
  }

  .orange {
    --tint: rgb(194 100 1);
  }

  .purple {
    --tint: rgb(122 63 196);
  }

  .grey {
    --tint: var(--text-muted);
  }

  .text {
    display: grid;
    flex: 1;
    gap: 1px;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  small {
    font-size: 0.8125rem;
    line-height: 1.35;
    color: var(--text-muted);
  }

  .tinted small {
    font-size: var(--font-size-meta);
    line-height: 1.3;
    color: color-mix(in srgb, var(--text-muted) 75%, var(--text));
  }

  .badge {
    flex: none;
    padding: 0.0625rem 0.375rem;
    font-size: 0.6875rem;
    font-weight: 650;
    color: var(--text-on-accent);
    background: var(--accent-strong);
    border-radius: var(--radius-full);
  }

  .chevron {
    display: grid;
    flex: none;
    color: var(--text-muted);
  }
</style>
