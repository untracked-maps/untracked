<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Colour } from '../../domain/colour';
  import type { Contributions } from '../../domain/my-contributions';
  import { paletteAt } from '../../domain/position-colour';
  import BadgesGrid from '../components/badges-grid.svelte';
  import ColourSwatches from '../components/colour-swatches.svelte';
  import { countersOf, scaleOf } from '../components/contributions.presenter';
  import LevelCard from '../components/level-card.svelte';

  type Props = {
    readonly contributions: Observable<Contributions>;
    readonly colour: Observable<Colour>;
    readonly onChoose: (colour: Colour) => void;
  };

  const { contributions, colour, onChoose }: Props = $props();

  const uid = $props.id();
</script>

<section class="contributions" aria-labelledby="{uid}-title">
  <h3 id="{uid}-title">{m.contributions_title()}</h3>
  {#if $contributions !== undefined}
    <LevelCard contributions={$contributions} />
    <ul class="counters" aria-label={m.contributions_counters()}>
      {#each countersOf($contributions) as { kind, count, label } (kind)}
        <li><span class="count">{count}</span> <span class="label">{label}</span></li>
      {/each}
    </ul>
    <section aria-labelledby="{uid}-how">
      <h4 id="{uid}-how">{m.contributions_how()}</h4>
      <ul class="scale">
        {#each scaleOf() as { text, gain } (text)}
          <li><span>{text}</span> <span class="gain">{gain}</span></li>
        {/each}
      </ul>
      <p class="double">{m.contributions_how_double()}</p>
    </section>
    <BadgesGrid badges={$contributions.badges} />
    <ColourSwatches palette={paletteAt($contributions.total)} chosen={$colour ?? 'classic'} {onChoose} />
    <p class="note">{m.contributions_no_ranking()}</p>
  {/if}
</section>

<style>
  .contributions {
    display: grid;
    gap: var(--space-3);
    padding: 0 var(--space-4) var(--space-4);
  }

  h3 {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-lead);
  }

  h4 {
    margin: var(--space-2) 0;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .counters {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-2);
    text-align: center;
  }

  .counters li {
    display: grid;
  }

  .count {
    font-size: var(--font-size-title);
    font-weight: var(--font-weight-strong);
  }

  .label,
  .double,
  .note {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .scale li {
    display: flex;
    justify-content: space-between;
    padding-block: var(--space-1);
  }

  .gain {
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }

  p {
    margin: 0;
  }
</style>
