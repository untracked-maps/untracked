<script lang="ts">
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, from, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';

  type Answer = 'restored' | 'protected' | 'wrong password' | 'not a backup';

  type Chosen = {
    readonly size: number;
    readonly content: () => Observable<string>;
    readonly password: string | undefined;
  };

  type Props = {
    readonly restore: (chosen: Chosen) => Observable<Answer>;
  };

  const { restore }: Props = $props();

  const uid = $props.id();

  const ANSWERS: Readonly<Record<Answer, string>> = {
    restored: '',
    protected: '',
    'wrong password': m.my_places_restore_wrong(),
    'not a backup': m.my_places_restore_refused()
  };

  const chosen = new BehaviorSubject<File | undefined>(undefined);

  const answer = new BehaviorSubject<Answer | 'reading' | undefined>(undefined);

  const asked = $derived($answer === 'protected' || $answer === 'wrong password');

  const read = (file: File, password: string | undefined, within: Element): void => {
    answer.next('reading');
    restore({ size: file.size, content: () => from(file.text()), password }).subscribe((given) => {
      answer.next(given);
      if (given === 'restored') {
        within.closest('dialog')?.close();
      }
    });
  };

  const picked = (event: Event & { readonly currentTarget: HTMLInputElement }): void => {
    const [file] = event.currentTarget.files ?? [];
    event.currentTarget.value = '';
    chosen.next(file);
    if (file !== undefined) {
      read(file, undefined, event.currentTarget);
    }
  };

  const unlocked = (event: SubmitEvent & { readonly currentTarget: HTMLFormElement }): void => {
    event.preventDefault();
    const file = chosen.getValue();
    if (file !== undefined) {
      read(file, String(new FormData(event.currentTarget).get('password')), event.currentTarget);
    }
  };
</script>

<div class="restore">
  <p>{m.my_places_restore_hint()}</p>
  <input id="{uid}-file" class="file" type="file" accept=".json, application/json" onchange={picked} />
  <button
    type="button"
    class="main-action"
    onclick={(): void => document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-file`)?.click()}
  >
    {m.my_places_restore_choose()}
  </button>
  {#if asked}
    <form onsubmit={unlocked}>
      <label class="label" for="{uid}-password">{m.my_places_restore_password()}</label>
      <input
        class="text-field"
        id="{uid}-password"
        name="password"
        type="password"
        autocomplete="current-password"
        aria-invalid={$answer === 'wrong password'}
        aria-describedby="{uid}-answer"
      />
      <button type="submit" class="main-action">{m.my_places_restore_submit()}</button>
    </form>
  {/if}
  <p id="{uid}-answer" class={['answer', $answer === 'reading' && 'reading']} aria-live="polite">
    {$answer === 'reading' ? m.my_places_transfer_preparing() : ANSWERS[$answer ?? 'restored']}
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
