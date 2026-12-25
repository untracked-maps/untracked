<script lang="ts">
  import { NEVER, type Observable, of } from 'rxjs';
  import { onMount } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import RaisableBar from '#libraries/design/raisable-bar.svelte';
  import '#libraries/design/tokens.css';
  import type { Directions } from '../../domain/find-route';
  import { type Follow, guidanceViewOf } from '../components/guidance.presenter';
  import GuidancePanel from '../components/guidance-panel.svelte';
  import GuidanceSteps from '../components/guidance-steps.svelte';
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

  const opened: { bar: boolean; steps: boolean } = $state({ bar: false, steps: false });

  const tell = (change: Partial<typeof opened>): void => {
    Object.assign(opened, change);
    barClosable.onToggle(opened.bar || opened.steps);
  };

  const hideSteps = (): void => tell({ steps: false });

  const raisable: Closable = $derived({
    onToggle: (up: boolean): void => tell({ bar: up }),
    closings: barClosable.closings
  });

  onMount(() => document.querySelector<HTMLElement>('[data-guiding] .passes button:last-child')?.focus());

  $effect(() => {
    if (follow !== undefined) {
      onFollow?.(follow);
    }
  });
</script>

{#if view !== undefined}
  {#snippet list()}
    <GuidanceSteps steps={view.steps} closings={barClosable.closings} onHide={hideSteps} />
  {/snippet}
  <GuidancePanel {view} {closings} {onFinish} {onPass} {onReroute} {voice} {onVoice} />
  <RaisableBar
    label={m.guidance_bar()}
    closable={raisable}
    open={view.arrived}
    above={opened.steps ? list : undefined}
    onHeight={onBarHeight}
  >
    {#if $drifted && !opened.steps}
      <button type="button" class="recentre" onclick={onRecentre}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4 19 20l-7-4-7 4z" /></svg>
        <span>{m.guidance_recentre()}</span>
      </button>
    {/if}
    <p class="figures">
      {#if view.arrived}
        {@render figure({ value: m.guidance_reached(), unit: view.panel.instruction })}
      {:else}
        {@render figure({ value: view.arrival, unit: m.guidance_arrival_unit() })}
        {@render figure(view.duration)}
        {@render figure(view.distance)}
      {/if}
    </p>
    {#snippet raised(lower: () => void)}
      <button
        type="button"
        class="row"
        aria-expanded={opened.steps}
        onclick={(): void => {
          tell({ steps: !opened.steps });
          lower();
        }}
      >
        <LineIcon drawing="steps" />
        <span>{m.guidance_steps()}</span>
      </button>
      {#if view.leavable}
        <button type="button" class="row" onclick={(): void => onDeviate?.()}>
          <LineIcon drawing="warning" />
          <span>{m.guidance_deviate()}</span>
        </button>
      {/if}
      {#if view.mode !== 'transit' && view.rented}
        <p class="rental">{m.guidance_rental()}</p>
      {/if}
      <button type="button" class="finish" onclick={onFinish}>{m.guidance_finish()}</button>
    {/snippet}
  </RaisableBar>
{/if}

{#snippet figure({ value, unit }: { readonly value: string; readonly unit: string })}
  <span><strong>{value}</strong> <span class="unit">{unit}</span></span>
{/snippet}

<style>
  p {
    margin: 0;
  }

  .figures {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-items: center;
    white-space: nowrap;
  }

  .figures > span {
    display: grid;
    gap: 1px;
    justify-items: center;
  }

  .figures > :only-child {
    grid-column: 1 / -1;
    max-inline-size: 100%;
  }

  .figures strong {
    font-size: 1.625rem;
    font-weight: var(--font-weight-bold);
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    letter-spacing: -0.01em;
  }

  .unit {
    max-inline-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.875rem;
    font-weight: var(--font-weight-medium);
    line-height: 1.2;
    color: var(--text-muted);
  }

  .row {
    display: flex;
    flex: none;
    gap: 0.75rem;
    align-items: center;
    min-block-size: 3.125rem;
    padding: 0 2px;
    font: inherit;
    font-size: 1rem;
    font-weight: var(--font-weight-medium);
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-start: 1px solid var(--line);
  }

  .rental {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .recentre {
    position: absolute;
    inset-block-end: calc(100% + 1.4375rem);
    inset-inline-start: 50%;
    display: flex;
    gap: 0.5rem;
    align-items: center;
    block-size: 2.75rem;
    padding-inline: 1.125rem;
    font: inherit;
    font-size: 1rem;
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
    inline-size: 1rem;
    block-size: 1rem;
    fill: currentcolor;
  }

  .finish {
    flex: none;
    block-size: 3.375rem;
    margin-block-start: 0.75rem;
    font: inherit;
    font-size: 1.125rem;
    font-weight: 700;
    color: rgb(255 255 255);
    cursor: pointer;
    background: rgb(197 34 31);
    border: 0;
    border-radius: var(--radius-m);
  }

  @media (height < 27rem), (width < 22.5rem) {
    .figures strong {
      font-size: 1.25rem;
    }
  }

  @media (height < 27rem) and (width >= 560px) and (orientation: landscape) {
    .recentre {
      position: fixed;
      inset-block: max(var(--edge), env(safe-area-inset-top)) auto;
      inset-inline-start: calc(max(var(--edge), env(safe-area-inset-left)) + min(25rem, 58vw - 1rem) + var(--space-4));
      translate: none;
    }
  }
</style>
