<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import type { Colour } from '../../domain/colour';
  import type { Earned } from '../../domain/earn-points';
  import { colourOf, paletteAt } from '../../domain/position-colour';
  import ColourSwatches from '../components/colour-swatches.svelte';
  import { levelThanks, reachedText } from '../components/points.presenter';

  type Props = {
    readonly opens: string;
    readonly levels: Observable<Earned>;
    readonly colour: Observable<Colour>;
    readonly onChoose: (colour: Colour) => void;
    readonly closable?: Closable;
  };

  const { opens, levels, colour, onChoose, closable = NEVER_ASKED }: Props = $props();

  const shown = new BehaviorSubject<Earned | undefined>(undefined);

  const choosing = new BehaviorSubject(false);

  $effect(() => {
    const opening = levels.subscribe((gain) => {
      shown.next(gain);
      choosing.next(false);
      const dialog = document.querySelector(`#${CSS.escape(opens)}`);
      if (dialog instanceof HTMLDialogElement && !dialog.open) {
        dialog.showModal();
      }
    });
    return (): void => opening.unsubscribe();
  });

  const reached = $derived($shown?.reached);
</script>

<DialogButton
  id={opens}
  title={reached === undefined ? '' : reachedText(reached)}
  closeLabel={m.points_close()}
  trigger="none"
  {closable}
>
  {#if $shown !== undefined && reached !== undefined}
    {#if $choosing}
      <ColourSwatches palette={paletteAt($shown.total)} chosen={$colour} {onChoose} />
    {:else}
      <div class="level">
        <span class="disc" style:background={`var(--position-${colourOf(reached)})`} aria-hidden="true"></span>
        <p>{levelThanks($shown.reviews)}</p>
        <p>{m.points_colour_unlocked()}</p>
        <div class="buttons">
          <button type="button" class="main-action" onclick={(): void => choosing.next(true)}>
            {m.points_choose_colour()}
          </button>
          <button type="button" class="quiet-action" commandfor={opens} command="close">{m.points_later()}</button>
        </div>
      </div>
    {/if}
  {/if}
</DialogButton>

<style>
  .level {
    display: grid;
    gap: var(--space-3);
    justify-items: center;
    text-align: center;
  }

  p {
    margin: 0;
  }

  .disc {
    inline-size: 3.5rem;
    block-size: 3.5rem;
    border: 4px solid white;
    border-radius: 50%;
    box-shadow: var(--shadow-chip);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    justify-content: center;
  }
</style>
