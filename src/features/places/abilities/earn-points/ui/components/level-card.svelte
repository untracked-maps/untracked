<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Contributions } from '../../domain/my-contributions';
  import { colourOf } from '../../domain/position-colour';
  import { levelOfText, pointsText, stillText } from './contributions.presenter';
  import { levelName } from './points.presenter';

  type Props = {
    readonly contributions: Contributions;
  };

  const { contributions }: Props = $props();

  const { level, total, progress } = $derived(contributions);
</script>

<div class="card">
  <span
    class="medallion"
    style:background={level === undefined ? 'var(--surface-sunken)' : `var(--position-${colourOf(level)})`}
    aria-hidden="true"
  ></span>
  <p class="name">{level === undefined ? m.contributions_no_level() : levelName(level)}</p>
  {#if level !== undefined}
    <p class="rank">{levelOfText(level)}</p>
  {/if}
  <p class="points">{pointsText(total)}</p>
  {#if progress !== undefined}
    <progress max="1" value={progress.share} aria-label={m.points_progress()}></progress>
    <p class="still">{level === undefined ? m.contributions_first() : stillText(progress)}</p>
  {/if}
</div>

<style>
  .card {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: var(--space-3);
    align-items: center;
    padding: var(--space-3);
    background: var(--surface-sunken);
    border-radius: var(--radius-s);
  }

  p {
    grid-column: 2;
    margin: 0;
  }

  .medallion {
    grid-row: span 3;
    inline-size: 3.5rem;
    block-size: 3.5rem;
    border: 4px solid white;
    border-radius: 50%;
    box-shadow: var(--shadow-chip);
  }

  .name {
    font-size: 1.375rem;
    font-weight: var(--font-weight-strong);
  }

  .rank,
  .still {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .points {
    font-size: 1.5rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }

  progress {
    grid-column: 1 / -1;
    inline-size: 100%;
    block-size: 0.5rem;
    margin-block-start: var(--space-2);
    accent-color: var(--accent);
  }

  .still {
    grid-column: 1 / -1;
  }
</style>
