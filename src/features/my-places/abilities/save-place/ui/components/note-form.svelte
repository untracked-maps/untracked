<script lang="ts">
  import '#libraries/design/sheet-choice.css';
  import '#libraries/design/sheet-form.css';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import { LONGEST_NOTE } from '../../../../domain/notes';

  type Props = {
    readonly note: string | undefined;
    readonly onNote: (note: string) => void;
  };

  const { note, onNote }: Props = $props();

  const uid = $props.id();

  type Submitting = SubmitEvent & { readonly currentTarget: HTMLFormElement };

  const written = (event: Submitting): void => onNote(String(new FormData(event.currentTarget).get('note')));
</script>

<form method="dialog" onsubmit={written}>
  <label class="sheet-choices-title" for="{uid}-note">{m.save_place_note()}</label>
  <p class="sheet-choices-help" id="{uid}-help">{m.save_place_note_help()}</p>
  <textarea
    class="sheet-input"
    id="{uid}-note"
    name="note"
    rows="3"
    maxlength={LONGEST_NOTE}
    value={note}
    aria-describedby="{uid}-help"
  ></textarea>
  <button type="submit" class="sheet-submit">{m.save_place_note_save()}</button>
</form>

<style>
  form {
    margin-block-start: var(--space-4);
  }

  label {
    display: block;
  }

  textarea {
    display: block;
    min-block-size: 5rem;
    padding-block: 0.6875rem;
    margin-block-start: 0.625rem;
    resize: vertical;
  }
</style>
