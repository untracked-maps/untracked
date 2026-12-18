<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import RateStars from '../../../../ui/components/rate-stars.svelte';
  import type { ReviewsView } from '../../domain/show-reviews';

  type Props = {
    readonly reviews: Observable<ReviewsView>;
    readonly opens: string;
  };

  const { reviews, opens }: Props = $props();

  const uid = $props.id();
</script>

{#if $reviews.status !== 'none' && $reviews.invitation === 'nearby'}
  <section class="nearby" aria-labelledby="{uid}-nearby">
    <h3 id="{uid}-nearby">{m.place_reviews_nearby()} · <span>{m.place_reviews_nearby_why()}</span></h3>
    <RateStars {opens} label={m.place_review_your_rating()} />
  </section>
{/if}

<style>
  .nearby {
    padding: var(--space-3) var(--space-4);
    margin-block-start: var(--space-3);
    background: var(--surface-sunken);
    border-radius: var(--radius-s);
  }

  h3 {
    margin: 0 0 var(--space-1);
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--text);
  }

  span {
    font-weight: 400;
    color: var(--text-muted);
  }
</style>
