<script lang="ts">
  import '#libraries/design/sheet-form.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { filesChosen } from './backup.presenter';

  type Answer = 'imported' | 'unreadable' | 'empty' | 'too large';

  type Props = {
    readonly importPlaces: (files: readonly File[]) => Observable<Answer>;
    readonly onImported: () => void;
  };

  const { importPlaces, onImported }: Props = $props();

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
    event.currentTarget.value = '';
    if (files.length > 0) {
      answer.next('reading');
      importPlaces(files).subscribe((told) => {
        answer.next(told);
        if (told === 'imported') {
          onImported();
        }
      });
    }
  };

  const choose = (): void => document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-files`)?.click();
</script>

<div class="sheet-form">
  <p class="sheet-hint">{m.my_places_import_hint()}</p>
  <ol>
    <li>
      {m.my_places_import_open()}
      <a href={TAKEOUT} target="_blank" rel="noreferrer">{m.my_places_import_takeout()}</a>{m.my_places_import_untick()}
      <strong>{m.my_places_import_saved()}</strong>
      {m.my_places_import_saved_and()}
      <strong>{m.my_places_import_maps()}</strong>{m.my_places_import_ticked()}
    </li>
    <li>{m.my_places_import_export()}</li>
    <li>{m.my_places_import_download()}</li>
  </ol>
  <input id="{uid}-files" class="files" type="file" accept=".zip, .csv, .json, application/zip" multiple onchange={picked} />
  <button type="button" class="sheet-submit" onclick={choose} disabled={$answer === 'reading'}>
    {m.my_places_import_choose()}
  </button>
  <p class="local">{m.my_places_import_local()}</p>
  <p class={['sheet-answer', $answer === 'reading' && 'reading']} aria-live="polite">
    {$answer === undefined ? '' : TEXTS[$answer]}
  </p>
</div>

<style>
  ol {
    display: grid;
    gap: 0.625rem;
    padding-inline-start: 1.25rem;
    margin: 0.875rem 0 0;
    font-size: var(--font-size-body);
    line-height: 1.45;
  }

  a {
    color: var(--accent);
  }

  .files {
    display: none;
  }

  .sheet-submit {
    min-block-size: 3rem;
  }

  p.local {
    margin-block-start: 0.375rem;
    font-size: var(--font-size-small);
    line-height: 1.3;
  }

  p.local,
  p.reading {
    color: var(--text-muted);
  }
</style>
