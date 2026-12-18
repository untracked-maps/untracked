<script lang="ts">
  import type { Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import '#libraries/design/tokens.css';
  import RateStars from '../../../../ui/components/rate-stars.svelte';
  import type { ReviewsView } from '../../domain/show-reviews';
  import ReviewItem from '../components/review-item.svelte';
  import ReviewStars from '../components/review-stars.svelte';
  import { averageLabel, averageText, countText, simulatedText } from '../components/reviews.presenter';

  type Props = {
    readonly reviews: Observable<ReviewsView>;
    readonly opens: string;
    readonly today: string;
    readonly photos?: Snippet<[photos: readonly string[]]> | undefined;
    readonly locale?: string;
  };

  const { reviews, opens, today, photos, locale = getLocale() }: Props = $props();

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
    <p class="simulated">{simulatedText($reviews.yours !== undefined)}</p>
    {#if $reviews.yours !== undefined}
      <article class="yours" aria-labelledby="{uid}-yours">
        <div class="yours-head">
          <h4 id="{uid}-yours">{m.place_reviews_yours()}</h4>
          <button type="button" class="edit" aria-haspopup="dialog" commandfor={opens} command="show-modal">
            {m.place_review_edit()}
          </button>
        </div>
        <ReviewItem review={$reviews.yours} {today} {locale} {photos} />
      </article>
    {/if}
    <ol>
      {#each $reviews.reviews as review, index (index)}
        <li><ReviewItem {review} {today} {locale} {photos} /></li>
      {/each}
    </ol>
    {#if $reviews.invitation === 'section'}
      <div class="invite">
        <p class="been">{m.place_reviews_been()}</p>
        <RateStars {opens} label={m.place_review_your_rating()} />
        <p class="hint">{m.place_reviews_invite()}</p>
      </div>
    {/if}
  </section>
{:else if $reviews.status === 'unrated' && $reviews.invitation === 'section'}
  <section id="place-reviews" aria-labelledby="{uid}-reviews">
    <h3 id="{uid}-reviews">{m.place_reviews()}</h3>
    <p class="first">{m.place_reviews_first()}</p>
    <RateStars {opens} label={m.place_review_your_rating()} />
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

  .yours {
    padding: 0.75rem;
    margin-block-start: 0.75rem;
    background: var(--surface-sunken);
    border-radius: var(--radius-s);
  }

  .yours-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h4 {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .edit {
    min-block-size: 2.75rem;
    padding: 0 var(--space-3);
    font-size: 0.875rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .been,
  .first {
    margin: 0.75rem 0 0.25rem;
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--text);
  }

  .hint {
    margin: 0.25rem 0 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
