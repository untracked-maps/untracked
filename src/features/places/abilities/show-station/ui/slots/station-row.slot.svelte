<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import LineBadge from '#libraries/design/line-badge.svelte';
  import '#libraries/design/tokens.css';
  import type { Station, StationView } from '../../domain/show-station';
  import { lineName, toldText } from '../components/station.presenter';
  import { rowLinesOf, timedViewOf, untimedLineOf, untimedText } from '../components/station-row.presenter';

  type Props = {
    readonly id: string;
    readonly timetabled: boolean;
    readonly viewOf: (id: string) => Observable<StationView>;
    readonly stationOf: (id: string) => Observable<Station>;
    readonly timeZone: string;
    readonly locale?: string;
  };

  const { id, timetabled, viewOf, stationOf, timeZone, locale = getLocale() }: Props = $props();

  const view = $derived(timedViewOf(id, timetabled, viewOf));

  const untimed = $derived(untimedLineOf(id, timetabled, stationOf));
</script>

<span class="station-row">
  {#if !timetabled}
    <span class="said">{$untimed ?? untimedText(m.place_sheet_type_station())}</span>
  {:else if $view === undefined || $view.status !== 'open' || $view.departures.status === 'asked'}
    <span class="said">{m.station_row_loading()}</span>
  {:else if $view.departures.status === 'unavailable'}
    <span class="said">{m.station_departures_unavailable()}</span>
  {:else if $view.departures.lines.length === 0}
    <span class="said">{m.station_departures_none()}</span>
  {:else}
    {#each rowLinesOf($view) as line (`${line.ref}|${line.destination}`)}
      <span class="line">
        <LineBadge
          reference={line.ref}
          name={lineName(line)}
          colour={line.colour}
          textColour={line.textColour}
          round={line.mode === 'subway'}
          small
        />
        <span class="destination">{line.destination}</span>
        <span class="times">
          {#each line.times as time, index (index)}
            <span class="time">{toldText(time, locale, timeZone)}</span>
          {/each}
        </span>
      </span>
    {/each}
  {/if}
</span>

<style>
  .station-row {
    display: grid;
    gap: 1px;
  }

  .said {
    font-size: 0.875rem;
    line-height: 1.0625rem;
    color: var(--text-muted);
  }

  .line {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.375rem;
    align-items: center;
    margin-block-start: 3px;
    font-size: var(--font-size-meta);
    line-height: 1.25;
  }

  .destination {
    margin-inline-start: 0.25rem;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .time + .time::before {
    content: " · ";
  }

  .times {
    font-weight: var(--font-weight-strong);
    font-variant-numeric: tabular-nums;
    color: var(--open);
    white-space: nowrap;
  }
</style>
