<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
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
  <button type="button" class="back" onclick={onBack}>{m.contributions_back()}</button>
  <h3 id="{uid}-mine">{m.contributions_my_reviews()}</h3>
  {#if shown.length === 0}
    <p class="quiet">{m.contributions_reviews_empty()}</p>
  {:else}
    <p class="quiet">{ratedText(shown.length)}</p>
    <ul>
      {#each shown as { place, rating } (place.id)}
        <li>
          <button type="button" class="place" onclick={(): void => onOpenPlace(place.id)}>
            <span class="name">{place.name}</span>
            <span class="quiet">{ratingText(rating)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .reviews {
    display: grid;
    gap: var(--space-2);
    padding: 0 var(--space-4) var(--space-4);
  }

  h3 {
    margin: 0;
    font-size: var(--font-size-lead);
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  button {
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .back {
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0;
    color: var(--accent);
  }

  .back::before {
    content: "‹ " / "";
  }

  .place {
    display: grid;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: var(--space-1) 0 var(--space-1) var(--space-3);
    border-inline-start: 0.25rem solid var(--reviewed);
  }

  .name {
    font-weight: var(--font-weight-strong);
  }

  .quiet {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
