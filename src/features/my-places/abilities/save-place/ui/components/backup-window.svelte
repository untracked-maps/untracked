<script lang="ts">
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, map, type Observable, of, switchMap } from 'rxjs';
  import { m } from '#i18n/messages';
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import { passwordChecked } from './backup.presenter';

  type Saved = 'shared' | 'cancelled' | 'refused';

  type Props = {
    readonly holdsPlaces: () => Observable<boolean>;
    readonly backUp: (password: string | undefined) => Observable<File | undefined>;
    readonly share: (file: File) => Observable<Saved>;
    readonly onSaved: () => void;
  };

  const { holdsPlaces, backUp, share, onSaved }: Props = $props();

  const uid = $props.id();

  const held: Observable<boolean> = $derived(holdsPlaces());

  const password = new BehaviorSubject('');

  const confirmation = new BehaviorSubject('');

  const preparing = new BehaviorSubject(false);

  const checked = $derived(passwordChecked($password, $confirmation));

  const downloaded = (file: File): Saved => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
    return 'shared';
  };

  const saved = (file: File | undefined): Observable<Saved> =>
    file === undefined
      ? of('cancelled')
      : share(file).pipe(map((answer): Saved => (answer === 'refused' ? downloaded(file) : answer)));

  const created = (event: SubmitEvent & { readonly currentTarget: HTMLFormElement }): void => {
    event.preventDefault();
    const dialog = event.currentTarget.closest('dialog');
    if (checked.ready) {
      preparing.next(true);
      backUp(checked.password)
        .pipe(switchMap(saved))
        .subscribe((answer) => {
          preparing.next(false);
          if (answer === 'shared') {
            dialog?.close();
            onSaved();
          }
        });
    }
  };

  const typed =
    (field: BehaviorSubject<string>) =>
    (event: Event & { readonly currentTarget: HTMLInputElement }): void =>
      field.next(event.currentTarget.value);
</script>

<div class="backup" aria-live="polite">
  {#if $held === undefined}
    <p>{m.my_places_transfer_preparing()}</p>
  {:else if !$held}
    <p>{m.my_places_backup_empty()}</p>
  {:else}
    <form onsubmit={created}>
      <p>{m.my_places_backup_holds()}</p>
      <label class="label" for="{uid}-password">{m.my_places_backup_password()}</label>
      <input
        class="text-field"
        id="{uid}-password"
        type="password"
        autocomplete="new-password"
        aria-describedby="{uid}-refusal {uid}-phrase"
        oninput={typed(password)}
      />
      <label class="label" for="{uid}-confirmation">{m.my_places_backup_confirm()}</label>
      <input
        class="text-field"
        id="{uid}-confirmation"
        type="password"
        autocomplete="new-password"
        aria-invalid={!checked.ready && checked.refusal !== undefined}
        aria-describedby="{uid}-refusal"
        oninput={typed(confirmation)}
      />
      <p id="{uid}-refusal" class="refusal">{checked.ready ? '' : (checked.refusal ?? '')}</p>
      <p id="{uid}-phrase" class="meta">{m.my_places_backup_phrase()}</p>
      <p class="warning"><WarningIcon />{m.my_places_backup_warning()}</p>
      {#if $preparing}
        <p>{m.my_places_transfer_preparing()}</p>
      {:else}
        <button type="submit" class="main-action" disabled={!checked.ready}>{m.my_places_backup_create()}</button>
      {/if}
    </form>
  {/if}
</div>

<style>
  .backup,
  form {
    display: grid;
    gap: var(--space-2);
  }

  p {
    margin: 0;
  }

  .label,
  .meta,
  .warning {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .refusal {
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .refusal:empty {
    display: none;
  }

  .warning {
    display: flex;
    gap: var(--space-2);
    align-items: start;
  }

  .main-action {
    justify-self: start;
  }
</style>
