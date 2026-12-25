<script lang="ts">
  import { distinctUntilChanged, filter, map, NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import Tabs from '#libraries/design/tabs.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/tokens.css';
  import type { Bike } from '../../../../domain/bike';
  import type { Mode } from '../../../../domain/mode';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import type { LineKind } from '../../domain/itinerary';
  import type { WithoutRental } from '../../domain/route-choice';
  import type { TripTime } from '../../domain/trip';
  import BikeChoice from '../components/bike-choice.svelte';
  import { sheetSubjectOf, tabsOf, walkingTimeOf } from '../components/directions.presenter';
  import { summaryOf } from '../components/directions-summary.presenter';
  import { type FocusAsked, focusedOn } from '../components/focus-asked';
  import { proposalWords } from '../components/proposal-words.presenter';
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
    readonly onDetail: (rank: number | undefined) => void;
    readonly onDeparture: (index: number) => void;
    readonly onStep: (step: number | undefined) => void;
    readonly onTime: (when: TripTime | undefined) => void;
    readonly onStop: () => void;
    readonly onRetry: (mode: Mode) => void;
    readonly onGo: () => void;
    readonly timeZone: string;
    readonly now: () => Date;
    readonly timeClosable?: Closable;
    readonly detailClosable?: Closable;
    readonly onClose: () => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly focusings?: Observable<FocusAsked>;
    readonly locale?: string;
  };

  const {
    directions,
    onMode,
    onBike,
    onKind,
    onRoute,
    onDetail,
    onDeparture,
    onStep,
    onTime,
    onStop,
    onRetry,
    onGo,
    timeZone,
    now,
    timeClosable,
    detailClosable = NEVER_ASKED,
    onClose,
    onSheetHeight,
    closings = NEVER,
    focusings = NEVER,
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
      detail: duration ?? m.directions_duration_pending(),
      hint: shown.kind === 'routed' && shown.unrouted?.[mode] === 'useless' ? m.directions_transit_useless_tab() : undefined
    }))
  );

  const summary = $derived(summaryOf(shown, words, locale, timeZone));

  const others = $derived(othersOf(shown, words, locale));

  const steps = $derived(stepsOf(shown, words, { locale, timeZone }));

  const rental = $derived(rentalOf(shown, rentalWords));

  const traffic = $derived(trafficOf(shown, trafficWords, { locale, timeZone }));

  const proposing = $derived(shown.kind === 'routed' && shown.proposals !== undefined);

  const detailed = $derived(shown.kind === 'routed' && shown.detail === true);

  const framed = $derived(shown.kind === 'routed' && shown.step !== undefined);

  const stepOf = (each: Directions): number | undefined => (each.kind === 'routed' ? each.step : undefined);

  const stepsFramed = $derived(
    directions.pipe(
      map(stepOf),
      distinctUntilChanged(),
      filter((step) => step !== undefined)
    )
  );

  const wholeTripFramed = (): void => {
    if (framed) {
      onStep(undefined);
    }
  };

  const backToProposals = (): void => onDetail(undefined);

  const toldWhileOpen = (): (() => void) => {
    detailClosable.onToggle(true);
    return (): void => detailClosable.onToggle(false);
  };

  const noneTexts: Readonly<Record<Mode, () => string>> = {
    walk: m.directions_none_walk,
    bike: m.directions_none_bike,
    transit: m.directions_none_transit,
    car: m.directions_none_car
  };

  const unrouted = $derived(shown.kind === 'routed' ? shown.unrouted?.[shown.mode] : undefined);

  const withoutRentalTexts: Readonly<Record<WithoutRental, () => string>> = {
    useless: m.directions_rental_useless,
    down: m.directions_rental_down,
    stop: m.directions_rental_stop
  };
</script>

<div
  class={['directions', { 'with-stop': shown.kind !== 'closed' && shown.trip.via !== undefined, framed }]}
  aria-live="polite"
