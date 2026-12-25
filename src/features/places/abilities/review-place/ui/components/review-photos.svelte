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
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7 7 17" /></svg>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if photos.length < MOST_PHOTOS}
    <label class="add" for="{uid}-photo">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 8h3l2-2.5h6L17 8h3v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z" />
      </svg>{m.place_review_add_photo()} <small>{m.place_review_optional()}</small>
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
    margin: 0.75rem 0 0;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    position: relative;
  }

  img {
    display: block;
    inline-size: 6rem;
    block-size: 6rem;
    object-fit: cover;
    border-radius: 0.75rem;
  }

  button {
    position: absolute;
    inset-block-start: -0.5rem;
    inset-inline-end: -0.5rem;
    display: grid;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    padding: 0;
    color: rgb(255 255 255);
    cursor: pointer;
    background: rgb(43 47 54);
    border: 0;
    border-radius: 50%;
  }

  .add {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    min-block-size: 2.75rem;
    padding: 0 0.875rem;
    font-weight: var(--font-weight-strong);
    vertical-align: top;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface-sunken);
    border-radius: 0.75rem;
  }

  ul + .add {
    margin-block-start: 0.75rem;
  }

  svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  small {
    font-size: 0.8125rem;
    font-weight: var(--font-weight-regular);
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
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .kept {
    margin: 0 0 0.625rem;
    font-size: var(--font-size-body);
    line-height: 1.45;
  }

  .refused {
    margin: 0.625rem 0 0;
    font-size: 0.875rem;
    color: var(--closed);
  }
</style>
