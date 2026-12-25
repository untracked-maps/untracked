<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import type { Gain } from '../../domain/earn-points';
  import BadgeMark from '../components/badge-mark.svelte';
  import { thanksText, toldText } from '../components/badges.presenter';
  import { kindLine, missingText, plusText, reachedText } from '../components/points.presenter';

  type Props = {
    readonly gain: Gain | undefined;
    readonly closes?: string | undefined;
    readonly onBadges?: (() => void) | undefined;
  };

  const { gain, closes, onBadges }: Props = $props();
</script>

<div class="gain" role="status">
  {#if gain?.status === 'earned'}
    <p class="points">{plusText(gain.points)}</p>
    <p class="kind">{kindLine(gain)}</p>
    {#if gain.reached !== undefined}
      <p class="reached">{reachedText(gain.reached)}</p>
    {/if}
    {#if gain.progress !== undefined}
      <progress max="1" value={gain.progress.share} aria-label={m.points_progress()}></progress>
      <p class="missing">{missingText(gain.progress)}</p>
    {/if}
    {#if gain.badge?.status === 'progress'}
      <p class="badge">{toldText(gain.badge)}</p>
    {:else if gain.badge?.status === 'earned'}
      <BadgeMark badge={gain.badge.progress.badge} earned />
      <p class="reached">{toldText(gain.badge)}</p>
      <p>{thanksText(gain.badge.progress)}</p>
      {#if onBadges !== undefined}
        <button type="button" class="quiet-action" commandfor={closes} command="close" onclick={onBadges}>
          {m.badge_see()}
        </button>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .gain {
    display: grid;
    gap: var(--space-1);
    justify-items: center;
    margin-block: 0.25rem 0.5rem;
    font-size: var(--font-size-body);
    text-align: center;
  }

  p {
    margin: 0;
  }

  .points {
    font-size: 2rem;
    font-weight: 800;
    line-height: var(--line-height-tight);
    color: var(--accent);
  }

  .kind {
    font-size: 0.875rem;
    font-weight: var(--font-weight-strong);
    color: var(--open);
  }

  .reached {
    margin-block-start: 0.375rem;
    font-size: var(--font-size-lead);
    font-weight: var(--font-weight-bold);
  }

  progress {
    inline-size: 100%;
    block-size: 0.5rem;
    margin-block: 0.625rem 0.125rem;
    overflow: hidden;
    appearance: none;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.25rem;
  }

  progress::-webkit-progress-bar {
    background: var(--surface-sunken);
  }

  progress::-webkit-progress-value {
    background: var(--accent);
    border-radius: 0.25rem;
  }

  progress::-moz-progress-bar {
    background: var(--accent);
    border-radius: 0.25rem;
  }

  .missing,
  .badge {
    font-size: var(--font-size-meta);
  }

  .badge {
    box-sizing: border-box;
    inline-size: 100%;
    padding: 0.5rem 0.625rem;
    margin-block-start: 0.375rem;
    background: var(--surface-sunken);
    border-radius: 0.75rem;
  }
</style>
