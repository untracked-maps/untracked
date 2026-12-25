<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import BackLink from '#libraries/design/back-link.svelte';
  import '#libraries/design/sheet-title.css';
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
    readonly onBack: () => void;
  };

  const { contributions, colour, onChoose, toDo, reviews, onOpenPlace, onSeeReviews, onBack }: Props = $props();

  const uid = $props.id();
</script>

<section class="contributions" aria-labelledby="{uid}-title">
  <BackLink label={m.my_places_back()} text={m.my_places_title()} onclick={onBack} />
  <h2 class="sheet-title" id="{uid}-title">{m.contributions_title()}</h2>
  {#if $contributions !== undefined}
    <LevelCard contributions={$contributions} />
    <ul class="counters" aria-label={m.contributions_counters()}>
      {#each countersOf($contributions) as { kind, count, label } (kind)}
        <li><b>{count}</b> <span>{label}</span></li>
      {/each}
    </ul>
    {#if $toDo !== undefined}
      <section aria-labelledby="{uid}-to-do">
        <h3 id="{uid}-to-do">{m.contributions_to_do()}</h3>
        <ToDoNearby toDo={$toDo} {onOpenPlace} />
      </section>
    {/if}
    <section aria-labelledby="{uid}-how">
      <h3 id="{uid}-how">{m.contributions_how()}</h3>
      <ul class="scale">
        {#each scaleOf() as { text, gain } (text)}
          <li><span>{text}</span> <b>{gain}</b></li>
        {/each}
      </ul>
      <p class="double">{m.contributions_how_double()}</p>
      <p class="note">{m.contributions_no_ranking()}</p>
    </section>
    <BadgesGrid badges={$contributions.badges} />
    <section aria-labelledby="{uid}-map">
      <h3 id="{uid}-map">{m.contributions_reviews_map()}</h3>
      <button type="button" class="map" onclick={onSeeReviews}>
        <span class="mini" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="told"><b>{ratedText($reviews?.length ?? 0)}</b> <span>{m.contributions_see_on_map()}</span></span>
      </button>
    </section>
    <div class="colours">
      <ColourSwatches palette={paletteAt($contributions.total)} chosen={$colour ?? 'classic'} {onChoose} />
    </div>
  {/if}
</section>

<style>
  .contributions {
    padding: 0 var(--sheet-gutter) var(--space-4);
    line-height: 1.25;
  }

  .contributions :global(h3) {
    margin: 1.5rem 0 0.625rem;
    font-size: var(--font-size-lead);
    font-weight: var(--font-weight-bold);
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .counters {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.375rem;
    margin-block-start: 0.75rem;
    text-align: center;
  }

  .counters li {
    min-inline-size: 0;
    padding: 0.625rem 0.125rem;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  .counters b {
    display: block;
    font-size: 1.25rem;
  }

  .counters span {
    font-size: clamp(0.625rem, 3.1vw, 0.75rem);
  }

  .scale {
    display: grid;
    gap: 0.375rem;
    padding: 0.75rem 0.875rem;
    font-size: 0.90625rem;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  .scale li {
    display: flex;
    gap: 0.75rem;
    justify-content: space-between;
  }

  .double {
    margin: 0.5rem 0.125rem 0.25rem;
    font-size: 0.875rem;
    font-weight: var(--font-weight-strong);
    color: var(--open);
  }

  .note {
    margin: 0.75rem 0 0;
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .map {
    display: flex;
    gap: 0.875rem;
    align-items: center;
    inline-size: 100%;
    padding: 0.75rem;
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 1rem;
  }

  .mini {
    position: relative;
    flex: none;
    inline-size: 5.25rem;
    block-size: 3.875rem;
    overflow: hidden;
    background: linear-gradient(115deg, transparent 46%, var(--line) 46% 53%, transparent 53%), var(--page);
    border-radius: 0.75rem;
  }

  i {
    position: absolute;
    inset: 1.25rem auto auto 0.875rem;
    inline-size: 0.6875rem;
    block-size: 0.6875rem;
    background: rgb(227 155 23);
    border: 2px solid rgb(255 255 255);
    border-radius: 50%;
  }

  i:nth-child(2) {
    inset: 0.625rem auto auto 2.875rem;
  }

  i:nth-child(3) {
    inset: 2.375rem auto auto 3.5rem;
  }

  .told {
    display: grid;
    gap: 2px;
  }

  .told b {
    font-size: 1rem;
  }

  .told span {
    font-size: var(--font-size-meta);
  }

  .colours {
    margin-block-start: 1.5rem;
  }
</style>
