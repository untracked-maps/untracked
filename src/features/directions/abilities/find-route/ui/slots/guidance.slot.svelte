<script lang="ts">
  import { NEVER, type Observable, of } from 'rxjs';
  import { onMount } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import RaisableBar from '#libraries/design/raisable-bar.svelte';
  import '#libraries/design/tokens.css';
  import type { Directions } from '../../domain/find-route';
  import { type Follow, guidanceViewOf } from '../components/guidance.presenter';
  import GuidancePasses from '../components/guidance-passes.svelte';
  import GuidanceSign from '../components/guidance-sign.svelte';
  import GuidanceVoice from '../components/guidance-voice.svelte';
  import { guidanceWords } from '../components/guidance-words.presenter';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly onFinish: () => void;
    readonly onPass: (step: number) => void;
    readonly onDeviate?: () => void;
    readonly onReroute?: () => void;
    readonly timeZone: string;
    readonly closings?: Observable<unknown>;
    readonly barClosable?: Closable;
    readonly onBarHeight?: (height: number) => void;
    readonly onFollow?: (follow: Follow) => void;
    readonly drifted?: Observable<boolean>;
    readonly onRecentre: () => void;
    readonly locale?: string;
    readonly voice?: Observable<'none' | 'on' | 'off' | undefined>;
    readonly onVoice?: (on: boolean) => void;
  };

  const {
    directions,
    onFinish,
    onPass,
    onDeviate,
    onReroute,
    timeZone,
    closings = NEVER,
    barClosable = NEVER_ASKED,
    onBarHeight,
    onFollow,
    drifted = of(false),
    onRecentre,
    locale = getLocale(),
    voice = of(undefined),
    onVoice
  }: Props = $props();

  const view = $derived(guidanceViewOf($directions, guidanceWords, { locale, timeZone }));

  const follow = $derived(view?.follow);

  onMount(() => document.querySelector<HTMLElement>('[data-guiding] .passes button:last-child')?.focus());

  $effect(() => {
    if (follow !== undefined) {
      onFollow?.(follow);
    }
  });
</script>

{#if view !== undefined}
  <section class="panel" aria-label={m.guidance_label()} data-guiding {@attach closedWhenAsked(closings, onFinish)}>
    <div class="now">
      <GuidanceSign sign={view.panel.sign} badge={view.panel.badge} />
      <p aria-live="polite">
        <strong class="distance">{view.panel.distance}</strong>
        <span class="instruction">{view.panel.instruction}</span>
        {#if view.panel.detail !== undefined}
          <span class="detail">{view.panel.detail}</span>
        {/if}
        {#if view.panel.alert !== undefined}
          <span class="alert">{view.panel.alert.title}</span>
        {/if}
      </p>
      <GuidanceVoice {voice} {onVoice} />
    </div>
    {#if view.panel.next !== undefined}
      <p class="next"><span class="then">{m.guidance_next()}</span> <span>{view.panel.next}</span></p>
    {/if}
    <GuidancePasses
      current={view.current}
      first={view.first}
      last={view.last}
      arrived={view.arrived}
      off={view.off}
      rerouting={view.rerouting}
      walking={view.walking}
      mode={view.mode}
      {onPass}
      onReroute={(): void => onReroute?.()}
    />
  </section>
  <RaisableBar label={m.guidance_bar()} closable={barClosable} onHeight={onBarHeight}>
    {#if $drifted}
      <button type="button" class="recentre" onclick={onRecentre}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4 19 20l-7-4-7 4z" /></svg>
        <span>{m.guidance_recentre()}</span>
      </button>
    {/if}
    <p class="figures">
      <span><strong>{view.arrival}</strong> <span>{m.guidance_arrival_unit()}</span></span>
      <span><strong>{view.duration}</strong></span>
      <span><strong>{view.distance}</strong></span>
    </p>
    {#snippet raised()}
      <section class="steps" aria-labelledby="guidance-steps">
        <h2 id="guidance-steps">{m.guidance_steps()}</h2>
        <ol>
          {#each view.steps as line, index (index)}
            <li class={line.progress} aria-current={line.progress === 'current' ? 'step' : undefined}>
              <span>{line.instruction}</span>
              <span class="length">{line.distance}</span>
              {#if line.stops !== undefined && line.stops.length > 0}
                <ol class="passed" aria-label={m.directions_stops_passed()}>
                  {#each line.stops as stop (stop)}
                    <li>{stop}</li>
                  {/each}
                </ol>
              {/if}
            </li>
          {/each}
        </ol>
      </section>
      {#if view.mode !== 'transit' && view.rented}
        <p class="rental">{m.guidance_rental()}</p>
      {/if}
      {#if view.leavable}
        <button type="button" class="deviate" onclick={(): void => onDeviate?.()}>{m.guidance_deviate()}</button>
      {/if}
      <button type="button" class="finish" onclick={onFinish}>{m.guidance_finish()}</button>
    {/snippet}
  </RaisableBar>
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
    flex: 1;
  }

  .distance {
    font-size: 2.5rem;
    line-height: 1.05;
  }

  .instruction {
    font-size: 1.3125rem;
    line-height: var(--line-height-tight);
  }

  .detail,
  .alert {
    font-size: 1rem;
    color: rgb(214 216 221);
  }

  .alert {
    font-weight: 700;
    color: rgb(255 196 87);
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

  .recentre:focus-visible,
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

  .steps {
    max-block-size: 40dvh;
    overflow-y: auto;
  }

  h2 {
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-body);
  }

  ol {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: var(--space-3);
    justify-content: space-between;
    padding-block: var(--space-2);
    border-block-end: 1px solid var(--line);
  }

  .current {
    font-weight: 700;
    color: var(--accent);
  }

  .done {
    color: var(--text-muted);
  }

  .length {
    flex: none;
    color: var(--text-muted);
  }

  li:has(.passed) {
    flex-wrap: wrap;
  }

  .passed {
    flex-basis: 100%;
    padding-inline-start: var(--space-4);
    font-size: var(--font-size-small);
    font-weight: 400;
    color: var(--text);
  }

  .passed li {
    padding-block: var(--space-1);
    border: 0;
  }

  .current .length {
    color: inherit;
  }

  .rental {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .recentre {
    position: absolute;
    inset-block-end: calc(100% + var(--space-2));
    inset-inline-start: 50%;
    display: flex;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 2.75rem;
    padding-inline: var(--space-4);
    font: inherit;
    font-weight: 700;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-float);
    translate: -50% 0;
  }

  .recentre svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: currentcolor;
  }

  .deviate {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .deviate:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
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
