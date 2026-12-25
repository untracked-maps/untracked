<script lang="ts">
  import { type Observable, Subject, startWith } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import LineBadge from '#libraries/design/line-badge.svelte';
  import '#libraries/design/sheet-section.css';
  import '#libraries/design/tokens.css';
  import type { StationView } from '../../domain/show-station';
  import type { Coordinates } from '../../domain/station-exits';
  import { accessText, exitsCut, exitsShown, exitText, lineName, toldText } from '../components/station.presenter';

  type Props = {
    readonly station: Observable<StationView>;
    readonly onExit: (at: Coordinates) => void;
    readonly timeZone: string;
    readonly locale?: string;
  };

  const { station, onExit, timeZone, locale = getLocale() }: Props = $props();

  const uid = $props.id();

  const opened = new Subject<string>();

  const allExitsOf = opened.pipe(startWith(undefined));
</script>

{#if $station.status === 'open'}
  {#if $station.departures.status !== 'asked'}
    <section class="sheet-section" aria-labelledby="{uid}-departures">
      <h3 id="{uid}-departures">{m.station_departures()}</h3>
      {#if $station.departures.status === 'unavailable'}
        <p class="empty">{m.station_departures_unavailable()}</p>
      {:else if $station.departures.lines.length === 0}
        <p class="empty">{m.station_departures_none()}</p>
      {:else}
        <ul class="departures">
          {#each $station.departures.lines as line (`${line.ref}|${line.destination}`)}
            <li>
              <LineBadge
                reference={line.ref}
                name={lineName(line)}
                colour={line.colour}
                textColour={line.textColour}
                round={line.mode === 'subway'}
              />
              <span class="destination">{line.destination}</span>
              <span class="times">
                {#if line.live}
                  <span class="live" role="img" aria-label={m.station_real_time()}></span>
                {/if}
                {#each line.times as time, index (index)}
                  {#if index === 0}
                    <strong>{toldText(time, locale, timeZone)}</strong>
                  {:else}
                    <span class="next">{toldText(time, locale, timeZone)}</span>
                  {/if}
                {/each}
              </span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
  {#if $station.exits.length > 0}
    <section class="sheet-section" aria-labelledby="{uid}-exits">
      <h3 id="{uid}-exits">{m.station_exits()}</h3>
      <ul class="exits">
        {#each exitsShown($station.exits, $station.id, $allExitsOf) as exit, index (index)}
          <li>
            <button type="button" onclick={(): void => onExit(exit.coordinates)}>
              <span class="square" aria-hidden="true"></span>
              <span class="exit">{exitText(exit)}</span>
              <span class="access">{accessText(exit)}</span>
            </button>
          </li>
        {/each}
      </ul>
      {#if exitsCut($station.exits, $station.id, $allExitsOf)}
        <button type="button" class="all" onclick={(): void => opened.next($station.id)}>
          {m.station_all_exits({ count: $station.exits.length })}
        </button>
      {/if}
    </section>
  {/if}
{/if}

<style>
  section {
    margin: 1.125rem 0 var(--space-1);
  }

  h3 {
    margin-block-end: 0.375rem;
    font-size: var(--font-size-body);
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .empty {
    margin: 0.375rem 0 0.625rem;
    font-size: 0.90625rem;
    color: var(--text-muted);
    text-wrap: pretty;
  }

  .departures li {
    display: grid;
    grid-template-columns: auto minmax(min-content, 1fr) auto;
    gap: var(--space-3);
    align-items: center;
    min-block-size: 3rem;
    border-block-end: 1px solid var(--line);
  }

  .destination {
    font-size: 0.9375rem;
    line-height: 1.25;
    color: var(--text);
    overflow-wrap: break-word;
  }

  .times {
    display: flex;
    flex-wrap: wrap;
    gap: 0.125rem;
    align-items: center;
    justify-content: flex-end;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .times strong {
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--open);
  }

  .next {
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .next::before {
    margin-inline: 0.1875rem;
    content: "·";
  }

  .live {
    inline-size: 0.4375rem;
    block-size: 0.4375rem;
    margin-inline-end: var(--space-1);
    background: var(--open);
    border-radius: 50%;
    animation: pulse 2s ease-in-out infinite;
  }

  @keyframes pulse {
    50% {
      opacity: 0.35;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .live {
      animation: none;
    }
  }

  .exits button {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.375rem;
    align-items: center;
    inline-size: 100%;
    min-block-size: 2.5rem;
    padding: 0;
    font: inherit;
    font-size: 0.90625rem;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  .square {
    inline-size: 0.75rem;
    block-size: 0.75rem;
    background: var(--exit);
    border-radius: 0.1875rem;
  }

  .exit {
    overflow-wrap: anywhere;
  }

  .access {
    padding-inline-start: var(--space-2);
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .all {
    padding: var(--space-1) 0;
    font: inherit;
    font-size: 1rem;
    font-weight: 500;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
