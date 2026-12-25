<script lang="ts">
  import { BehaviorSubject, filter, merge, type Observable, of, tap } from 'rxjs';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { nicknameOf } from '../../../../domain/nicknames';
  import {
    type Ask,
    type Draft,
    LONGEST_NICKNAME,
    LONGEST_TEXT,
    MOST_PHOTOS,
    publishable,
    RATINGS,
    type Reviewing
  } from '../../domain/review-place';
  import { reducedPhoto } from '../components/reduced-photo';
  import ReviewPhotos from '../components/review-photos.svelte';

  type Yours = {
    readonly rating: number;
    readonly text?: string;
    readonly author?: string;
    readonly photos: readonly string[];
  };

  type RatingAsk = {
    readonly place: string;
    readonly rating: number;
  };

  type Props = {
    readonly opens: string;
    readonly name: string;
    readonly place: string | undefined;
    readonly yours: Yours | undefined;
    readonly reviewing: Observable<Reviewing>;
    readonly onAsk: (ask: Ask) => void;
    readonly random?: () => number;
    readonly closable?: Closable;
    readonly asks?: Observable<RatingAsk | undefined>;
    readonly onAsked?: () => void;
  };

  const {
    opens,
    name,
    place,
    yours,
    reviewing,
    onAsk,
    random = Math.random,
    closable = NEVER_ASKED,
    asks = of(undefined),
    onAsked = (): void => undefined
  }: Props = $props();

  const uid = $props.id();

  const EMPTY: Draft = { rating: 0, text: '', author: '', photos: [] };

  const draft = new BehaviorSubject<Draft>(EMPTY);

  const editing = new BehaviorSubject(false);

  const asked = new BehaviorSubject(false);

  const confirming = new BehaviorSubject(false);

  const refused = new BehaviorSubject(false);

  const reduce = reducedPhoto({
    decode: createImageBitmap,
    canvas: () => document.createElement('canvas'),
    encode: (canvas: HTMLCanvasElement, type: string, quality: number): string => canvas.toDataURL(type, quality)
  });

  const changed = (change: Partial<Draft>): void => draft.next({ ...draft.value, ...change });

  const ratingOf = (event: Event): string | undefined =>
    'source' in event && event.source instanceof HTMLElement ? event.source.dataset['rating'] : undefined;

  const openedWith = (rating: string | undefined): void => {
    const editable = rating === undefined && yours !== undefined;
    draft.next(
      editable
        ? { rating: yours.rating, text: yours.text ?? '', author: yours.author ?? '', photos: yours.photos }
        : { ...EMPTY, rating: Number(rating ?? 0) }
    );
    editing.next(editable);
    asked.next(false);
    confirming.next(false);
    refused.next(false);
  };

  const opened = (event: Event): void => openedWith(ratingOf(event));

  $effect(() => {
    const wanted = $asks;
    const dialog = document.querySelector(`#${CSS.escape(opens)}`);
    if (wanted !== undefined && wanted.place === place && dialog instanceof HTMLDialogElement) {
      openedWith(String(wanted.rating));
      dialog.showModal();
      onAsked();
    }
  });

  const listening = (form: HTMLElement): (() => void) =>
    on(
      form.ownerDocument,
      'command',
      (event: Event): void => {
        if (event.target === form.closest('dialog')) {
          opened(event);
        }
      },
      { capture: true }
    );

  const ask = (wanted: Ask): void => {
    asked.next(true);
    onAsk(wanted);
  };

  const published = (event: SubmitEvent): void => {
    event.preventDefault();
    if (place !== undefined) {
      ask({ kind: 'publish', id: place, draft: draft.value });
    }
  };

  const removed = (): void => {
    if (place !== undefined) {
      ask({ kind: 'remove', id: place });
    }
  };

  const added = async (file: File): Promise<void> => {
    const photo = await reduce(file);
    refused.next(photo === undefined);
    changed({
      photos: [...new Set([...draft.value.photos, ...(photo === undefined ? [] : [photo])])].slice(0, MOST_PHOTOS)
    });
  };

  const isDone = (state: Reviewing): boolean => asked.value && (state.status === 'published' || state.status === 'removed');

  const closing: Closable = $derived({
    onToggle: closable.onToggle,
    closings: merge(
      closable.closings,
      reviewing.pipe(
        filter(isDone),
        tap(() => asked.next(false))
      )
    )
  });

  const sending = $derived($asked && $reviewing.status === 'sending');

  const failed = $derived($asked && $reviewing.status === 'failed');
</script>

<DialogButton
  id={opens}
  title={name}
  description={m.place_reviews_yours()}
  closeLabel={m.place_review_close()}
  trigger="none"
  closable={closing}
