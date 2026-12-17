<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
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
  <div class="secondary">
    <button type="button" onclick={showReviews}>{m.place_reviews_button({ count: $reviews.count })}</button>
  </div>
{/if}

<style>
  .secondary {
    display: flex;
    gap: 0.375rem;
    margin-block-start: 0.875rem;
  }

  button {
    min-block-size: 2.875rem;
    padding: 0 1rem;
    font: inherit;
    font-size: 0.875rem;
    font-weight: var(--font-weight-strong);
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.875rem;
  }
</style>
