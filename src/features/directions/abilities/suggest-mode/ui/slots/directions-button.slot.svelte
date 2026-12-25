<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { followed } from '#libraries/design/closable';
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/tokens.css';
  import type { Mode } from '../../../../domain/mode';
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Suggestion } from '../../domain/suggest-mode';
  import { type ButtonWords, buttonTextOf } from '../components/directions-button.presenter';

  type Props = {
    readonly suggestion: Observable<Suggestion>;
    readonly onOpen: (mode: Mode | undefined) => void;
    readonly focusings?: Observable<unknown>;
  };

  const { suggestion, onOpen, focusings = NEVER }: Props = $props();

  const byMode: Readonly<Record<Mode, () => string>> = {
    walk: m.directions_by_walk,
    bike: m.directions_by_bike,
    transit: m.directions_by_transit,
    car: m.directions_by_car
  };

  const words: ButtonWords = {
    minutes: (minutes) => m.directions_minutes({ minutes }),
    hours: (hours, minutes) => m.directions_hours({ heures: hours, minutes }),
    open: m.directions_open,
    about: (duration) => m.directions_about({ temps: duration }),
    by: (mode) => byMode[mode](),
    openBy: (by, duration) => m.directions_open_by({ mode: by, temps: duration })
  };

  const focused = (button: HTMLElement): void => button.focus();

  const text = $derived(buttonTextOf($suggestion, words));
</script>

<button
  type="button"
  class="sheet-action"
  aria-label={text.name}
  onclick={(): void => onOpen(text.mode)}
  {@attach followed(focusings, focused)}
>
  {#if text.mode === undefined}
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path class="sign" d="M12 2.8 21.2 12 12 21.2 2.8 12z" />
      <path class="arrow" d="M9.5 14.5v-2.2a1.5 1.5 0 0 1 1.5-1.5h4M13 8.8l2 2-2 2" />
    </svg>
  {:else}
    <ModePictogram mode={text.mode} />
  {/if}
  <span>{text.shown}</span>
</button>

<style>
  button {
    color: white;
    background: var(--accent-strong);
  }

  .sign {
    fill: currentcolor;
    stroke: none;
  }

  .arrow {
    stroke: var(--accent-strong);
    stroke-width: 2;
  }
</style>
