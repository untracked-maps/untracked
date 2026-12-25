<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import BoardAdvice from '../components/board-advice.svelte';
  import { departureWords, stepWords } from '../components/detail-words.presenter';
  import { proposalWords } from '../components/proposal-words.presenter';
  import RideAlerts from '../components/ride-alerts.svelte';
  import { departureRowsOf } from '../components/transit-departures.presenter';
  import { transitStepsOf } from '../components/transit-steps.presenter';
  import { clockText } from '../components/trip-time.presenter';

  type Props = {
    readonly directions: Directions;
    readonly clock: { readonly locale: string; readonly timeZone: string; readonly now: Date };
    readonly onDeparture: (index: number) => void;
    readonly onStep: (step: number | undefined) => void;
  };

  const { directions, clock, onDeparture, onStep }: Props = $props();

  const steps = $derived(transitStepsOf(directions, stepWords, clock));

  const rows = $derived(departureRowsOf(directions, departureWords, clock));

  const route = $derived(directions.kind === 'routed' ? directions.routes.transit : undefined);

  const hourOf = (at: Date): string => clockText(at, clock.locale, clock.timeZone);

  const painted =
    (background: string, color: string) =>
    (element: HTMLElement): void => {
      element.style.setProperty('background-color', background);
      element.style.setProperty('color', color);
    };

  const lined =
    (colour: string) =>
    (element: HTMLElement): void => {
      element.style.setProperty('--line-colour', colour);
    };
</script>

{#if route !== undefined && steps.length > 0}
  <p class="span">{proposalWords.span(hourOf(route.departure), hourOf(route.arrival))}</p>
  <ol class="steps" aria-label={m.directions_detail()}>
    {#each steps as step, index (index)}
      <li class={['step', step.kind]}>
        {#if step.kind === 'ride'}
          <span class="pictogram line" aria-hidden="true" {@attach painted(step.badge.background, step.badge.color)}>
            {step.badge.text}
          </span>
        {:else if step.kind === 'walk'}
          <span class="pictogram"><ModePictogram mode="walk" /></span>
        {:else}
          <span class="pictogram mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              {#if step.kind === 'arrival'}
                <path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zm0-8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
              {:else}
                <path d="M7 12h10M13 8l4 4-4 4" />
              {/if}
            </svg>
          </span>
        {/if}
        <div class="body">
          <p class="title">
            {#if step.kind === 'walk' || step.kind === 'ride'}
              <button
                type="button"
                class="framing"
                aria-pressed={step.framed}
                onclick={(): void => onStep(step.framed ? undefined : step.leg)}
              >
                {step.text}
              </button>
            {:else}
              <span>{step.text}</span>
            {/if}
            {#if 'time' in step}
              <span class="time">{step.time}</span>
            {/if}
          </p>
          {#if 'detail' in step && step.detail !== ''}
            <p class="detail">{step.detail}</p>
          {/if}
          {#if 'advice' in step && step.advice !== ''}
            <p class="detail">{step.advice}</p>
          {/if}
          {#if step.kind === 'ride'}
            <RideAlerts alerts={step.alerts} more={step.more} />
            {#if step.boarding !== undefined}
              <BoardAdvice boarding={step.boarding} colour={step.badge.background} />
            {/if}
            {#if step.passed.length === 0}
              <p class="detail">{step.stops}</p>
            {:else}
              <details>
                <summary>{step.stops}</summary>
                <ol class="passed" aria-label={m.directions_stops_passed()} {@attach lined(step.badge.background)}>
                  {#each step.passed as stop (stop.name)}
                    <li>
                      <span class={{ closed: stop.closed !== '' }}>{stop.name}</span>
                      <span class="time">{stop.closed === '' ? stop.time : stop.closed}</span>
                    </li>
                  {/each}
                </ol>
              </details>
            {/if}
            {#if step.first}
              <details>
                <summary>{m.directions_other_departures()}</summary>
                {#if rows.length > 1}
                  <ul class="departures">
                    {#each rows as row (row.index)}
                      <li>
                        <button type="button" aria-pressed={row.chosen} onclick={(): void => onDeparture(row.index)}>
                          <span class="time">{row.time}</span>
                          {#if row.towards !== ''}
                            <span>{row.towards}</span>
                          {/if}
                          {#if row.leaves !== ''}
                            <span class="leaves">{row.leaves}</span>
                          {/if}
                          {#if row.chosen}
                            <span class="chosen">{m.directions_departure_chosen()}</span>
                          {/if}
                        </button>
                      </li>
                    {/each}
                  </ul>
                {:else}
                  <p class="detail">{m.directions_no_other_departure()}</p>
                {/if}
              </details>
            {/if}
          {/if}
        </div>
      </li>
    {/each}
  </ol>
{/if}

<style>
  p {
    margin: 0;
  }

  .span {
    margin-block-start: var(--space-3);
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .steps {
    display: grid;
    gap: var(--space-2);
    padding: 0;
    margin: var(--space-2) 0 0;
    list-style: none;
  }

  .step {
    position: relative;
    display: flex;
    gap: var(--space-3);
    align-items: flex-start;
    padding: var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.875rem;
  }

  .step + .step::before {
    position: absolute;
    inset-block-start: calc(-1 * var(--space-2) - 1px);
    inset-inline-start: calc(var(--space-3) + 0.875rem);
    block-size: var(--space-2);
    content: "";
    border-inline-start: 2px solid var(--line);
  }

  .pictogram {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 1.875rem;
    block-size: 1.875rem;
    color: var(--text-muted);
    background: var(--surface-sunken);
    border-radius: 0.375rem;
  }

  .line {
    inline-size: auto;
    min-inline-size: 1.875rem;
    padding-inline: var(--space-1);
    font-size: var(--font-size-small);
    font-weight: 700;
    white-space: nowrap;
    border-radius: 999px;
  }

  .mark {
    color: var(--surface);
  }

  .mark svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .arrival .mark svg {
    fill: currentcolor;
    fill-rule: evenodd;
    stroke: none;
  }

  .stop .mark {
    background: var(--text-muted);
  }

  .alight .mark {
    background: var(--open);
  }

  .arrival .mark {
    background: var(--text);
  }

  .body {
    display: grid;
    flex: 1;
    gap: var(--space-1);
    min-inline-size: 0;
  }

  .title {
    display: flex;
    gap: var(--space-2);
    justify-content: space-between;
    font-size: 1rem;
    font-weight: 700;
  }

  .framing {
    min-block-size: 2.75rem;
    padding-block: 0.6875rem;
    padding-inline: 0;
    margin-block: -0.6875rem;
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .framing[aria-pressed="true"] {
    color: var(--accent);
  }

  .framing:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .time,
  .detail,
  .leaves {
    font-size: var(--font-size-small);
    font-weight: 400;
    color: var(--text-muted);
  }

  summary {
    min-block-size: 2.75rem;
    font-size: var(--font-size-small);
    line-height: 2.75rem;
    color: var(--accent);
    cursor: pointer;
  }

  .passed {
    --line-colour: var(--line);

    padding-inline-start: var(--space-3);
    margin: 0;
    list-style: none;
    border-inline-start: 3px solid var(--line-colour);
  }

  .closed {
    text-decoration: line-through;
  }

  .passed li {
    display: flex;
    justify-content: space-between;
    padding-block: var(--space-1);
    font-size: var(--font-size-small);
  }

  .departures {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .departures button {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: 0 var(--space-2);
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-start: 1px solid var(--line);
  }

  .departures button:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .chosen {
    margin-inline-start: auto;
    font-size: var(--font-size-small);
    font-weight: 700;
    color: var(--accent);
  }
</style>
