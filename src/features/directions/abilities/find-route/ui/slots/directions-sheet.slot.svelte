<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import Tabs from '#libraries/design/tabs.svelte';
  import '#libraries/design/tokens.css';
  import type { Mode } from '../../../../domain/mode';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import { summaryOf, tabsOf, type Words } from '../components/directions.presenter';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly onMode: (mode: Mode) => void;
    readonly onClose: () => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly locale?: string;
  };

  const { directions, onMode, onClose, onSheetHeight, closings = NEVER, locale = getLocale() }: Props = $props();

  const words: Words = {
    minutes: (minutes) => m.directions_minutes({ minutes }),
    hours: (hours, minutes) => m.directions_hours({ heures: hours, minutes }),
    arrival: (time, distance) => m.directions_arrival({ time, distance })
  };

  const modeNames: Readonly<Record<Mode, () => string>> = {
    walk: m.directions_walk,
    bike: m.directions_bike,
    transit: m.directions_transit,
    car: m.directions_car
  };

  const shown = $derived($directions);

  const tabs = $derived(
    tabsOf(shown, words).map(({ mode, duration }) => ({
      value: mode,
      label: modeNames[mode](),
      detail: duration ?? m.directions_duration_pending()
    }))
  );

  const summary = $derived(summaryOf(shown, words, locale));
</script>

<div class="directions" aria-live="polite">
  {#if shown.kind !== 'closed'}
    <BottomSheet
      subject={shown.trip}
      opening="peek"
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      {onClose}
      onHeight={onSheetHeight}
    >
      <section aria-label={m.directions_sheet()} {@attach closedWhenAsked(closings, onClose)}>
        <Tabs label={m.directions_modes()} {tabs} selected={shown.mode} onSelect={onMode}>
          {#snippet pictogram(mode: Mode)}
            <ModePictogram {mode} />
          {/snippet}
          {#if summary !== undefined}
            <p class="time">{summary.duration}</p>
            <p class="arrival">{summary.arrival}</p>
          {:else if shown.kind === 'start-needed'}
            <p class="status">{m.directions_start_needed()}</p>
          {:else}
            <p class="status">{m.directions_computing()}</p>
          {/if}
        </Tabs>
      </section>
    </BottomSheet>
  {/if}
</div>

<style>
  .directions {
    --top-bar-size: 5.5rem;

    position: absolute;
  }

  .directions:empty {
    display: none;
  }

  section {
    padding-block-end: var(--space-4);
    padding-inline: var(--space-4);
  }

  p {
    margin: 0;
  }

  .time {
    font-size: 1.375rem;
    font-weight: 700;
    line-height: var(--line-height-tight);
  }

  .arrival,
  .status {
    font-size: var(--font-size-body);
    color: var(--text-muted);
  }
</style>
