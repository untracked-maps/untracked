<script lang="ts">
  import '#libraries/design/tokens.css';
  import { BehaviorSubject } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly onMake: (name: string) => string | undefined;
    readonly closesDialog?: boolean;
    readonly renaming?: { readonly name: string; readonly label: string; readonly submit: string } | undefined;
  };

  const { onMake, closesDialog = false, renaming }: Props = $props();

  const uid = $props.id();

  const LONGEST_NAME = 40;

  type Submitting = SubmitEvent & { readonly currentTarget: HTMLFormElement };

  const refusal = new BehaviorSubject<string | undefined>(undefined);

  const made = (event: Submitting): void => {
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    const refused = name === '' ? m.save_place_name_missing() : onMake(name);
    if (refused !== undefined || !closesDialog) {
      event.preventDefault();
    }
    refusal.next(refused);
    if (refused === undefined && renaming === undefined) {
      event.currentTarget.reset();
    }
  };
</script>

<form method={closesDialog ? 'dialog' : undefined} onsubmit={made}>
  <label for="{uid}-name" class="label">{renaming?.label ?? m.save_place_new_list_name()}</label>
  <input
    id="{uid}-name"
    name="name"
    type="text"
    maxlength={LONGEST_NAME}
    value={renaming?.name}
    placeholder={renaming === undefined ? m.save_place_new_list() : undefined}
    autocomplete="off"
    aria-invalid={$refusal !== undefined}
    aria-describedby={$refusal === undefined ? undefined : `${uid}-refusal`}
    oninput={(): void => refusal.next(undefined)}
  />
  <button type="submit" class="create">{renaming?.submit ?? m.save_place_create()}</button>
  <p id="{uid}-refusal" class="refusal" aria-live="polite">{$refusal ?? ''}</p>
</form>

<style>
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-2);
    align-items: center;
    margin-block-start: var(--space-3);
  }

  .label {
    grid-column: 1 / -1;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  input {
    min-block-size: 2.75rem;
    padding: 0 var(--space-3);
    font: inherit;
    color: var(--text);
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-m);
  }

  .refusal {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .create {
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    cursor: pointer;
    background: var(--accent-strong);
    border: 0;
    border-radius: var(--radius-full);
  }
</style>
