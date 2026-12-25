<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Directions } from '../../domain/find-route';
  import { proposalWords } from '../components/proposal-words.presenter';
  import { type Clock, proposalsOf } from '../components/transit-proposals.presenter';

  type Props = {
    readonly directions: Directions;
    readonly clock: Clock;
    readonly onRoute: (rank: number) => void;
  };

  const { directions, clock, onRoute }: Props = $props();

  const proposals = $derived(proposalsOf(directions, proposalWords, clock));

  const priced = $derived(proposals.some(({ price }) => price !== ''));

  const painted =
    (background: string, color: string) =>
    (element: HTMLElement): void => {
      element.style.setProperty('background-color', background);
      element.style.setProperty('color', color);
    };
</script>

<ul class="proposals" aria-label={m.directions_proposals()}>
  {#each proposals as proposal (proposal.rank)}
    <li class={{ chosen: proposal.chosen }}>
      <button
        type="button"
        aria-pressed={proposal.chosen}
        aria-describedby={proposal.warning === ''
          ? `proposal-${proposal.rank}`
          : `proposal-${proposal.rank} proposal-warning-${proposal.rank}`}
        onclick={(): void => onRoute(proposal.rank)}
      >
        {#if proposal.badge !== ''}
          <span class="badge" aria-hidden="true">{proposal.badge}</span>
        {/if}
        <span class="lines" aria-hidden="true">
          <span class="chain">
            {#each proposal.chain as link, index (index)}
              {#if index > 0}
                <span class="then"></span>
              {/if}
              {#if link.kind === 'walk'}
                <ModePictogram mode="walk" />
              {:else}
                <span class="marked">
                  <span class="line" {@attach painted(link.background, link.color)}>{link.text}</span>
                  {#if link.alert !== undefined}
                    <span class={['alert', link.alert]}></span>
                  {/if}
                </span>
              {/if}
            {/each}
          </span>
          {#if proposal.price !== ''}
            <span class="price">{proposal.price}</span>
          {/if}
        </span>
        <span class="visually-hidden">{proposal.label}</span>
        <span class="duration" aria-hidden="true">{proposal.duration}</span>
        <span class="times" aria-hidden="true">{proposal.times}</span>
      </button>
      <p class="departures" id={`proposal-${proposal.rank}`}>{proposal.departures}</p>
      {#if proposal.warning !== ''}
        <p class="warning" id={`proposal-warning-${proposal.rank}`}>{proposal.warning}</p>
      {/if}
    </li>
  {/each}
</ul>
{#if priced}
  <p class="note">{m.directions_fares_note()}</p>
{/if}

<style>
  .proposals {
    display: grid;
    gap: var(--space-2);
    padding: 0;
    margin: var(--space-3) 0 0;
    list-style: none;
  }

  li {
    position: relative;
    padding: var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.875rem;
  }

  li.chosen {
    border: 2px solid var(--accent);
  }

  button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-1) var(--space-3);
    align-items: center;
    inline-size: 100%;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button::after {
    position: absolute;
    inset: 0;
    content: "";
    border-radius: inherit;
  }

  button:focus-visible {
    outline: none;
  }

  li:has(button:focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }

  .badge {
    grid-column: 1 / -1;
    font-size: var(--font-size-small);
    font-weight: 700;
    color: var(--open);
  }

  .lines {
    display: grid;
    grid-row: span 2;
    gap: var(--space-1);
    align-content: center;
  }

  .price {
    font-weight: 700;
    color: var(--accent);
  }

  .note {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .chain {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    align-items: center;
    color: var(--text-muted);
  }

  .then {
    inline-size: 0.375rem;
    block-size: 0.375rem;
    margin-inline-end: 0.125rem;
    border-block-start: 2px solid currentcolor;
    border-inline-end: 2px solid currentcolor;
    transform: rotate(45deg);
  }

  .marked {
    position: relative;
    display: inline-flex;
  }

  .line {
    padding: 0.125rem 0.375rem;
    font-size: var(--font-size-small);
    font-weight: 700;
    border-radius: 0.375rem;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .duration {
    font-size: 1.25rem;
    font-weight: 700;
    text-align: end;
  }

  .times {
    grid-column: 2;
    font-size: var(--font-size-small);
    color: var(--text-muted);
    text-align: end;
  }

  .departures {
    margin: var(--space-1) 0 0;
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .alert {
    position: absolute;
    inset-block-start: -0.4375rem;
    inset-inline-end: -0.4375rem;
    box-sizing: border-box;
    inline-size: 0.875rem;
    block-size: 0.875rem;
    background: var(--disrupted);
    border: 2px solid var(--surface);
    border-radius: 50%;
  }

  .alert.interrupted {
    background: var(--closed);
  }

  .warning {
    margin: var(--space-1) 0 0;
    font-size: var(--font-size-small);
    font-weight: 700;
    color: var(--text);
  }
</style>
