<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import '#libraries/design/tokens.css';
  import type { Directions } from '../../domain/find-route';
  import type { Coordinates } from '../../domain/trip';
  import { guidanceViewOf, type Sign } from '../components/guidance.presenter';
  import { guidanceWords } from '../components/guidance-words.presenter';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly onFinish: () => void;
    readonly timeZone: string;
    readonly closings?: Observable<unknown>;
    readonly barClosable?: Closable;
    readonly onBarHeight?: (height: number) => void;
    readonly onFrame?: (points: readonly [Coordinates, Coordinates]) => void;
    readonly locale?: string;
  };

  const {
    directions,
    onFinish,
    timeZone,
    closings = NEVER,
    barClosable = NEVER_ASKED,
    onBarHeight,
    onFrame,
    locale = getLocale()
  }: Props = $props();

  const SWIPE_PIXELS = 24;

  const ANGLES: Readonly<Record<Sign, number>> = { depart: 0, left: -90, right: 90, stop: 0, arrival: 0 };

  const view = $derived(guidanceViewOf($directions, guidanceWords, { locale, timeZone }));

  const framed = $derived(view?.framed);

  $effect(() => {
    if (framed !== undefined) {
      onFrame?.(framed);
    }
  });

  const bar: { raised: boolean; swipedFrom: number | undefined } = $state({ raised: false, swipedFrom: undefined });

  const raise = (raised: boolean): void => {
    bar.raised = raised;
    barClosable.onToggle(raised);
  };

  const swiped = (event: PointerEvent): void => {
    const from = bar.swipedFrom;
    bar.swipedFrom = undefined;
    if (from !== undefined && Math.abs(event.clientY - from) >= SWIPE_PIXELS) {
      raise(event.clientY < from);
    }
  };

  const turned =
    (angle: number) =>
    (element: SVGPathElement): void => {
      element.style.setProperty('rotate', `${angle}deg`);
    };

  const PHONE = '(max-width: 699px) and (orientation: portrait), (max-width: 559px)';

  const heightTold = (element: HTMLElement): (() => void) => {
    const observer = new ResizeObserver(() => {
      element.style.setProperty('--sheet-height', `${element.offsetHeight}px`);
      onBarHeight?.(matchMedia(PHONE).matches ? element.offsetHeight : 0);
    });
    observer.observe(element);
    return (): void => {
      observer.disconnect();
      onBarHeight?.(0);
    };
  };
</script>

{#if view !== undefined}
  <section class="panel" aria-label={m.guidance_label()} {@attach closedWhenAsked(closings, onFinish)}>
    <div class="now">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="sign">
        {#if view.panel.sign === 'arrival' || view.panel.sign === 'stop'}
          <path class="marker" d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
          <circle class="hole" cx="12" cy="9.5" r="2.6" />
        {:else}
          <path class="arrow" {@attach turned(ANGLES[view.panel.sign])} d="M12 21V6M6.5 11.5 12 6l5.5 5.5" />
        {/if}
      </svg>
      <p>
        <strong class="distance">{view.panel.distance}</strong>
        <span class="instruction">{view.panel.instruction}</span>
      </p>
    </div>
    {#if view.panel.next !== undefined}
      <p class="next"><span class="then">{m.guidance_next()}</span> <span>{view.panel.next}</span></p>
    {/if}
  </section>
  <section
    class={['bar', { raised: bar.raised }]}
    aria-label={m.guidance_bar()}
    data-guiding
    data-sheet-open
    {@attach heightTold}
    {@attach closedWhenAsked(barClosable.closings, () => raise(false))}
    onpointerdown={(event): void => {
      bar.swipedFrom = event.clientY;
    }}
    onpointerup={swiped}
  >
    <button
      type="button"
      class="grip"
      aria-expanded={bar.raised}
      aria-label={m.guidance_bar()}
      onclick={(): void => raise(!bar.raised)}
    ></button>
    <p class="figures">
      <span><strong>{view.arrival}</strong> <span>{m.guidance_arrival_unit()}</span></span>
      <span><strong>{view.duration}</strong></span>
      <span><strong>{view.distance}</strong></span>
    </p>
    {#if bar.raised}
      <p class="simulated">{m.guidance_simulated()}</p>
      <button type="button" class="finish" onclick={onFinish}>{m.guidance_finish()}</button>
    {/if}
  </section>
{/if}

<style>
  .panel {
    box-sizing: border-box;
    inline-size: 100%;
    max-inline-size: 35rem;
    overflow: hidden;
    color: rgb(255 255 255);
    pointer-events: auto;
    background: rgb(31 32 35);
    border-radius: 1.5rem;
    box-shadow: var(--shadow-float);
  }

  .now {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3) var(--space-4);
  }

  p {
    margin: 0;
  }

  .now p {
    display: grid;
  }

  .sign {
    flex: none;
    inline-size: 3.375rem;
    block-size: 3.375rem;
  }

  .arrow {
    fill: none;
    stroke: currentcolor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
    transform-origin: center;
    transition: rotate 0.2s ease;
  }

  .marker {
    fill: currentcolor;
  }

  .hole {
    fill: rgb(31 32 35);
  }

  .distance {
    font-size: 2.5rem;
    line-height: 1.05;
  }

  .instruction {
    font-size: 1.3125rem;
    line-height: var(--line-height-tight);
  }

  .next {
    padding: var(--space-2) var(--space-4);
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 1rem;
    white-space: nowrap;
    background: rgb(43 45 49);
  }

  .then {
    font-weight: 700;
  }

  .bar {
    position: fixed;
    inset-block-end: 0;
    inset-inline: 0;
    z-index: 3;
    box-sizing: border-box;
    display: grid;
    gap: var(--space-3);
    padding: 0 var(--space-4) max(var(--space-4), env(safe-area-inset-bottom));
    color: var(--text);
    pointer-events: auto;
    touch-action: none;
    background: var(--surface);
    border-radius: 1.625rem 1.625rem 0 0;
    box-shadow: var(--shadow-float);
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .bar {
      inset-inline: max(var(--edge), env(safe-area-inset-left)) auto;
      inline-size: min(25rem, 58vw - 1rem);
    }
  }

  .grip {
    justify-self: center;
    inline-size: 4rem;
    block-size: 1.875rem;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .grip::before {
    display: block;
    inline-size: 2.25rem;
    block-size: 0.3125rem;
    margin: auto;
    content: "";
    background: var(--grip);
    border-radius: var(--radius-full);
  }

  .grip:focus-visible,
  .finish:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .figures {
    display: flex;
    justify-content: space-around;
    font-size: var(--font-size-body);
    color: var(--text-muted);
  }

  .figures strong {
    font-size: 1.625rem;
    color: var(--text);
  }

  .simulated {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .finish {
    min-block-size: 3.375rem;
    font: inherit;
    font-weight: 700;
    color: rgb(255 255 255);
    cursor: pointer;
    background: rgb(197 34 31);
    border: 0;
    border-radius: var(--radius-m);
  }
</style>
