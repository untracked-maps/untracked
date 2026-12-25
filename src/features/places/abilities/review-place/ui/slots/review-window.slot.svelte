<script lang="ts">
  import { BehaviorSubject, filter, merge, type Observable, of, tap } from 'rxjs';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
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

<DialogButton id={opens} title={name} closeLabel={m.place_review_close()} trigger="none" closable={closing}>
  <form class="review" onsubmit={published} {@attach listening}>
    <fieldset class="stars">
      <legend>{m.place_review_your_rating()}</legend>
      {#each RATINGS as rating (rating)}
        <label class={{ filled: rating <= $draft.rating }}>
          <input
            type="radio"
            name="{uid}-rating"
            value={rating}
            checked={$draft.rating === rating}
            onchange={(): void => changed({ rating })}
          />
          <span class="visually-hidden"
            >{rating === 1 ? m.place_reviews_stars_one({ count: rating }) : m.place_reviews_stars_many({ count: rating })}</span
          >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />
          </svg>
        </label>
      {/each}
    </fieldset>
    <label class="label" for="{uid}-text">{m.place_review_tell()} <span>{m.place_review_optional()}</span></label>
    <textarea
      id="{uid}-text"
      class="text-field"
      rows="4"
      maxlength={LONGEST_TEXT}
      placeholder={m.place_review_hint()}
      value={$draft.text}
      oninput={(event): void => changed({ text: event.currentTarget.value })}
    ></textarea>
    <label class="label" for="{uid}-author">{m.place_review_nickname()} <span>{m.place_review_optional()}</span></label>
    <div class="nickname">
      <input
        id="{uid}-author"
        class="text-field"
        maxlength={LONGEST_NICKNAME}
        autocomplete="off"
        value={$draft.author}
        oninput={(event): void => changed({ author: event.currentTarget.value })}
      />
      <Button onclick={(): void => changed({ author: nicknameOf(random(), random()) })}>
        {m.place_review_generate()}
      </Button>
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
            <Button onclick={(): void => confirming.next(false)}>
              {m.place_review_remove_no()}
            </Button>
          </div>
        </fieldset>
      {:else}
        <button type="button" class="remove" onclick={(): void => confirming.next(true)}>{m.place_review_remove()}</button>
      {/if}
    {/if}
  </form>
</DialogButton>

<style>
  .review {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .stars {
    display: flex;
    gap: var(--space-1);
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    padding: 0;
    margin-block-end: var(--space-2);
    font-weight: var(--font-weight-strong);
  }

  .stars label {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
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
    outline-offset: 2px;
    border-radius: 50%;
  }

  .stars svg {
    inline-size: 2.375rem;
    block-size: 2.375rem;
    fill: none;
    stroke: light-dark(rgb(178 106 0), rgb(240 176 72));
    stroke-width: 1.4;
    stroke-linejoin: round;
  }

  .stars .filled svg {
    fill: light-dark(rgb(227 155 23), rgb(240 176 72));
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .label {
    font-weight: var(--font-weight-strong);
  }

  .label span {
    font-weight: var(--font-weight-regular);
    color: var(--text-muted);
  }

  textarea {
    padding-block: var(--space-2);
    resize: vertical;
  }

  .nickname {
    display: flex;
    gap: var(--space-2);
  }

  .nickname input {
    flex: 1;
    min-inline-size: 0;
  }

  .kept {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .failed {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .remove {
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--closed);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .confirm {
    min-inline-size: 0;
    padding: 0;
    margin: 0;
    border: 0;
  }

  .confirm legend {
    padding: 0;
    margin-block-end: var(--space-2);
    font-weight: var(--font-weight-strong);
  }

  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
  }
</style>
