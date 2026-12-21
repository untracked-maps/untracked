<script lang="ts">
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import Floating from '#libraries/design/floating.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly icon: string;
    readonly onLater: () => void;
    readonly onInstall: () => void;
  };

  const { icon, onLater, onInstall }: Props = $props();

  const uid = $props.id();
</script>

<section aria-labelledby="{uid}-title" data-offers-install>
  <Floating>
    <img src={icon} alt="" width="44" height="44" />
    <div>
      <h2 id="{uid}-title">{m.install_reminder_title()}</h2>
      <p>{m.install_reminder_text()}</p>
    </div>
    <div class="actions">
      <Button onclick={onLater}>{m.install_reminder_later()}</Button>
      <Button tone="strong" onclick={onInstall}>{m.install_reminder_install()}</Button>
    </div>
  </Floating>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    inline-size: 100%;
    max-inline-size: 26rem;
  }

  section > :global(*) {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-l);
  }

  img {
    border-radius: var(--radius-m);
  }

  h2,
  p {
    margin: 0;
    text-wrap: balance;
  }

  h2 {
    font-size: var(--font-size-lead);
    color: var(--text);
  }

  p {
    margin-block-start: var(--space-1);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    grid-column: 1 / -1;
    gap: var(--space-2);
    justify-content: flex-end;
  }
</style>
