<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import { longPress, type Vibrate } from '#libraries/design/long-press';
  import ShareButton from '#libraries/design/share-button.svelte';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/sheet-card.css';
  import '#libraries/design/tokens.css';
  import { getLocale } from '#i18n/runtime';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import { informationDay } from '../../../../ui/components/information-day.presenter';
  import type { Coordinates, InspectedSpot } from '../../domain/inspect-point';
  import type { SavableSpot } from '../../domain/savable-spot';
  import { savableIn, spotCardOf } from '../components/spot-card.presenter';

  type Props = {
    readonly spot: Observable<InspectedSpot>;
    readonly covered?: boolean;
    readonly onClose: () => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly onShare?: (shared: { readonly title: string; readonly at: Coordinates }) => void;
    readonly onCopy: (text: string) => void;
    readonly vibrate: Vibrate;
    readonly dateModified: string;
    readonly locale?: string;
    readonly directions?: Snippet<[destination: { readonly name: string; readonly coordinates: Coordinates }]>;
    readonly save?: Snippet<[place: SavableSpot]>;
    readonly saved?: Snippet<[place: SavableSpot]>;
  };

  const {
    spot,
    covered = false,
    onClose,
    onSheetHeight,
    closings = NEVER,
    onShare,
    onCopy,
    vibrate,
    dateModified,
    locale = getLocale(),
    directions,
    save,
    saved
  }: Props = $props();

  const uid = $props.id();

  const card = $derived(spotCardOf($spot, () => $addressLine));

  const savable = $derived(savableIn($spot, () => $addressLine));

  const date = $derived(informationDay(dateModified, locale));

  const copying = (address: string | undefined): ReturnType<typeof longPress> | undefined =>
    address === undefined ? undefined : longPress({ onPress: (): void => onCopy(address), vibrate });
</script>

<div class="spot" aria-live="polite">
  {#if card !== undefined}
    <BottomSheet
      subject={card.reportHref}
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      {covered}
      {onClose}
      onHeight={onSheetHeight}
    >
      <section class="sheet-card" aria-labelledby="{uid}-title" {@attach closedWhenAsked(closings, onClose)}>
        <Floating>
          <div class="sheet-card-heading">
            {#if onShare !== undefined}
              <ShareButton label={m.share_link()} onclick={(): void => onShare({ title: card.title, at: card.at })} />
            {/if}
            <hgroup class={{ address: card.address !== undefined }} {@attach copying(card.address)}>
              <h2 id="{uid}-title">{card.title}</h2>
              <p>{card.subtitle}</p>
            </hgroup>
            <CloseButton label={m.inspect_point_close()} onclick={onClose} />
          </div>
          {#if savable !== undefined}
            {@render saved?.(savable)}
          {/if}
          {#if directions !== undefined}
            <div class="actions" data-sheet-actions>
              {@render directions({ name: card.title, coordinates: card.at })}
              {#if savable !== undefined}
                {@render save?.(savable)}
              {/if}
            </div>
          {/if}
          <div class="sheet-secondary" data-sheet-actions={directions === undefined ? '' : undefined}>
            <a href={card.reportHref} rel="external"><WarningIcon />{m.inspect_point_report()}</a>
          </div>
          {#if card.outside}
            <p class="contribute">{m.place_out_of_area()}</p>
          {/if}
          <p class="contribute">
            {m.place_footer_date({ date })}
            {m.inspect_point_missing()}
            <a href={card.reportHref} rel="external">{m.inspect_point_report_on_openstreetmap()}</a>{m.inspect_point_free_map()}
          </p>
        </Floating>
      </section>
    </BottomSheet>
  {/if}
</div>

<style>
  .spot {
    position: absolute;
  }

  .spot:empty {
    display: none;
  }

  .address {
    user-select: none;
    -webkit-touch-callout: none;
  }

  .actions {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 0.375rem;
    margin-block-start: 0.875rem;
  }

  .contribute {
    margin: 0.875rem 0 0;
    font-size: 0.8125rem;
    line-height: var(--line-height-body);
    color: var(--text-muted);
  }

  .contribute:last-child {
    margin-block-end: 3.25rem;
  }

  .contribute a {
    display: inline;
    padding-block: 0.25rem;
    font-weight: var(--font-weight-strong);
    text-decoration: none;
  }
</style>