>
  {#if shown.kind !== 'closed'}
    <BottomSheet
      subject={sheetSubjectOf(shown.trip, detailed)}
      lowerings={stepsFramed}
      opening="peek"
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      onHeight={onSheetHeight}
      onRaised={wholeTripFramed}
    >
      <section aria-label={m.directions_sheet()} data-directing {@attach closedWhenAsked(closings, onClose)}>
        <Tabs label={m.directions_modes()} {tabs} selected={shown.mode} onSelect={onMode}>
          {#snippet pictogram(mode: Mode)}
            <ModePictogram {mode} />
          {/snippet}
          <div data-sheet-strip></div>
          {#if framed}
            <div data-sheet-actions></div>
          {/if}
          <TripTimePill when={shown.trip.when} {now} {locale} {timeZone} {onTime} closable={timeClosable} />
          {#if shown.kind === 'routed' && shown.mode === 'bike'}
            <BikeChoice bike={shown.bike} {onBike} />
          {/if}
          {#if shown.kind === 'routed' && shown.mode === 'transit'}
            {#await whenOnline(() => import('./transit-modes.slot.svelte')) then { default: TransitModes }}
              <TransitModes chosen={shown.lineKinds} {onKind} />
            {/await}
          {/if}
          {#if summary !== undefined}
            {#if detailed}
              <button
                type="button"
                class="back"
                aria-label={m.directions_back_to_proposals()}
                onclick={backToProposals}
                {@attach toldWhileOpen}
                {@attach closedWhenAsked(detailClosable.closings, backToProposals)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
            {/if}
            <div class="summary">
              <p class="time">{summary.duration}</p>
              <p class="arrival">
                <span>{summary.arrival}</span>
                {#if summary.price !== ''}
                  <span>{m.directions_summary_price({ prix: summary.price })}</span>
                {/if}
                {#if summary.fastest}
                  <span class="fastest">{m.directions_fastest()}</span>
                {/if}
                {#if summary.label !== undefined}
                  <span class="fastest">{m.directions_summary_label({ nom: proposalWords.labels[summary.label]() })}</span>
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
              <div class="actions">
                {#if shown.kind === 'routed' && shown.guidance?.kind === 'missed'}
                  <p class="gone" role="status">{m.directions_departure_gone()}</p>
                  <button type="button" class="go" onclick={(): void => onTime(undefined)} {@attach focusedOn(focusings, 'go')}>
                    {m.directions_refresh()}
                  </button>
                {:else if shown.kind === 'routed' && shown.guidance !== undefined}
                  <button type="button" class="go" onclick={onGo} {@attach focusedOn(focusings, 'go')}>
                    {m.directions_go()}
                  </button>
                {/if}
                {#if shown.trip.via === undefined}
                  <button
                    type="button"
                    class="add-stop"
                    aria-label={m.directions_add_stop_label()}
                    onclick={onStop}
                    {@attach focusedOn(focusings, 'via')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
                    {m.directions_add_stop()}
                  </button>
                {/if}
              </div>
              {#if !framed && (others.length > 0 || steps.length > 0 || rental !== undefined || proposing)}
                <div class="peek-end" data-sheet-actions></div>
              {/if}
            </div>
            {#if detailed}
              {#await whenOnline(() => import('./transit-detail.slot.svelte')) then { default: TransitDetail }}
                <TransitDetail directions={shown} clock={{ locale, timeZone, now: now() }} {onDeparture} {onStep} />
              {/await}
            {:else if proposing}
              {#await whenOnline(() => import('./transit-proposals.slot.svelte')) then { default: TransitProposals }}
                <TransitProposals directions={shown} clock={{ locale, timeZone, now: now() }} onRoute={onDetail} />
              {/await}
            {/if}
            <RouteDetails {others} {steps} {rental} {onRoute} />
          {:else if unrouted !== undefined}
            <div class="summary">
              {#if unrouted === 'none'}
                <p class="status">{noneTexts[shown.mode]()}</p>
              {:else if unrouted === 'useless'}
                <p class="status">
                  {m.directions_transit_useless({ temps: walkingTimeOf(shown, words) })}
                </p>
                <button type="button" class="retry" onclick={(): void => onMode('walk')}>{m.directions_walk_route()}</button>
              {:else}
                <p class="status">{m.directions_down()}</p>
                <button type="button" class="retry" onclick={(): void => onRetry(shown.mode)}>{m.directions_retry()}</button>
              {/if}
              <div class="peek-end" data-sheet-actions></div>
            </div>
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

  @media (max-width: 699px) and (orientation: portrait), (max-width: 559px) {
    .framed .summary {
      display: none;
    }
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

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    section {
      padding-block-start: 1.125rem;
    }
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

  .back {
    display: inline-grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    margin-inline-start: calc(-1 * var(--space-2));
    color: var(--text);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .back:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .back svg {
    inline-size: 1.5rem;
    block-size: 1.5rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }

  .gone {
    flex-basis: 100%;
    margin: var(--space-2) 0 0;
    font-weight: 700;
  }

  .actions:empty {
    display: none;
  }

  .go {
    flex: 1;
    min-block-size: 2.75rem;
    margin-block-start: var(--space-2);
    font: inherit;
    font-weight: 700;
    color: rgb(255 255 255);
    cursor: pointer;
    background: rgb(24 132 61);
    border: 0;
    border-radius: var(--radius-full);
  }

  .go:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .add-stop,
  .retry {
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

  .add-stop:focus-visible,
  .retry:focus-visible {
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
