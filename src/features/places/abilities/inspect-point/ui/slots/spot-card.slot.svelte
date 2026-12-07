<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import ButtonLink from '#libraries/design/button-link.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import { longPress, type Vibrate } from '#libraries/design/long-press';
  import ShareButton from '#libraries/design/share-button.svelte';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import '#libraries/design/sheet-card.css';
  import '#libraries/design/tokens.css';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import type { Coordinates, InspectedSpot } from '../../domain/inspect-point';
  import { spotCardOf } from '../components/spot-card.presenter';

  type Props = {
    readonly spot: Observable<InspectedSpot>;
    readonly onClose: () => void;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly onShare?: (shared: { readonly title: string; readonly at: Coordinates }) => void;
    readonly onCopy: (text: string) => void;
    readonly vibrate: Vibrate;
    readonly directions?: Snippet<[destination: { readonly name: string; readonly coordinates: Coordinates }]>;
  };

  const { spot, onClose, onSheetHeight, closings = NEVER, onShare, onCopy, vibrate, directions }: Props = $props();

  const uid = $props.id();

  const card = $derived(spotCardOf($spot, () => $addressLine));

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
          {#if directions !== undefined}
            <div class="actions" data-sheet-actions>
              {@render directions({ name: card.title, coordinates: card.at })}
            </div>
          {/if}
          <div data-sheet-actions={directions === undefined ? '' : undefined}>
            <ButtonLink href={card.reportHref} external tone="soft"><WarningIcon />{m.inspect_point_report()}</ButtonLink>
          </div>
          {#if card.outside}
            <p class="contribute">{m.place_out_of_area()}</p>
          {/if}
          <p class="contribute">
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
  }

  .contribute {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  a {
    font-weight: var(--font-weight-strong);
  }
</style>
