<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import '#libraries/design/tokens.css';
  import ShareButton from '#libraries/design/share-button.svelte';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import { isOutOfArea, isUnread, openedPlaceOf, type PlaceSheet, type SheetPlace } from '../../domain/open-place';
  import { localNameOf } from '../../domain/place-text';
  import PlaceActions from '../components/place-actions.svelte';
  import { addressOf } from '../components/place-address.presenter';
  import PlaceSections from '../components/place-sections.svelte';
  import { typeOf } from '../components/place-type.presenter';

  type Props = {
    readonly sheet: Observable<PlaceSheet>;
    readonly onClose: () => void;
    readonly onCopy: (text: string) => void;
    readonly vibrate: (milliseconds: number) => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly covered?: boolean;
    readonly lowerings?: Observable<unknown>;
    readonly typed?: Observable<string | undefined>;
    readonly first?: Snippet;
    readonly hours?: Snippet;
    readonly reviews?: Snippet;
    readonly freshness?: Snippet;
    readonly glance?: Snippet;
    readonly photos?: Snippet<[name: string]>;
    readonly buttons?: Snippet;
    readonly correct?: Snippet;
    readonly secondary?: Snippet;
    readonly footer?: Snippet;
    readonly save?: Snippet<[place: SheetPlace]>;
    readonly directions?: Snippet<[place: SheetPlace]>;
    readonly saved?: Snippet<[place: SheetPlace]>;
    readonly onShare?: (shared: {
      readonly title: string;
      readonly at: SheetPlace['coordinates'];
      readonly place: string;
    }) => void;
  };

  const {
    sheet,
    onClose,
    onCopy,
    vibrate,
    onSheetHeight,
    closings = NEVER,
    covered = false,
    lowerings = NEVER,
    onShare,
    typed = NEVER,
    first,
    hours,
    reviews,
    freshness,
    glance,
    photos,
    buttons,
    correct,
    secondary,
    footer,
    save,
    directions,
    saved
  }: Props = $props();

  const uid = $props.id();

  const place = $derived(openedPlaceOf($sheet));

  const unread = $derived(isUnread($sheet));

  const correctable = $derived(!(unread || isOutOfArea($sheet)));

  const address = $derived(addressOf($addressLine, place));
</script>

{#snippet local(name: string | undefined)}
  {#if name !== undefined}
    <p class="local">{m.place_sheet_local_name({ name })}</p>
  {/if}
{/snippet}

{#snippet unreadDetails()}
  <p class="unread">{m.place_unread_why()}</p>
{/snippet}

<div class="place" aria-live="polite">
  {#if place !== undefined}
    <BottomSheet
      subject={place.id}
      {lowerings}
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      {covered}
      {onClose}
      onHeight={onSheetHeight}
    >
      <section aria-labelledby="{uid}-name" {@attach closedWhenAsked(closings, onClose)}>
        <Floating>
          <div class="heading">
            <hgroup>
              <h2 id="{uid}-name">{place.name}</h2>
              <p>{typeOf(place, $typed)}</p>
              {@render local(localNameOf(place))}
            </hgroup>
            {@render saved?.(place)}
            {@render freshness?.()}
            {#if onShare !== undefined}
              <div class="share">
                <ShareButton
                  label={m.share_link()}
                  onclick={(): void => onShare({ title: place.name, at: place.coordinates, place: place.id })}
                />
              </div>
            {/if}
            <div class="close">
              <CloseButton label={m.place_sheet_close()} onclick={onClose} />
            </div>
          </div>
          <PlaceActions {place} {save} {directions} />
          {@render glance?.()}
          {@render photos?.(place.name)}
          {#if buttons !== undefined || (correct !== undefined && correctable)}
            <div class="secondary">
              {@render buttons?.()}
              {#if correctable}
                {@render correct?.()}
              {/if}
            </div>
          {/if}
          {@render secondary?.()}
          {@render first?.()}
          <PlaceSections {place} {address} {onCopy} {vibrate} hours={unread ? unreadDetails : hours} {reviews} />
          {#if isOutOfArea($sheet)}
            <p class="contrib">{m.place_out_of_area()}</p>
          {:else if correctable}
            {@render footer?.()}
          {/if}
        </Floating>
      </section>
    </BottomSheet>
  {:else if $sheet.status === 'missing' || $sheet.status === 'unread'}
    <BottomSheet
      subject="missing"
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      {onClose}
      onHeight={onSheetHeight}
    >
      <section aria-labelledby="{uid}-missing" {@attach closedWhenAsked(closings, onClose)}>
        <Floating>
          <div class="heading">
            <hgroup>
              <h2 id="{uid}-missing">{$sheet.status === 'missing' ? m.place_missing() : m.place_unread()}</h2>
              <p class="why">{$sheet.status === 'missing' ? m.place_missing_why() : m.place_unread_why()}</p>
            </hgroup>
            <div class="close">
              <CloseButton label={m.place_sheet_close()} onclick={onClose} />
            </div>
          </div>
        </Floating>
      </section>
    </BottomSheet>
  {/if}
</div>

<style>
  .place {
    position: absolute;
  }

  .place:empty {
    display: none;
  }

  section {
    inline-size: 100%;
  }

  section > :global(*) {
    display: grid;
    padding: var(--space-4);
    border-radius: var(--radius-l);
  }

  .heading {
    position: relative;
    padding-inline: 2.75rem;
    text-align: center;
  }

  h2 {
    margin: 0.125rem 0;
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.2;
    color: var(--text);
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  hgroup p {
    margin: 0;
    font-size: 0.9375rem;
    color: var(--text-muted);
  }

  hgroup p::first-letter {
    text-transform: uppercase;
  }

  hgroup .local {
    font-size: 0.8125rem;
  }

  hgroup .why {
    margin-block-start: var(--space-1);
    text-wrap: pretty;
  }

  .secondary {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin-block-start: 0.875rem;
  }

  .secondary:not(:has(button)) {
    display: none;
  }

  .secondary :global(button) {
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

  .contrib {
    margin: 0.875rem 0 3.25rem;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  .unread {
    margin: 0.875rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  .close {
    position: absolute;
    inset-block-start: var(--sheet-close-lift);
    inset-inline-end: calc(0.875rem - var(--sheet-gutter));
    z-index: 1;
  }

  .share {
    position: absolute;
    inset-block-start: var(--sheet-close-lift);
    inset-inline-start: calc(0.875rem - var(--sheet-gutter));
    z-index: 1;
  }

  .close :global(button)::after,
  .share :global(button)::after {
    position: absolute;
    inset: -0.375rem;
    content: "";
  }

  .close :global(button),
  .share :global(button) {
    position: relative;
  }
</style>
