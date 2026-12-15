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
      <path class="speaker" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {#if $voice === 'on'}
        <path class="sound" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      {:else}
        <path class="sound" d="m15.5 9.5 5 5m0-5-5 5" />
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
    background: rgb(43 45 49);
    border: 0;
    border-radius: var(--radius-full);
  }

  .voice:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .voice svg {
    inline-size: 1.5rem;
    block-size: 1.5rem;
  }

  .speaker {
    fill: currentcolor;
  }

  .sound {
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
