<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/sheet-section.css';
  import '#libraries/design/tokens.css';
  import { longPress } from '#libraries/design/long-press';
  import type { SheetPlace } from '../../domain/open-place';
  import { callLink } from './place-contact.presenter';
  import { detailsShown, pagesOf } from './place-pages.presenter';

  type Props = {
    readonly place: SheetPlace;
    readonly address: string | undefined;
    readonly onCopy: (text: string) => void;
    readonly vibrate: (milliseconds: number) => void;
  };

  const { place, address, onCopy, vibrate }: Props = $props();

  const uid = $props.id();

  const pages = $derived(pagesOf(place));
</script>

{#if detailsShown(place, address)}
  <section class="sheet-section" aria-labelledby="{uid}-details">
    <h3 id="{uid}-details">{m.place_sheet_details()}</h3>
    <dl>
      {#if place.phone !== undefined}
        <div>
          <dt>{m.place_sheet_phone()}</dt>
          <dd><a href={callLink(place.phone)}>{place.phone}</a></dd>
        </div>
      {/if}
      {#each pages as { label, link, text } (label)}
        <div>
          <dt>{label}</dt>
          <dd><a href={link} target="_blank" rel="noopener">{text}</a></dd>
        </div>
      {/each}
      {#if address !== undefined}
        <div>
          <dt>{m.place_sheet_address()}</dt>
          <dd class="address" {@attach longPress({ onPress: (): void => onCopy(address), vibrate })}>{address}</dd>
        </div>
      {/if}
    </dl>
  </section>
{/if}

<style>
  dl {
    padding: 0 0.875rem;
    margin: 0;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  div {
    padding-block: 0.625rem;
  }

  div + div {
    border-block-start: 1px solid var(--line);
  }

  dt {
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  dd {
    margin: 0.125rem 0 0;
    font-size: 0.96875rem;
    color: var(--text);
    overflow-wrap: anywhere;
  }

  a {
    display: inline;
    padding-block: 0.25rem;
    color: var(--accent);
    text-decoration: none;
  }

  .address {
    user-select: none;
    -webkit-touch-callout: none;
  }
</style>
