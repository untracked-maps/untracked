<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import ShareButton from '#libraries/design/share-button.svelte';
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/sheet-card.css';
  import '#libraries/design/tokens.css';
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

{#snippet foot()}
  {#if isOutOfArea($sheet)}
    <p class="contrib">{m.place_out_of_area()}</p>
  {:else if correctable}
    {@render footer?.()}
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
      <section class="sheet-card" aria-labelledby="{uid}-name" {@attach closedWhenAsked(closings, onClose)}>
        <Floating>
          <div class="sheet-card-heading">
            {#if onShare !== undefined}
              <ShareButton
                label={m.share_link()}
                onclick={(): void => onShare({ title: place.name, at: place.coordinates, place: place.id })}
              />
            {/if}
            <hgroup>
              <h2 id="{uid}-name">{place.name}</h2>
              <p>{typeOf(place, $typed)}</p>
              {@render local(localNameOf(place))}
            </hgroup>
            <CloseButton label={m.place_sheet_close()} onclick={onClose} />
          </div>
          {@render saved?.(place)}
          {@render freshness?.()}
          <PlaceActions {place} {save} {directions} />
          {@render glance?.()}
          {@render photos?.(place.name)}
          {#if buttons !== undefined || (correct !== undefined && correctable)}
            <div class="sheet-secondary">
              {@render buttons?.()}
              {#if correctable}
                {@render correct?.()}
              {/if}
            </div>
          {/if}
          {@render secondary?.()}
          {@render first?.()}
          <PlaceSections {place} {address} {onCopy} {vibrate} hours={unread ? unreadDetails : hours} {reviews} footer={foot} />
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
      <section class="sheet-card" aria-labelledby="{uid}-missing" {@attach closedWhenAsked(closings, onClose)}>
        <Floating>
          <div class="sheet-card-heading">
            <hgroup>
              <h2 id="{uid}-missing">{$sheet.status === 'missing' ? m.place_missing() : m.place_unread()}</h2>
              <p class="why">{$sheet.status === 'missing' ? m.place_missing_why() : m.place_unread_why()}</p>
            </hgroup>
            <CloseButton label={m.place_sheet_close()} onclick={onClose} />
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

  hgroup p::first-letter {
    text-transform: uppercase;
  }

  hgroup .local {
    margin-block-start: 0.125rem;
    font-size: 0.8125rem;
  }

  hgroup .why {
    margin-block-start: var(--space-1);
    line-height: var(--line-height-body);
    text-wrap: pretty;
  }

  .sheet-secondary:not(:has(> :global(button))) {
    display: none;
  }

  .contrib {
    margin: 0.875rem 0 3.25rem;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  .contrib:has(~ :global(section)) {
    margin-block-end: 2.125rem;
  }

  .unread {
    margin: 0.875rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--text-muted);
  }
</style>
