<script lang="ts">
  import QrCode from '#libraries/design/qr-code.svelte';
  import '#libraries/design/sheet-form.css';
  import '#libraries/design/tokens.css';
  import { map, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import { isCoded, type TransferSent, transferSent } from './transfer.presenter';

  type Props = {
    readonly link: () => Observable<string | undefined>;
    readonly onSend: (sent: TransferSent) => void;
  };

  const { link, onSend }: Props = $props();

  const transfer: Observable<{ readonly link: string | undefined }> = $derived(
    link().pipe(map((written) => ({ link: written })))
  );
</script>

{#snippet ready(written: string)}
  <p class="sheet-hint">{m.my_places_transfer_hint()}</p>
  {#if isCoded(written)}
    <div class="code"><QrCode text={written} label={m.my_places_transfer_code()} /></div>
  {:else}
    <p>{m.my_places_transfer_too_long()}</p>
  {/if}
  <button type="button" class="sheet-submit" onclick={(): void => onSend(transferSent(written))}>
    {m.my_places_transfer_send()}
  </button>
  <p class="sheet-note"><WarningIcon />{m.my_places_transfer_warning()}</p>
{/snippet}

<div class="sheet-form" aria-live="polite">
  {#if $transfer === undefined}
    <p>{m.my_places_transfer_preparing()}</p>
  {:else if $transfer.link === undefined}
    <p>{m.my_places_transfer_empty()}</p>
  {:else}
    {@render ready($transfer.link)}
  {/if}
</div>

<style>
  .code {
    display: grid;
    justify-items: center;
    margin-block: 0.875rem 0.25rem;
  }
</style>
