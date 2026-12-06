<script lang="ts">
  import Button from '#libraries/design/button.svelte';
  import QrCode from '#libraries/design/qr-code.svelte';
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
  <p>{m.my_places_transfer_hint()}</p>
  {#if isCoded(written)}
    <QrCode text={written} label={m.my_places_transfer_code()} />
  {:else}
    <p>{m.my_places_transfer_too_long()}</p>
  {/if}
  <Button tone="strong" onclick={(): void => onSend(transferSent(written))}>{m.my_places_transfer_send()}</Button>
  <p class="warning"><WarningIcon />{m.my_places_transfer_warning()}</p>
{/snippet}

<div class="transfer" aria-live="polite">
  {#if $transfer === undefined}
    <p>{m.my_places_transfer_preparing()}</p>
  {:else if $transfer.link === undefined}
    <p>{m.my_places_transfer_empty()}</p>
  {:else}
    {@render ready($transfer.link)}
  {/if}
</div>

<style>
  .transfer {
    display: grid;
    gap: var(--space-3);
  }

  p {
    margin: 0;
  }

  .warning {
    display: flex;
    gap: var(--space-2);
    align-items: start;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
