<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import InfoIcon from '#libraries/design/info-icon.svelte';
  import '#libraries/design/tokens.css';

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

{#snippet stroke(kind: string)}
  <svg class={kind} viewBox="0 0 26 4" aria-hidden="true" focusable="false"><path d="M2 2h22" /></svg>
{/snippet}

<section aria-label={m.bike_legend()}>
  <button
    type="button"
    aria-label={$unfolded ? m.bike_legend_fold() : m.bike_legend_unfold()}
    onclick={(): void => onUnfold(!$unfolded)}
  >
    {#if !$unfolded}
      <span class="strokes">
        {#each LINES as { kind } (kind)}
          {@render stroke(kind)}
        {/each}
      </span>
    {/if}
    {m.bike_legend_short()}
    <svg class="chevron" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d={$unfolded ? 'm4 7 6 6 6-6' : 'm4 13 6-6 6 6'} />
    </svg>
  </button>
  {#if $unfolded}
    <ul>
      {#each LINES as { kind, name } (kind)}
        <li>{@render stroke(kind)}{name}</li>
      {/each}
      <li>
        <svg viewBox="0 0 26 20" aria-hidden="true" focusable="false">
          <circle cx="13" cy="10" r="10" fill="var(--bike-station)" stroke="none" />
          <text x="13" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="white" stroke="none">3</text>
        </svg>
        <span>{m.bike_legend_stations()}</span>
      </li>
    </ul>
    <button type="button" class="more" aria-haspopup="dialog" commandfor="{uid}-window" command="show-modal">
      {m.bike_legend_more()}<InfoIcon />
    </button>
  {/if}
</section>

<DialogButton id="{uid}-window" title={m.bike_map_title()} closeLabel={m.bike_map_close()} trigger="none" {closable}>
  <p>{m.bike_map_tracks()}</p>
  <p>{m.bike_map_lanes()}</p>
  <p>{m.bike_map_shared()}</p>
  <p>{m.bike_map_limits()}</p>
  <p class="source">{m.bike_map_source()}</p>
</DialogButton>

<style>
  section {
    padding: 0 var(--space-3);
    font-size: var(--font-size-meta);
    pointer-events: auto;
    background: var(--surface);
    border-radius: var(--radius-m);
    box-shadow: var(--shadow-float);
  }

  button,
  li {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  button {
    inline-size: 100%;
    min-block-size: 2.5rem;
    padding: 0;
    font-weight: var(--font-weight-strong);
    cursor: pointer;
    background: none;
    border: 0;
  }

  ul,
  .strokes {
    display: grid;
    gap: 2px;
  }

  ul {
    gap: var(--space-2);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  svg {
    flex-shrink: 0;
    inline-size: 1.625rem;
    fill: none;
    stroke: var(--bike-track);
    stroke-width: 3;
  }

  .lane {
    stroke: var(--bike-lane);
  }

  .shared {
    stroke: var(--bike-shared);
    stroke-dasharray: 5 3;
  }

  .chevron {
    inline-size: 0.75rem;
    margin-inline-start: auto;
    stroke: currentcolor;
  }

  .more {
    color: var(--accent);
  }

  p {
    margin: 0;
  }

  .source {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }
</style>
