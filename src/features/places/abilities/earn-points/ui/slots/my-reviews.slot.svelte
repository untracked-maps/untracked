<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import BackLink from '#libraries/design/back-link.svelte';
  import '#libraries/design/sheet-title.css';
  import '#libraries/design/tokens.css';
  import type { RatedPlace } from '../../domain/my-reviews';
  import { ratedText, ratingText } from '../components/nearby.presenter';

  type Props = {
    readonly reviews: Observable<readonly RatedPlace[]>;
    readonly onBack: () => void;
    readonly onOpenPlace: (id: string) => void;
  };

  const { reviews, onBack, onOpenPlace }: Props = $props();

  const shown = $derived($reviews ?? []);

  const uid = $props.id();
</script>

<section class="reviews" aria-labelledby="{uid}-mine">
  <BackLink label={m.contributions_back()} text={m.contributions_title()} onclick={onBack} />
  <h2 class="sheet-title" id="{uid}-mine">{m.contributions_my_reviews()}</h2>
  {#if shown.length === 0}
    <p class="quiet">{m.contributions_reviews_empty()}</p>
  {:else}
    <p class="quiet">{ratedText(shown.length)}</p>
    <ul>
      {#each shown as { place, rating } (place.id)}
        <li>
          <button type="button" class="place" onclick={(): void => onOpenPlace(place.id)}>
            <span class="dot"></span>
            <span class="name">{place.name}</span>
            <span class="rating">{ratingText(rating)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .reviews {
    display: grid;
    padding: 0 var(--sheet-gutter) var(--space-4);
    line-height: 1.25;
  }

  ul {
    padding: 0;
    margin: 0.75rem calc(-1 * var(--sheet-gutter)) 0;
    list-style: none;
  }

  li {
    border-block-start: 1px solid var(--line);
  }

  .place {
    display: grid;
    grid-template-columns: 1.25rem minmax(0, 1fr);
    column-gap: 0.875rem;
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0.625rem var(--sheet-gutter);
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .dot {
    grid-row: span 2;
    inline-size: 0.75rem;
    block-size: 0.75rem;
    margin-inline: auto;
    background: var(--reviewed);
    border-radius: 50%;
    box-shadow:
      0 0 0 2px var(--surface),
      0 0 0 3px var(--line);
  }

  .name {
    font-size: 1rem;
    font-weight: var(--font-weight-medium);
    overflow-wrap: anywhere;
  }

  .rating {
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .quiet {
    margin: 0;
    font-size: var(--font-size-body);
    color: var(--text-muted);
  }
</style>
