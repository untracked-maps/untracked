<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import type { ReviewsView } from '../../domain/show-reviews';

  type Props = {
    readonly reviews: Observable<ReviewsView>;
  };

  const { reviews }: Props = $props();

  const showReviews = (): void => {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    document.querySelector('#place-reviews')?.scrollIntoView({ block: 'start', behavior });
  };
</script>

{#if $reviews.status === 'rated'}
  <button type="button" onclick={showReviews}>
    <LineIcon drawing="comment" />
    <span>{m.place_reviews_button({ count: $reviews.count })}</span>
  </button>
{/if}
