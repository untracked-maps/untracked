<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { BadgeProgress } from '../../domain/badges';
  import BadgeMark from './badge-mark.svelte';
  import { badgeName, stateText } from './badges.presenter';

  type Props = {
    readonly badges: readonly BadgeProgress[];
  };

  const { badges }: Props = $props();

  const uid = $props.id();
</script>

<section aria-labelledby="{uid}-badges">
  <h3 id="{uid}-badges">{m.badges_title()}</h3>
  <ul>
    {#each badges as progress (progress.badge)}
      <li>
        <BadgeMark badge={progress.badge} earned={progress.earned} />
        <span class="name">{badgeName(progress.badge)}</span>
        <span class="state">{stateText(progress)}</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.625rem;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-rows: subgrid;
    grid-row: span 3;
    row-gap: 0.25rem;
    justify-items: center;
    padding: 0.75rem 0.25rem 0.625rem;
    line-height: 1.3;
    text-align: center;
    background: var(--surface-sunken);
    border-radius: 1rem;
  }

  .name {
    max-inline-size: 100%;
    font-size: 0.875rem;
    font-weight: 650;
    overflow-wrap: anywhere;
  }

  .state {
    max-inline-size: 100%;
    font-size: 0.75rem;
  }
</style>