>
  <form onsubmit={published} {@attach listening}>
    <fieldset class="stars" aria-label={m.place_review_your_rating()}>
      {#each RATINGS as rating (rating)}
        <label class={{ filled: rating <= $draft.rating }}>
          <input
            type="radio"
            aria-label={rating === 1
              ? m.place_reviews_stars_one({ count: rating })
              : m.place_reviews_stars_many({ count: rating })}
            name="{uid}-rating"
            value={rating}
            checked={$draft.rating === rating}
            onchange={(): void => changed({ rating })}
          />
          <LineIcon drawing="star" />
        </label>
      {/each}
    </fieldset>
    <label class="label" for="{uid}-text">{m.place_review_tell()} <small>{m.place_review_optional()}</small></label>
    <textarea
      id="{uid}-text"
      rows="4"
      maxlength={LONGEST_TEXT}
      placeholder={m.place_review_hint()}
      value={$draft.text}
      oninput={(event): void => changed({ text: event.currentTarget.value })}
    ></textarea>
    <label class="label" for="{uid}-author">{m.place_review_nickname()} <small>{m.place_review_optional()}</small></label>
    <div class="nickname">
      <input
        id="{uid}-author"
        maxlength={LONGEST_NICKNAME}
        placeholder={m.place_reviews_anonymous()}
        autocomplete="off"
        value={$draft.author}
        oninput={(event): void => changed({ author: event.currentTarget.value })}
      />
      <button type="button" class="generate" onclick={(): void => changed({ author: nicknameOf(random(), random()) })}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" />
        </svg>{m.place_review_generate()}
      </button>
    </div>
    <ReviewPhotos
      photos={$draft.photos}
      refused={$refused}
      onAdd={added}
      onRemove={(index: number): void => changed({ photos: $draft.photos.filter((_, at) => at !== index) })}
    />
    <p class="kept">{m.place_review_kept()}</p>
    {#if failed}
      <p class="failed" role="alert">{m.place_review_failed()}</p>
    {/if}
    <button type="submit" class="main-action" disabled={!publishable($draft) || sending}>
      {sending ? m.place_review_sending() : m.place_review_publish()}
    </button>
    {#if $editing}
      {#if $confirming}
        <fieldset class="confirm">
          <legend>{m.place_review_remove_confirm()}</legend>
          <div class="answers">
            <button type="button" class="remove" disabled={sending} onclick={removed}>{m.place_review_remove_yes()}</button>
            <button type="button" class="keep" onclick={(): void => confirming.next(false)}>
              {m.place_review_remove_no()}
            </button>
          </div>
        </fieldset>
      {:else}
        <button type="button" class="remove" onclick={(): void => confirming.next(true)}>{m.place_review_remove()}</button>
      {/if}
    {/if}
  </form>
</DialogButton>

<style>
  form {
    min-inline-size: 0;
    font-size: 1rem;
    line-height: 1.25;
  }

  .stars {
    display: flex;
    gap: 2px;
    padding: 0;
    margin: 0 0 0 -0.5rem;
    border: 0;
  }

  .stars label {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: 3.25rem;
    block-size: 3.25rem;
    cursor: pointer;
  }

  .stars input {
    position: absolute;
    inset: 0;
    margin: 0;
    cursor: pointer;
    opacity: 0;
  }

  .stars label:has(input:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
    border-radius: 50%;
  }

  .stars :global(svg) {
    inline-size: 2.375rem;
    block-size: 2.375rem;
    stroke: light-dark(rgb(178 106 0), rgb(240 176 72));
    stroke-width: 1.6;
  }

  .label {
    display: block;
    margin: 1rem 0 0.375rem;
    font-size: 0.875rem;
    font-weight: var(--font-weight-strong);
  }

  small {
    font-size: 0.75rem;
    font-weight: var(--font-weight-regular);
    color: var(--text-muted);
  }

  textarea,
  .nickname input {
    box-sizing: border-box;
    display: block;
    inline-size: 100%;
    padding: 0.75rem 0.875rem;
    font: inherit;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.875rem;
  }

  textarea {
    min-block-size: 6rem;
    resize: vertical;
  }

  .nickname {
    display: flex;
    gap: var(--space-2);
  }

  .nickname input {
    flex: 1;
    min-inline-size: 0;
    block-size: 2.875rem;
  }

  .generate {
    display: flex;
    flex: none;
    gap: 0.375rem;
    align-items: center;
    block-size: 2.875rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-size: var(--font-size-body);
    font-weight: 650;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.875rem;
  }

  .generate svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .stars .filled :global(svg) {
    fill: light-dark(rgb(227 155 23), rgb(240 176 72));
  }

  .kept {
    padding: 0.75rem 0.875rem;
    margin: 1rem 0 0;
    font-size: var(--font-size-meta);
    line-height: 1.45;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  .failed {
    margin: 0.625rem 0 0;
    font-size: 0.875rem;
    color: var(--closed);
  }

  .main-action {
    display: block;
    inline-size: 100%;
    block-size: 3.125rem;
    margin-block-start: 1rem;
    font-size: 1.03125rem;
    font-weight: var(--font-weight-bold);
  }

  .remove,
  .keep {
    padding: 0.75rem;
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .remove {
    color: var(--closed);
  }

  form > .remove {
    display: block;
    inline-size: 100%;
  }

  .confirm {
    min-inline-size: 0;
    padding: 0;
    margin: 1rem 0 0;
    text-align: center;
    border: 0;
  }

  .confirm legend {
    inline-size: 100%;
    padding: 0;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-strong);
  }

  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    justify-content: center;
  }
</style>
