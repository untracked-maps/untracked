<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Colour } from '../../domain/colour';
  import type { Contributions } from '../../domain/my-contributions';
  import type { RatedPlace } from '../../domain/my-reviews';
  import { paletteAt } from '../../domain/position-colour';
  import type { ToDo } from '../../domain/to-do-nearby';
  import BadgesGrid from '../components/badges-grid.svelte';
  import ColourSwatches from '../components/colour-swatches.svelte';
  import { countersOf, scaleOf } from '../components/contributions.presenter';
  import LevelCard from '../components/level-card.svelte';
  import { ratedText } from '../components/nearby.presenter';
  import ToDoNearby from '../components/to-do-nearby.svelte';

  type Props = {
    readonly contributions: Observable<Contributions>;
    readonly colour: Observable<Colour>;
    readonly onChoose: (colour: Colour) => void;
    readonly toDo: Observable<readonly ToDo[] | undefined>;
    readonly reviews: Observable<readonly RatedPlace[]>;
    readonly onOpenPlace: (id: string) => void;
    readonly onSeeReviews: () => void;
  };

  const { contributions, colour, onChoose, toDo, reviews, onOpenPlace, onSeeReviews }: Props = $props();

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
    {#if $toDo !== undefined}
      <section aria-labelledby="{uid}-to-do">
        <h4 id="{uid}-to-do">{m.contributions_to_do()}</h4>
        <ToDoNearby toDo={$toDo} {onOpenPlace} />
      </section>
    {/if}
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
    <section aria-labelledby="{uid}-map">
      <h4 id="{uid}-map">{m.contributions_reviews_map()}</h4>
      <p class="map">
        <span>{ratedText($reviews?.length ?? 0)}</span>
        <button type="button" class="see" onclick={onSeeReviews}>{m.contributions_see_on_map()}</button>
      </p>
    </section>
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

  .map {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .see {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
