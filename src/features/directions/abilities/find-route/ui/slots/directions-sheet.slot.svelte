<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked } from '#libraries/design/closable';
  import Tabs from '#libraries/design/tabs.svelte';
  import '#libraries/design/tokens.css';
  import type { Bike } from '../../../../domain/bike';
  import type { Mode } from '../../../../domain/mode';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import type { LineKind } from '../../domain/itinerary';
  import type { WithoutRental } from '../../domain/route-choice';
  import type { Label } from '../../domain/transit-proposals';
  import type { TripTime } from '../../domain/trip';
  import BikeChoice from '../components/bike-choice.svelte';
  import { tabsOf } from '../components/directions.presenter';
  import { summaryOf } from '../components/directions-summary.presenter';
  import { rentalOf } from '../components/rental-steps.presenter';
  import { othersOf } from '../components/route-choice.presenter';
  import { stepsOf } from '../components/route-steps.presenter';
  import { rentalWords, routeWords, trafficWords } from '../components/route-words.presenter';
  import { trafficOf } from '../components/traffic.presenter';
  import TripTimePill from '../components/trip-time.svelte';
  import RouteDetails from './route-details.slot.svelte';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly onMode: (mode: Mode) => void;
    readonly onBike: (bike: Bike) => void;
    readonly onKind: (kind: LineKind) => void;
    readonly onRoute: (rank: number) => void;
    readonly onTime: (when: TripTime | undefined) => void;
    readonly onStop: () => void;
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
    onBike,
    onKind,
    onRoute,
    onTime,
    onStop,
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

  const steps = $derived(stepsOf(shown, words, { locale, timeZone }));

  const rental = $derived(rentalOf(shown, rentalWords));

  const traffic = $derived(trafficOf(shown, trafficWords, { locale, timeZone }));

  const proposing = $derived(shown.kind === 'routed' && shown.proposals !== undefined);

  const labels: Readonly<Record<Label, () => string>> = {
    earliest: m.directions_label_earliest,
    fastest: m.directions_label_fastest,
    simplest: m.directions_label_simplest
  };

  const withoutRentalTexts: Readonly<Record<WithoutRental, () => string>> = {
    useless: m.directions_rental_useless,
    down: m.directions_rental_down,
    stop: m.directions_rental_stop
  };
</script>

<div class={['directions', { 'with-stop': shown.kind !== 'closed' && shown.trip.via !== undefined }]} aria-live="polite">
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
          {#if shown.kind === 'routed' && shown.mode === 'bike'}
            <BikeChoice bike={shown.bike} {onBike} />
          {/if}
          {#if shown.kind === 'routed' && shown.mode === 'transit'}
            {#await import('./transit-modes.slot.svelte') then { default: TransitModes }}
              <TransitModes chosen={shown.lineKinds} {onKind} />
            {/await}
          {/if}
          {#if summary !== undefined}
            <div class="summary">
              <p class="time">{summary.duration}</p>
              <p class="arrival">
                <span>{summary.arrival}</span>
                {#if summary.fastest}
                  <span class="fastest">{m.directions_fastest()}</span>
                {/if}
                {#if summary.label !== undefined}
                  <span class="fastest">{m.directions_summary_label({ nom: labels[summary.label]() })}</span>
                {/if}
              </p>
              {#if shown.mode === 'bike'}
                <p class="note">{m.directions_bike_note()}</p>
              {/if}
              {#if shown.kind === 'routed' && shown.mode === 'bike' && shown.withoutRental !== undefined}
                <p class="note">{withoutRentalTexts[shown.withoutRental]()}</p>
              {/if}
              {#if traffic !== undefined}
                <p class="note">{traffic}</p>
              {/if}
              {#if shown.trip.via === undefined}
                <button type="button" class="add-stop" aria-label={m.directions_add_stop_label()} onclick={onStop}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
                  {m.directions_add_stop()}
                </button>
              {/if}
              {#if others.length > 0 || steps.length > 0 || rental !== undefined || proposing}
                <div class="peek-end" data-sheet-actions></div>
              {/if}
            </div>
            {#if proposing}
              {#await import('./transit-proposals.slot.svelte') then { default: TransitProposals }}
                <TransitProposals directions={shown} clock={{ locale, timeZone, now: now() }} {onRoute} />
              {/await}
            {/if}
            <RouteDetails {others} {steps} {rental} {onRoute} />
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

  .with-stop {
    --top-bar-size: 8.25rem;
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
  .status,
  .note {
    font-size: var(--font-size-body);
    color: var(--text-muted);
  }

  .summary {
    position: relative;
  }

  .note {
    margin-block-start: var(--space-1);
  }

  .peek-end {
    position: absolute;
    inset-block-start: calc(100% + 4.625rem);
  }

  .fastest {
    font-weight: 600;
    color: var(--open);
  }

  .add-stop {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 2.75rem;
    padding: 0 var(--space-3);
    margin-block-start: var(--space-2);
    font: inherit;
    font-weight: 600;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 1px solid var(--line);
    border-radius: 999px;
  }

  .add-stop:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .add-stop svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
