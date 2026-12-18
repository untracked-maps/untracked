<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import type { ReviewsView } from '../../domain/show-reviews';

  type Props = {
    readonly reviews: Observable<ReviewsView>;
  };

  const { reviews }: Props = $props();

  const showReviews = (): void => {
    document.querySelector('#place-reviews')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
</script>

{#if $reviews.status === 'rated'}
  <button type="button" onclick={showReviews}>{m.place_reviews_button({ count: $reviews.count })}</button>
{/if}
