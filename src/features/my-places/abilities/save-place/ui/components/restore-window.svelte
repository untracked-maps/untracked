<script lang="ts">
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, from, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { fileChosen } from './backup.presenter';

  type Answer = 'restored' | 'protected' | 'wrong password' | 'not a backup';

  type Chosen = {
    readonly size: number;
    readonly content: () => Observable<string>;
    readonly password: string | undefined;
  };

  type Props = {
    readonly restore: (chosen: Chosen) => Observable<Answer>;
  };

  type Reading = {
    readonly file: File;
    readonly answer: Answer | 'reading';
  };

  const { restore }: Props = $props();

  const uid = $props.id();

  const TEXTS: Readonly<Record<Reading['answer'], string>> = {
    reading: m.my_places_transfer_preparing(),
    restored: '',
    protected: '',
    'wrong password': m.my_places_restore_wrong(),
    'not a backup': m.my_places_restore_refused()
  };

  const reading = new BehaviorSubject<Reading | undefined>(undefined);

  const read = (file: File, password: string | undefined, within: Element): void => {
    const dialog = within.closest('dialog');
    reading.next({ file, answer: 'reading' });
    restore({ size: file.size, content: () => from(file.text()), password }).subscribe((answer) => {
      reading.next({ file, answer });
      if (answer === 'restored') {
        dialog?.close();
      }
    });
  };

  const picked = (event: Event & { readonly currentTarget: HTMLInputElement }): void => {
    const file = fileChosen(event.currentTarget.files);
    if (file !== undefined) {
      read(file, undefined, event.currentTarget);
    }
    event.currentTarget.value = '';
  };

  const unlocked =
    (file: File) =>
    (event: SubmitEvent & { readonly currentTarget: HTMLFormElement }): void => {
      event.preventDefault();
      read(file, String(new FormData(event.currentTarget).get('password')), event.currentTarget);
    };

  const choose = (): void => document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-file`)?.click();
</script>

{#snippet unlocking(file: File, wrong: boolean)}
  <form onsubmit={unlocked(file)}>
    <label class="label" for="{uid}-password">{m.my_places_restore_password()}</label>
    <input
      class="text-field"
      id="{uid}-password"
      name="password"
      type="password"
      autocomplete="current-password"
      aria-invalid={wrong}
      aria-describedby="{uid}-answer"
    />
    <button type="submit" class="main-action">{m.my_places_restore_submit()}</button>
  </form>
{/snippet}

<div class="restore">
  <p>{m.my_places_restore_hint()}</p>
  <input id="{uid}-file" class="file" type="file" accept=".json, application/json" onchange={picked} />
  <button type="button" class="main-action" onclick={choose}>{m.my_places_restore_choose()}</button>
  {#if $reading?.answer === 'protected' || $reading?.answer === 'wrong password'}
    {@render unlocking($reading.file, $reading.answer === 'wrong password')}
  {/if}
  <p id="{uid}-answer" class={['answer', $reading?.answer === 'reading' && 'reading']} aria-live="polite">
    {$reading === undefined ? '' : TEXTS[$reading.answer]}
  </p>
</div>

<style>
  .restore,
  form {
    display: grid;
    gap: var(--space-2);
  }

  p {
    margin: 0;
  }

  .file {
    display: none;
  }

  .main-action {
    justify-self: start;
  }

  .label {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .answer {
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .reading {
    color: var(--text-muted);
  }

  .answer:empty {
    display: none;
  }
</style>
