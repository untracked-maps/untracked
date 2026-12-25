<script lang="ts">
  import '#libraries/design/sheet-form.css';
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

  const created = (event: SubmitEvent): void => {
    event.preventDefault();
    preparing.next(true);
    backUp(checked.password)
      .pipe(switchMap(saved))
      .subscribe((answer) => {
        preparing.next(false);
        if (answer === 'shared') {
          onSaved();
        }
      });
  };

  const typed =
    (field: BehaviorSubject<string>) =>
    (event: Event & { readonly currentTarget: HTMLInputElement }): void =>
      field.next(event.currentTarget.value);
</script>

<div class="sheet-form" aria-live="polite">
  {#if $held === undefined}
    <p>{m.my_places_transfer_preparing()}</p>
  {:else if !$held}
    <p>{m.my_places_backup_empty()}</p>
  {:else}
    <form class="sheet-form" onsubmit={created}>
      <p class="sheet-hint">{m.my_places_backup_holds()}</p>
      <label class="sheet-label" for="{uid}-password">{m.my_places_backup_password()}</label>
      <input
        class="sheet-input"
        id="{uid}-password"
        type="password"
        autocomplete="new-password"
        aria-describedby="{uid}-refusal {uid}-phrase"
        oninput={typed(password)}
      />
      <label class="sheet-label" for="{uid}-confirmation">{m.my_places_backup_confirm()}</label>
      <input
        class="sheet-input"
        id="{uid}-confirmation"
        type="password"
        autocomplete="new-password"
        aria-invalid={!checked.ready && checked.refusal !== undefined}
        aria-describedby="{uid}-refusal"
        oninput={typed(confirmation)}
      />
      <p id="{uid}-refusal" class="sheet-answer">{checked.ready ? '' : (checked.refusal ?? '')}</p>
      <p id="{uid}-phrase" class="sheet-note">{m.my_places_backup_phrase()}</p>
      <p class="sheet-note"><WarningIcon />{m.my_places_backup_warning()}</p>
      {#if $preparing}
        <p>{m.my_places_transfer_preparing()}</p>
      {:else}
        <button type="submit" class="sheet-submit" disabled={!checked.ready}>{m.my_places_backup_create()}</button>
      {/if}
    </form>
  {/if}
</div>
