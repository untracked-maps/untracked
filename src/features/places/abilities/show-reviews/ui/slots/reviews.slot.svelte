<script lang="ts">
  import type { Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import '#libraries/design/tokens.css';
  import type { ReviewsView } from '../../domain/show-reviews';
  import ReviewStars from '../components/review-stars.svelte';
  import { authorName, averageLabel, averageText, countText, monthOf, starsLabel } from '../components/reviews.presenter';

  type Props = {
    readonly reviews: Observable<ReviewsView>;
    readonly photos?: Snippet<[photos: readonly string[]]> | undefined;
    readonly locale?: string;
  };

  const { reviews, photos, locale = getLocale() }: Props = $props();

  const uid = $props.id();
</script>

{#if $reviews.status === 'rated'}
  <section id="place-reviews" aria-labelledby="{uid}-reviews">
    <h3 id="{uid}-reviews">{m.place_reviews()}</h3>
    <div class="summary">
      <p class="average" aria-hidden="true">{averageText($reviews.average, locale)}</p>
      <ReviewStars rating={$reviews.average} label={averageLabel($reviews.average, locale)} large />
      <p class="count">{countText($reviews.count)}</p>
    </div>
    <p class="simulated">{m.place_reviews_simulated()}</p>
    <ol>
      {#each $reviews.reviews as review, index (index)}
        <li>
          <ReviewStars rating={review.rating} label={starsLabel(review.rating)} />
          {#if review.text !== undefined}
            <p class="text">{review.text}</p>
          {/if}
          <p class="by">{authorName(review.author)} · {monthOf(review.published, locale)}</p>
          {#if review.photos.length > 0}
            {@render photos?.(review.photos)}
          {/if}
        </li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  section {
    margin-block-start: 1.375rem;
    scroll-margin-block-start: 2.5rem;
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1.0625rem;
    font-weight: 700;
    color: var(--text);
  }

  .summary {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .average {
    margin: 0;
    font-size: 1.375rem;
    font-weight: 700;
    color: var(--text);
  }

  .count {
    margin: 0;
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .simulated {
    margin: 0.25rem 0 0;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  ol {
    padding: 0;
    margin: 0.75rem 0 0;
    list-style: none;
  }

  li {
    padding-block: 0.75rem;
    border-block-start: 1px solid var(--line);
  }

  .text {
    margin: 0.375rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--text);
    overflow-wrap: anywhere;
  }

  .by {
    margin: 0.25rem 0 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
