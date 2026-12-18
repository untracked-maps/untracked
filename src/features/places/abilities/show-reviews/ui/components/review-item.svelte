<script lang="ts">
  import type { Snippet } from 'svelte';
  import '#libraries/design/tokens.css';
  import { starsLabel } from '../../../../ui/components/stars.presenter';
  import type { ShownReview } from '../../domain/show-reviews';
  import ReviewStars from './review-stars.svelte';
  import { authorName, whenOf } from './reviews.presenter';

  type Props = {
    readonly review: ShownReview;
    readonly today: string;
    readonly locale: string;
    readonly photos?: Snippet<[photos: readonly string[]]> | undefined;
  };

  const { review, today, locale, photos }: Props = $props();
</script>

<ReviewStars rating={review.rating} label={starsLabel(review.rating)} />
{#if review.text !== undefined}
  <p class="text">{review.text}</p>
{/if}
<p class="by">{authorName(review.author)} · {whenOf(review.published, today, locale)}</p>
{#if review.photos.length > 0}
  {@render photos?.(review.photos)}
{/if}

<style>
  .text {
    margin: 0.375rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--text);
    overflow-wrap: anywhere;
    white-space: pre-line;
  }

  .by {
    margin: 0.25rem 0 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
