<script lang="ts">
  import BackLink from '#libraries/design/back-link.svelte';
  import { type Closable, closedWhenAsked } from '#libraries/design/closable';
  import '#libraries/design/sheet-title.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import BackupWindow from './backup-window.svelte';
  import { type Backup, type DataShown, type Transfer, titleOf } from './data-screen.presenter';
  import ImportWindow from './import-window.svelte';
  import RestoreWindow from './restore-window.svelte';
  import TransferWindow from './transfer-window.svelte';

  type Props = {
    readonly screen: DataShown;
    readonly transfer: Transfer | undefined;
    readonly backup: Backup | undefined;
    readonly closable: Closable;
    readonly onBack: () => void;
  };

  const { screen, transfer, backup, closable, onBack }: Props = $props();

  const uid = $props.id();

  const told = (): (() => void) => {
    const { onToggle } = closable;
    onToggle(true);
    return (): void => onToggle(false);
  };

  const focused = (title: HTMLElement): void => title.focus({ preventScroll: true });
</script>

<section aria-labelledby="{uid}-title" {@attach told} {@attach closedWhenAsked(closable.closings, onBack)}>
  {#if screen !== 'import'}
    <BackLink label={m.my_places_back()} text={m.my_places_title()} onclick={onBack} />
  {/if}
  <h2 id="{uid}-title" class="sheet-title" tabindex="-1" {@attach focused}>{titleOf(screen)}</h2>
  {#if screen === 'transfer' && transfer !== undefined}
    <TransferWindow link={transfer.link} onSend={transfer.onSend} />
  {:else if screen === 'backup' && backup !== undefined}
    <BackupWindow
      holdsPlaces={backup.holdsPlaces}
      backUp={backup.backUp}
      share={backup.share}
      onSaved={(): void => {
        onBack();
        backup.onSaved();
      }}
    />
  {:else if screen === 'restore' && backup !== undefined}
    <RestoreWindow restore={backup.restore} onRestored={onBack} />
  {:else if screen === 'import' && backup !== undefined}
    <ImportWindow importPlaces={backup.importPlaces} onImported={onBack} />
  {/if}
</section>

<style>
  section {
    display: grid;
    padding: 0 var(--sheet-gutter) var(--space-3);
  }

  h2:first-child {
    margin-block-start: 0;
    margin-inline-end: 2.5rem;
  }

  h2:focus {
    outline: none;
  }
</style>
