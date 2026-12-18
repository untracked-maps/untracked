<script lang="ts">
  import '#libraries/design/tokens.css';
  import { RATINGS, starsLabel } from './stars.presenter';

  type Props = {
    readonly label: string;
    readonly opens?: string;
    readonly onRate?: (rating: number) => void;
  };

  const { label, opens, onRate }: Props = $props();
</script>

<fieldset class="rate" aria-label={label}>
  {#each RATINGS as rating (rating)}
    <button
      type="button"
      aria-label={starsLabel(rating)}
      aria-haspopup="dialog"
      commandfor={opens}
      command={opens === undefined ? undefined : 'show-modal'}
      data-rating={rating}
      onclick={(): void => onRate?.(rating)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />
      </svg>
    </button>
  {/each}
</fieldset>

<style>
  .rate {
    display: flex;
    gap: 0.25rem;
    min-inline-size: 0;
    padding: 0;
    margin: 0;
    border: 0;
  }

  button {
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  button:focus-visible {
    outline: 2px solid var(--accent);
  }

  svg {
    inline-size: 1.75rem;
    block-size: 1.75rem;
    fill: none;
    stroke: light-dark(rgb(178 106 0), rgb(240 176 72));
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  button:hover svg {
    fill: light-dark(rgb(227 155 23), rgb(240 176 72));
  }
</style>
