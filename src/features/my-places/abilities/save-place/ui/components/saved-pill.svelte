<script lang="ts">
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { noteIn } from '../../../../domain/notes';
  import { listsHolding } from '../../../../domain/place-lists';
  import ListDot from './list-dot.svelte';
  import { type SavedProps, savedNamed } from './list-names.presenter';

  const { lists, place, opens, shortcuts }: SavedProps = $props();

  const holding = $derived(listsHolding($lists ?? [], place));

  const note = $derived(noteIn($lists ?? [], place));

  const named = $derived(savedNamed(holding, $shortcuts?.(place) ?? []));
</script>

{#if named !== ''}
  <button type="button" aria-haspopup="dialog" commandfor={opens} command="show-modal">
    {#each holding as list (list.id)}
      <ListDot {list} small />
    {/each}
    <span class="names">{named}</span>
  </button>
{/if}
{#if note !== undefined}
  <p>{m.save_place_note_told({ note })}</p>
{/if}

<style>
  button {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    justify-self: center;
    max-inline-size: 100%;
    min-block-size: 2rem;
    padding: 0 var(--space-3) 0 0.625rem;
    margin: 0.125rem auto var(--space-1);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-full);
  }

  p {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    margin: 0.125rem auto var(--space-1);
    overflow: hidden;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: 0.875rem;
    line-height: 1.3;
    text-align: center;
    overflow-wrap: anywhere;
    white-space: pre-line;
  }

  .names {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
