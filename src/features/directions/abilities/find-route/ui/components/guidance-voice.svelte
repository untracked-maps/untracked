<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly voice: Observable<'none' | 'on' | 'off' | undefined>;
    readonly onVoice: ((on: boolean) => void) | undefined;
  };

  const { voice, onVoice }: Props = $props();
</script>

{#if $voice === 'on' || $voice === 'off'}
  <button
    type="button"
    class="voice"
    aria-pressed={$voice === 'on'}
    aria-label={m.guidance_voice()}
    title={$voice === 'on' ? m.guidance_voice_on() : m.guidance_voice_off()}
    onclick={(): void => onVoice?.($voice !== 'on')}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {#if $voice === 'on'}
        <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
      {:else}
        <path d="m16 9.5 5 5M21 9.5l-5 5" />
      {/if}
    </svg>
  </button>
{/if}

<style>
  .voice {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    padding: 0;
    color: inherit;
    cursor: pointer;
    background: rgb(255 255 255 / 12%);
    border: 0;
    border-radius: var(--radius-full);
  }

  .voice svg {
    inline-size: 1.5rem;
    block-size: 1.5rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
