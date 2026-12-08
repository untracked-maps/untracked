<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked } from '#libraries/design/closable';
  import Tabs from '#libraries/design/tabs.svelte';
  import '#libraries/design/tokens.css';
  import type { Mode } from '../../../../domain/mode';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import type { TripTime } from '../../domain/trip';
  import { tabsOf } from '../components/directions.presenter';
  import { summaryOf } from '../components/directions-summary.presenter';
  import { othersOf } from '../components/route-choice.presenter';
  import { stepsOf } from '../components/route-steps.presenter';
  import { routeWords } from '../components/route-words.presenter';
  import TripTimePill from '../components/trip-time.svelte';
  import RouteDetails from './route-details.slot.svelte';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly onMode: (mode: Mode) => void;
    readonly onRoute: (rank: number) => void;
    readonly onTime: (when: TripTime | undefined) => void;
    readonly timeZone: string;
    readonly now: () => Date;
    readonly timeClosable?: Closable;
    readonly onClose: () => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly locale?: string;
  };

  const {
    directions,
    onMode,
    onRoute,
    onTime,
    timeZone,
    now,
    timeClosable,
    onClose,
    onSheetHeight,
    closings = NEVER,
    locale = getLocale()
  }: Props = $props();

  const words = routeWords;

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

  const summary = $derived(summaryOf(shown, words, locale, timeZone));

  const others = $derived(othersOf(shown, words, locale));

  const steps = $derived(stepsOf(shown, words, locale));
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
          <TripTimePill when={shown.trip.when} {now} {locale} {timeZone} {onTime} closable={timeClosable} />
          {#if summary !== undefined}
            <div class="summary">
              <p class="time">{summary.duration}</p>
              <p class="arrival">
                <span>{summary.arrival}</span>
                {#if summary.fastest}
                  <span class="fastest">{m.directions_fastest()}</span>
                {/if}
              </p>
              {#if others.length > 0 || steps.length > 0}
                <div class="peek-end" data-sheet-actions></div>
              {/if}
            </div>
            <RouteDetails {others} {steps} {onRoute} />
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

  .summary {
    position: relative;
  }

  .peek-end {
    position: absolute;
    inset-block-start: calc(100% + 4.625rem);
  }

  .fastest {
    font-weight: 600;
    color: var(--open);
  }
</style>
