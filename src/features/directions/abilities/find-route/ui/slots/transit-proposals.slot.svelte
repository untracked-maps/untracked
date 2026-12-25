<script lang="ts">
  import { m } from '#i18n/messages';
  import LineBadge from '#libraries/design/line-badge.svelte';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import '#libraries/design/tokens.css';
  import '../../../../ui/components/trip-colours.css';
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
        <span class="chain" aria-hidden="true">
          {#each proposal.chain as link, index (index)}
            {#if index > 0}
              <span class="then"></span>
            {/if}
            {#if link.kind === 'walk'}
              <ModePictogram mode="walk" />
            {:else}
              <span class="marked">
                <LineBadge reference={link.text} name={link.text} colour={link.background} textColour={link.color} />
                {#if link.alert !== undefined}
                  <span class={['alert', link.alert]}></span>
                {/if}
              </span>
            {/if}
          {/each}
        </span>
        {#if proposal.price !== ''}
          <span class="price" aria-hidden="true">{proposal.price}</span>
        {/if}
        <span class="visually-hidden">{proposal.label}</span>
        <span class="time" aria-hidden="true">
          <span class="duration">{proposal.duration}</span>
          <span class="times">{proposal.times}</span>
        </span>
      </button>
      <p class="departures" id={`proposal-${proposal.rank}`}>{proposal.departures}</p>
      {#if proposal.warning !== ''}
        <p class="warning" id={`proposal-warning-${proposal.rank}`}>
          <WarningIcon />
          <span>{proposal.warning}</span>
        </p>
      {/if}
      {#if proposal.badge !== ''}
        <p class="badge" aria-hidden="true">{proposal.badge}</p>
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
    margin: 0.625rem 0 0;
    list-style: none;
  }

  li {
    position: relative;
    display: grid;
    gap: 0.1875rem;
    padding: 0.625rem var(--space-3);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.875rem;
  }

  li.chosen {
    border-color: var(--accent);
  }

  li:has(button:active) {
    background: var(--surface-sunken);
  }

  li:has(button:focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }

  button {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    min-inline-size: 0;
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

  p {
    margin: 0;
  }

  .price {
    font-size: var(--font-size-meta);
    font-weight: 600;
    color: var(--accent);
    white-space: nowrap;
  }

  .note {
    margin-block-start: var(--space-2);
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .chain {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 0.3125rem;
    align-items: center;
    min-inline-size: 0;
    color: var(--text-muted);
  }

  .then::before {
    font-size: 0.9375rem;
    color: light-dark(rgb(180 183 188), rgb(93 99 107));
    content: "›";
  }

  .marked {
    position: relative;
    display: inline-flex;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .time {
    display: grid;
    flex: none;
    justify-items: end;
    font-variant-numeric: tabular-nums;
  }

  .duration {
    font-size: 1.25rem;
    font-weight: 700;
    line-height: var(--line-height-tight);
  }

  .times,
  .departures {
    font-size: var(--font-size-meta);
    line-height: 1.3;
    color: var(--text-muted);
  }

  .badge {
    font-size: var(--font-size-small);
    font-weight: 600;
    color: var(--open);
  }

  .alert {
    position: absolute;
    inset-block-start: -0.4375rem;
    inset-inline-end: -0.5625rem;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    background: var(--warning-mark);
    border: 2px solid var(--surface);
    border-radius: 50%;
  }

  .alert::before {
    font-size: 0.6875rem;
    font-weight: 700;
    line-height: 1;
    color: rgb(255 255 255);
    content: "!";
  }

  .alert.interrupted {
    background: var(--closed-mark);
  }

  .warning {
    display: flex;
    gap: 0.375rem;
    align-items: flex-start;
    margin-block-start: 0.1875rem;
    font-size: var(--font-size-meta);
    font-weight: 600;
    line-height: 1.3;
    color: var(--warning);
  }

  .warning :global(svg) {
    inline-size: 1rem;
    block-size: 1rem;
  }

  li:has(.interrupted) .warning {
    color: var(--closed);
  }
</style>
