<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import '#libraries/design/sheet-heading.css';
  import '#libraries/design/tokens.css';
  import type { Line } from './guidance.presenter';
  import { broughtInSight } from './step-in-sight';

  type Props = {
    readonly steps: readonly Line[];
    readonly closings: Observable<unknown>;
    readonly onHide: () => void;
  };

  const { steps, closings, onHide }: Props = $props();

  const hiddenOnceGone = (): (() => void) => (): void => onHide();

  const focusedOnClose = (list: HTMLElement): void => list.querySelector('button')?.focus();
</script>

<section
  class="list"
  aria-label={m.guidance_steps()}
  {@attach focusedOnClose}
  {@attach hiddenOnceGone}
  {@attach closedWhenAsked(closings, onHide)}
>
  <div class="sheet-heading">
    <h2>{m.directions_steps()}</h2>
    <CloseButton label={m.guidance_close_steps()} onclick={onHide} />
  </div>
  <ol class="steps">
    {#each steps as line, index (index)}
      <li
        class={line.progress}
        aria-current={line.progress === 'current' ? 'step' : undefined}
        {@attach line.progress === 'current' && broughtInSight}
      >
        <span class="instruction">
          <span>{line.instruction}</span>
          {#if line.detail !== undefined}
            <small>{line.detail}</small>
          {/if}
        </span>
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

<style>
  .list {
    --sheet-close-lift: 0;
    box-sizing: border-box;
    display: flex;
    flex-shrink: 1000;
    flex-direction: column;
    min-block-size: 0;
    max-block-size: calc(46dvh + 1.625rem);
    padding-block: 0.875rem 1.625rem;
    margin-block-end: -1.625rem;
    pointer-events: auto;
    background: var(--surface);
    border-radius: 1.375rem 1.375rem 0 0;
    box-shadow: var(--shadow-float);
  }

  ol {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .steps {
    min-block-size: 0;
    padding-inline: var(--sheet-gutter);
    overflow-y: auto;
  }

  li {
    display: flex;
    gap: var(--space-3);
    align-items: baseline;
    justify-content: space-between;
    padding-block: 0.75rem;
    font-size: 0.96875rem;
    line-height: 1.35;
    border-block-end: 1px solid var(--line);
  }

  .steps > li:last-child {
    font-weight: var(--font-weight-strong);
    border-block-end: 0;
  }

  .steps > .current {
    font-weight: var(--font-weight-bold);
    color: var(--accent);
  }

  .done {
    color: var(--text-muted);
  }

  .instruction {
    flex: 1;
    min-inline-size: 0;
  }

  small {
    display: block;
    margin-block-start: 2px;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-regular);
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
    font-weight: 400;
    color: var(--text);
  }

  .passed li {
    padding-block: var(--space-1);
    font-size: var(--font-size-small);
    border: 0;
  }

  .current .length {
    color: inherit;
  }

  @media (height < 27rem) {
    .list {
      max-block-size: none;
    }
  }
</style>
