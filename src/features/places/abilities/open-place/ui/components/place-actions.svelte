<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/tokens.css';
  import type { SheetPlace } from '../../domain/open-place';
  import { callLink, linkOf } from './place-contact.presenter';
  import { quickActionsShown } from './place-pages.presenter';

  type Props = {
    readonly place: SheetPlace;
    readonly save?: Snippet<[place: SheetPlace]> | undefined;
    readonly directions?: Snippet<[place: SheetPlace]> | undefined;
  };

  const { place, save, directions }: Props = $props();
</script>

{#if quickActionsShown(place) || save !== undefined || directions !== undefined}
  <div class="actions" data-sheet-actions>
    {@render directions?.(place)}
    {#if place.phone !== undefined}
      <a class="sheet-action" href={callLink(place.phone)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M6.6 3.5 9 3l2 4.6-2.3 1.6a12 12 0 0 0 6.1 6.1l1.6-2.3L21 15l-.5 2.4A3 3 0 0 1 17.6 20C10 20 4 14 4 6.4a3 3 0 0 1 2.6-2.9z"
          />
        </svg>
        {m.place_sheet_call()}
      </a>
    {/if}
    {#if place.website !== undefined}
      <a class="sheet-action" href={linkOf(place.website)} target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5M12 3.5C9.5 6.1 8.4 8.9 8.4 12s1.1 5.9 3.6 8.5" />
        </svg>
        {m.place_sheet_website()}
      </a>
    {/if}
    {@render save?.(place)}
  </div>
{/if}

<style>
  .actions {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 0.375rem;
    margin-block-start: 0.875rem;
  }

  a {
    color: var(--accent);
    background: var(--surface-action);
  }

  @media (width < 700px) and (orientation: landscape) {
    .actions {
      grid-auto-columns: auto;
    }

    .actions > :global(*) {
      font-size: 0.65625rem;
    }
  }
</style>
