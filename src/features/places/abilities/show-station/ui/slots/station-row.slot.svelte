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
    gap: 0.25rem;
    margin-block-start: 0.25rem;
  }

  .said {
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .line {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.5rem;
    align-items: center;
  }

  .destination {
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.875rem;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .time + .time::before {
    content: " · ";
  }

  .times {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--open);
    white-space: nowrap;
  }
</style>
