<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import { MOST_PHOTOS } from '../../domain/review-place';
  import { firstOf } from './chosen-file';

  type Props = {
    readonly photos: readonly string[];
    readonly refused: boolean;
    readonly onAdd: (file: File) => void;
    readonly onRemove: (index: number) => void;
  };

  const { photos, refused, onAdd, onRemove }: Props = $props();

  const uid = $props.id();

  const chosen = (event: Event & { readonly currentTarget: HTMLInputElement }): void => {
    const file = firstOf(event.currentTarget.files);
    event.currentTarget.value = '';
    if (file !== undefined) {
      onAdd(file);
    }
  };
</script>

<div class="photos">
  {#if photos.length > 0}
    <ul>
      {#each photos as photo, index (index)}
        <li>
          <img src={photo} alt={m.place_review_photo({ rang: index + 1 })} />
          <button
            type="button"
            aria-label={m.place_review_photo_remove({ rang: index + 1 })}
            onclick={(): void => onRemove(index)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if photos.length < MOST_PHOTOS}
    <label class="add" for="{uid}-photo">
      {m.place_review_add_photo()} <span>{m.place_review_optional()}</span>
    </label>
    <input id="{uid}-photo" class="file" type="file" accept="image/*" onchange={chosen} />
  {/if}
  <p class="kept">{m.place_review_photo_kept()}</p>
  {#if refused}
    <p class="refused" role="alert">{m.place_review_not_image()}</p>
  {/if}
</div>

<style>
  .photos {
    display: grid;
    gap: var(--space-2);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    position: relative;
  }

  img {
    display: block;
    inline-size: 4.5rem;
    block-size: 4.5rem;
    object-fit: cover;
    border-radius: var(--radius-s);
  }

  li button {
    position: absolute;
    inset-block-start: -0.375rem;
    inset-inline-end: -0.375rem;
    display: grid;
    place-items: center;
    inline-size: 1.75rem;
    block-size: 1.75rem;
    padding: 0;
    cursor: pointer;
    background: var(--surface);
    border: 0;
    border-radius: 50%;
    box-shadow: var(--shadow-float);
  }

  li button::after {
    position: absolute;
    inset: -0.5rem;
    content: "";
  }

  li svg {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: var(--text);
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .add {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: var(--accent-soft);
    border-radius: var(--radius-full);
  }

  .add span {
    font-weight: 400;
    color: var(--text-muted);
  }

  .file {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .add:has(+ .file:focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }

  .kept,
  .refused {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .refused {
    color: var(--closed);
  }
</style>
