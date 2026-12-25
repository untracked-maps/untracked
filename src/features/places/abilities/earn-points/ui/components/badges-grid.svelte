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
  <h4 id="{uid}-badges">{m.badges_title()}</h4>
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
  h4 {
    margin-block: var(--space-2);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-1) var(--space-2);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-rows: subgrid;
    grid-row: span 3;
    justify-items: center;
    padding-block-end: var(--space-2);
    text-align: center;
  }

  .name {
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
  }

  .state {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
