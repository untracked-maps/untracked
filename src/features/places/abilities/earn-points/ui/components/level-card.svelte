<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Contributions } from '../../domain/my-contributions';
  import { colourOf } from '../../domain/position-colour';
  import { levelOfText, pointsUnit, stillText } from './contributions.presenter';
  import LighthouseMark from './lighthouse-mark.svelte';
  import { levelName } from './points.presenter';

  type Props = {
    readonly contributions: Contributions;
  };

  const { contributions }: Props = $props();

  const { level, total, progress } = $derived(contributions);
</script>

<div class="card">
  <div class="top">
    <span class="medallion"><LighthouseMark colour={level === undefined ? 'classic' : colourOf(level)} /></span>
    <div>
      <p class="name">{level === undefined ? m.contributions_no_level() : levelName(level)}</p>
      <p class="rank">{level === undefined ? m.contributions_first() : levelOfText(level)}</p>
    </div>
    <p class="points"><b>{total}</b> <span>{pointsUnit(total)}</span></p>
  </div>
  {#if progress !== undefined}
    <progress max="1" value={progress.share} aria-label={m.points_progress()}></progress>
    <p class="still">{stillText(progress)}</p>
  {/if}
</div>

<style>
  .card {
    padding: 1.125rem;
    line-height: 1.25;
    background: var(--surface-sunken);
    border-radius: 1.25rem;
  }

  .top {
    display: flex;
    gap: 0.875rem;
    align-items: center;
  }

  p {
    margin: 0;
  }

  .medallion {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 4.375rem;
    block-size: 3.5rem;
    background: var(--surface);
    border-radius: 1.125rem;
  }

  .name {
    font-size: 1.375rem;
    font-weight: var(--font-weight-bold);
  }

  .rank {
    margin-block-start: 0.125rem;
    font-size: 0.875rem;
  }

  .points {
    flex: none;
    margin-inline-start: auto;
    text-align: end;
  }

  b {
    display: block;
    font-size: 1.625rem;
    line-height: 1;
    color: var(--accent);
  }

  .points span {
    font-size: var(--font-size-small);
  }

  progress {
    display: block;
    inline-size: 100%;
    block-size: 0.5rem;
    margin-block: 1rem 0.375rem;
    overflow: hidden;
    appearance: none;
    background: var(--surface);
    border: 0;
    border-radius: 0.25rem;
  }

  progress::-webkit-progress-bar {
    background: var(--surface);
  }

  progress::-webkit-progress-value {
    background: var(--accent);
  }

  progress::-moz-progress-bar {
    background: var(--accent);
  }

  .still {
    font-size: var(--font-size-meta);
  }
</style>
