<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import type { ShortcutEdit } from '../../domain/keep-shortcuts';
  import type { WindowMode } from '../components/shortcuts.presenter';

  const loadShortcutForm = onceOnline(() => import('../components/shortcut-form.svelte'));

  type Props = {
    readonly id: string;
    readonly requests: Observable<WindowMode>;
    readonly onEdit: (edit: ShortcutEdit) => void;
    readonly closable?: Closable | undefined;
  };

  const { id, requests, onEdit, closable = NEVER_ASKED }: Props = $props();

  const asked: { mode: WindowMode } = $state({ mode: { kind: 'new' } });

  const open = new BehaviorSubject(false);

  const TITLES: Readonly<Record<WindowMode['kind'], () => string>> = {
    new: m.shortcuts_new_title,
    add: m.shortcuts_add_title,
    edit: m.shortcuts_edit_title
  };

  const told: Closable = $derived({
    onToggle: (opened: boolean): void => {
      closable.onToggle(opened);
      open.next(opened);
    },
    closings: closable.closings
  });

  const shown = (mode: WindowMode): void => {
    const dialog = document.querySelector(`#${CSS.escape(id)}`);
    if (dialog instanceof HTMLDialogElement && !dialog.open) {
      asked.mode = mode;
      dialog.showModal();
    }
  };

  $effect(() => {
    const subscription = requests.subscribe(shown);
    return (): void => subscription.unsubscribe();
  });
</script>

<DialogButton {id} trigger="none" title={TITLES[asked.mode.kind]()} closeLabel={m.shortcuts_close()} closable={told}>
  {#if $open}
    <OnDemand load={loadShortcutForm}>
      {#snippet children({ default: ShortcutForm })}
        <ShortcutForm mode={asked.mode} {onEdit} addressLine={$addressLine} />
      {/snippet}
    </OnDemand>
  {/if}
</DialogButton>
