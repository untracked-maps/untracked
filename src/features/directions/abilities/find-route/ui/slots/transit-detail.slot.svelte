<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import '../../../../ui/components/trip-colours.css';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import BoardAdvice from '../components/board-advice.svelte';
  import { departureWords, stepWords } from '../components/detail-words.presenter';
  import OtherDepartures from '../components/other-departures.svelte';
  import RideAlerts from '../components/ride-alerts.svelte';
  import StopsPassed from '../components/stops-passed.svelte';
  import { departureRowsOf } from '../components/transit-departures.presenter';
  import { transitStepsOf } from '../components/transit-steps.presenter';

  type Props = {
    readonly directions: Directions;
    readonly clock: { readonly locale: string; readonly timeZone: string; readonly now: Date };
    readonly onDeparture: (index: number) => void;
    readonly onStep: (step: number | undefined) => void;
  };

  const { directions, clock, onDeparture, onStep }: Props = $props();

  const steps = $derived(transitStepsOf(directions, stepWords, clock));

  const rows = $derived(departureRowsOf(directions, departureWords, clock));

  const painted =
    (background: string, color: string) =>
    (element: HTMLElement): void => {
      element.style.setProperty('background-color', background);
      element.style.setProperty('color', color);
    };
</script>

{#if steps.length > 0}
  <ol class="steps" aria-label={m.directions_detail()}>
    {#each steps as step, index (index)}
      <li class={['step', { framed: 'framed' in step && step.framed }]}>
        <div class="head">
          {#if step.kind === 'ride'}
            <span class="badge" aria-hidden="true" {@attach painted(step.badge.background, step.badge.color)}>
              {step.badge.text}
            </span>
          {:else}
            <span class={['pictogram', step.kind]} aria-hidden="true">
              {#if step.kind === 'walk'}
                <ModePictogram mode="walk" />
              {:else if step.kind === 'alight'}
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5v14M19 12H9m4-4-4 4 4 4" /></svg>
              {/if}
            </span>
          {/if}
          {#if step.kind === 'walk' || step.kind === 'ride'}
            <button
              type="button"
              class="title framing"
              aria-pressed={step.framed}
              onclick={(): void => onStep(step.framed ? undefined : step.leg)}
            >
              {step.text}
            </button>
          {:else}
            <span class="title">{step.text}</span>
          {/if}
          {#if 'time' in step}
            <span class="time">{step.time}</span>
          {/if}
        </div>
        {#if step.kind !== 'arrival'}
          <div class="under">
            {#if step.kind === 'stop'}
              <p class="sub">{step.detail}</p>
            {:else if step.kind !== 'ride' && step.advice !== ''}
              <p class="sub">{step.advice}</p>
            {/if}
            {#if step.kind === 'walk'}
              <p class="sub walked">
                <span>{step.distance}</span>
                <strong>{step.duration}</strong>
              </p>
            {/if}
            {#if step.kind === 'ride'}
              <RideAlerts alerts={step.alerts} more={step.more} />
              {#if step.first}
                <OtherDepartures {rows} {onDeparture} />
              {/if}
              {#if step.boarding !== undefined}
                <BoardAdvice boarding={step.boarding} colour={step.badge.background} />
              {/if}
              {#if step.passed.length === 0}
                <p class="sub">{step.stops}</p>
              {:else}
                <StopsPassed label={step.stops} passed={step.passed} colour={step.badge.background} />
              {/if}
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ol>
{/if}

<style>
  p {
    margin: 0;
  }

  .steps {
    display: grid;
    gap: var(--space-2);
    padding: 0;
    margin: var(--space-1) 0 0;
    list-style: none;
  }

  .step {
    position: relative;
    padding: 0.625rem var(--space-3) var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.875rem;
  }

  .step:last-child {
    padding-block-end: 0.625rem;
  }

  .framed {
    border-color: var(--accent);
    box-shadow: 0 0 0 1.5px var(--accent);
  }

  .step + .step::before {
    position: absolute;
    inset-block-start: -0.5625rem;
    inset-inline-start: 1.5625rem;
    inline-size: 3px;
    block-size: var(--space-2);
    content: "";
    background: var(--line);
    border-radius: 2px;
  }

  .head {
    display: flex;
    gap: 0.625rem;
    align-items: center;
    min-block-size: 2rem;
  }

  .badge,
  .pictogram {
    display: grid;
    flex: none;
    place-items: center;
    block-size: 1.875rem;
  }

  .badge {
    min-inline-size: 1.875rem;
    padding-inline: 0.375rem;
    font-size: 0.875rem;
    font-weight: 800;
    white-space: nowrap;
    border-radius: 0.9375rem;
  }

  .pictogram {
    inline-size: 1.875rem;
    color: var(--text);
    background: var(--surface-sunken);
    border-radius: 0.5rem;
  }

  .pictogram :global(svg) {
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .alight {
    color: rgb(255 255 255);
    background: rgb(46 125 79);
  }

  .stop::after {
    inline-size: 0.625rem;
    block-size: 0.625rem;
    content: "";
    border: 2.5px solid var(--text-muted);
    border-radius: 3px;
  }

  .arrival::after {
    inline-size: 0.75rem;
    block-size: 0.75rem;
    content: "";
    background: var(--destination);
    border-radius: 50%;
  }

  .title {
    flex: 1;
    min-inline-size: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.25;
  }

  .framing {
    min-block-size: 2.75rem;
    padding: 0.375rem 0;
    margin-block: -0.375rem;
    font-family: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .under {
    margin-inline-start: 2.5rem;
  }

  .time,
  .sub {
    font-size: var(--font-size-meta);
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .sub {
    margin-block-start: 0.375rem;
  }

  .walked {
    display: flex;
    gap: var(--space-2);
    justify-content: space-between;
  }

  .walked strong {
    font-weight: 600;
    color: var(--text);
  }
</style>
