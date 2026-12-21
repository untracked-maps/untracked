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
    text-align: center;
  }

  p {
    margin: 0;
  }

  .points {
    font-size: 2rem;
    font-weight: var(--font-weight-strong);
    line-height: var(--line-height-tight);
    color: var(--accent);
  }

  .kind {
    color: var(--open);
  }

  .reached {
    font-weight: var(--font-weight-strong);
  }

  progress {
    inline-size: 100%;
    max-inline-size: 16rem;
    block-size: 0.5rem;
    margin-block-start: var(--space-2);
    accent-color: var(--accent);
  }

  .badge,
  .missing {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
