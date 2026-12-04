<script lang="ts">
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';

  type Props = {
    readonly onMake: (name: string) => boolean;
    readonly closesDialog?: boolean;
  };

  const { onMake, closesDialog = false }: Props = $props();

  const uid = $props.id();

  const LONGEST_NAME = 40;

  type Submitting = SubmitEvent & { readonly currentTarget: HTMLFormElement };

  const made = (event: Submitting): void => {
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    if (name === '' || !closesDialog) {
      event.preventDefault();
    }
    if (name !== '' && onMake(name)) {
      event.currentTarget.reset();
    }
  };
</script>

<form method={closesDialog ? 'dialog' : undefined} onsubmit={made}>
  <label for="{uid}-name" class="label">{m.save_place_new_list_name()}</label>
  <input
    id="{uid}-name"
    name="name"
    type="text"
    maxlength={LONGEST_NAME}
    placeholder={m.save_place_new_list()}
    autocomplete="off"
  />
  <button type="submit" class="create">{m.save_place_create()}</button>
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
