<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import ChevronIcon from '#libraries/design/chevron-icon.svelte';
  import type { Closable } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import InfoIcon from '#libraries/design/info-icon.svelte';
  import '#libraries/design/tokens.css';
  import '#libraries/design/window-text.css';

  type Props = {
    readonly unfolded: Observable<boolean>;
    readonly onUnfold: (unfolded: boolean) => void;
    readonly closable: Closable;
  };

  const { unfolded, onUnfold, closable }: Props = $props();

  const uid = $props.id();

  const LINES = [
    { kind: 'track', name: m.bike_legend_track() },
    { kind: 'lane', name: m.bike_legend_lane() },
    { kind: 'shared', name: m.bike_legend_shared() }
  ] as const;
</script>

<section aria-label={m.bike_legend()} class={$unfolded ? 'unfolded' : 'folded'}>
  <div class="head">
    {#if $unfolded}
      {m.bike_legend_short()}
    {/if}
    <button
      type="button"
      class="fold"
      aria-label={$unfolded ? m.bike_legend_fold() : m.bike_legend_unfold()}
      aria-expanded={$unfolded}
      onclick={(): void => onUnfold(!$unfolded)}
    >
      {#if !$unfolded}
        <span class="strokes">
          {#each LINES as { kind } (kind)}
            <span class={['stroke', kind]}></span>
          {/each}
        </span>
        <span>{m.bike_legend_short()}</span>
      {/if}
      <ChevronIcon />
    </button>
  </div>
  {#if $unfolded}
    <ul>
      {#each LINES as { kind, name } (kind)}
        <li><span class={['stroke', kind]}></span>{name}</li>
      {/each}
      <li><span class="station" aria-hidden="true">3</span> {m.bike_legend_stations()}</li>
    </ul>
    <button type="button" class="more" aria-haspopup="dialog" commandfor="{uid}-window" command="show-modal">
      {m.bike_legend_more()}<InfoIcon />
    </button>
  {/if}
</section>

<DialogButton id="{uid}-window" title={m.bike_map_title()} closeLabel={m.bike_map_close()} trigger="none" {closable}>
  <div class="window-text">
    <p>{m.bike_map_tracks()}</p>
    <p>{m.bike_map_lanes()}</p>
    <p>{m.bike_map_shared()}</p>
    <p>{m.bike_map_limits()}</p>
    <p class="source">{m.bike_map_source()}</p>
  </div>
</DialogButton>

<style>
  section {
    font-size: var(--font-size-meta);
    line-height: 1.2;
    pointer-events: auto;
    background: var(--surface);
    box-shadow: var(--shadow-float);
  }

  .unfolded {
    display: grid;
    gap: 0.375rem;
    padding: 0.625rem 0.75rem 0.375rem;
    font-weight: var(--font-weight-medium);
    border-radius: var(--radius-m);
  }

  .folded {
    border-radius: var(--radius-l);
  }

  .head,
  button,
  li {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  .head,
  .more {
    justify-content: space-between;
    color: var(--text-muted);
  }

  .head {
    font-size: 0.8125rem;
    font-weight: var(--font-weight-bold);
  }

  button {
    cursor: pointer;
    background: none;
    border: 0;
  }

  .fold {
    color: var(--text);
  }

  .folded .fold {
    min-block-size: 2.5rem;
    padding: 0 0.75rem;
    font-weight: var(--font-weight-strong);
    border-radius: inherit;
  }

  .unfolded .fold {
    justify-content: center;
    inline-size: 2rem;
    block-size: 2rem;
    padding: 0;
    margin: -0.375rem -0.375rem -0.25rem 0;
    background: var(--surface-sunken);
    border-radius: 50%;
  }

  .fold :global(svg) {
    inline-size: 0.9375rem;
    block-size: 0.9375rem;
    stroke-width: 2.6;
    rotate: 90deg;
  }

  .folded :global(svg) {
    rotate: -90deg;
  }

  ul {
    display: grid;
    gap: inherit;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .strokes {
    display: flex;
    gap: 3px;
  }

  .stroke {
    flex: none;
    inline-size: 1.625rem;
    border-block-start: 4px solid var(--bike-track);
    border-radius: 2px;
  }

  .strokes .stroke {
    inline-size: 0.8125rem;
  }

  .lane {
    border-block-start: 3px solid var(--bike-lane);
  }

  .shared {
    border-block-start: 3px dashed var(--bike-shared);
  }

  .station {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    font-size: 0.625rem;
    font-weight: var(--font-weight-bold);
    color: rgb(255 255 255);
    background: var(--bike-station);
    border: 2px solid;
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--line);
  }

  .more {
    min-block-size: 2.25rem;
    padding: 0.25rem 0 0;
    font-size: var(--font-size-small);
    border-block-start: 1px solid var(--line);
  }

  .more :global(svg) {
    inline-size: 1.25rem;
    block-size: 1.25rem;
  }
</style>
