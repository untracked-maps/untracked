<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import CloseButton from '#libraries/design/close-button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import '#libraries/design/tokens.css';
  import RateStars from '../../../../ui/components/rate-stars.svelte';
  import type { Place, Question } from '../../domain/ask-how-it-was';

  type Props = {
    readonly question: Observable<Question>;
    readonly onRate: (place: Place, rating: number) => void;
    readonly onClose: () => void;
  };

  const { question, onRate, onClose }: Props = $props();

  const uid = $props.id();

  const place: Place | undefined = $derived($question.kind === 'asked' ? $question.place : undefined);
</script>

{#if place !== undefined}
  <section aria-labelledby="{uid}-title">
    <Floating>
      <div class="heading">
        <h2 id="{uid}-title">{m.how_was_it_title({ nom: place.name })}</h2>
        <CloseButton label={m.how_was_it_close()} onclick={onClose} />
      </div>
      <RateStars label={m.place_review_your_rating()} onRate={(rating): void => onRate(place, rating)} />
      <p>{m.how_was_it_enough()}</p>
    </Floating>
  </section>
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    inline-size: 100%;
    max-inline-size: 26rem;
  }

  section > :global(*) {
    display: grid;
    gap: var(--space-1);
    justify-items: center;
    padding: var(--space-3) var(--space-4) var(--space-4);
    border-radius: var(--radius-l);
  }

  .heading {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    justify-content: space-between;
    inline-size: 100%;
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-lead);
    color: var(--text);
    text-wrap: balance;
  }

  p {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
