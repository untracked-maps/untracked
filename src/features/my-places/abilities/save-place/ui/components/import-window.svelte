<script lang="ts">
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { filesChosen } from './backup.presenter';

  type Answer = 'imported' | 'unreadable' | 'empty' | 'too large';

  type Props = {
    readonly importPlaces: (files: readonly File[]) => Observable<Answer>;
  };

  const { importPlaces }: Props = $props();

  const uid = $props.id();

  const TAKEOUT = 'https://takeout.google.com/';

  const TEXTS: Readonly<Record<Answer | 'reading', string>> = {
    reading: m.my_places_import_reading(),
    imported: '',
    unreadable: m.my_places_import_unreadable(),
    empty: m.my_places_import_empty(),
    'too large': m.my_places_import_too_large()
  };

  const answer = new BehaviorSubject<Answer | 'reading' | undefined>(undefined);

  const picked = (event: Event & { readonly currentTarget: HTMLInputElement }): void => {
    const files = filesChosen(event.currentTarget.files);
    const dialog = event.currentTarget.closest('dialog');
    event.currentTarget.value = '';
    if (files.length > 0) {
      answer.next('reading');
      importPlaces(files).subscribe((told) => {
        answer.next(told);
        if (told === 'imported') {
          dialog?.close();
        }
      });
    }
  };

  const choose = (): void => document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-files`)?.click();
</script>

<div class="import">
  <p>{m.my_places_import_hint()}</p>
  <ol>
    <li>
      {m.my_places_import_open()}
      <a href={TAKEOUT} target="_blank" rel="noopener noreferrer">{m.my_places_import_takeout()}</a>
      {m.my_places_import_untick()}
      <strong>{m.my_places_import_saved()}</strong>
      {m.my_places_import_saved_and()}
      <strong>{m.my_places_import_maps()}</strong>{m.my_places_import_ticked()}
    </li>
    <li>{m.my_places_import_export()}</li>
    <li>{m.my_places_import_download()}</li>
  </ol>
  <p class="local">{m.my_places_import_local()}</p>
  <input id="{uid}-files" class="files" type="file" accept=".zip, .csv, .json, application/zip" multiple onchange={picked} />
  <button type="button" class="main-action" onclick={choose} disabled={$answer === 'reading'}>
    {m.my_places_import_choose()}
  </button>
  <p class={['answer', $answer !== 'reading' && 'refused']} aria-live="polite">
    {$answer === undefined ? '' : TEXTS[$answer]}
  </p>
</div>

<style>
  .import {
    display: grid;
    gap: var(--space-2);
  }

  p,
  ol {
    margin: 0;
  }

  ol {
    display: grid;
    gap: var(--space-2);
    padding-inline-start: var(--space-4);
  }

  a {
    color: var(--accent);
  }

  .local {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .files {
    display: none;
  }

  .main-action {
    justify-self: start;
  }

  .answer:empty {
    display: none;
  }

  .answer {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .refused {
    color: var(--closed);
  }
</style>
