<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Colour } from '../../domain/colour';
  import type { Swatch } from '../../domain/position-colour';
  import { colourName, fromText } from './points.presenter';

  type Props = {
    readonly palette: readonly Swatch[];
    readonly chosen: Colour;
    readonly onChoose: (colour: Colour) => void;
  };

  const { palette, chosen, onChoose }: Props = $props();

  const uid = $props.id();
</script>

<fieldset aria-describedby="{uid}-help">
  <legend>{m.points_colour_title()}</legend>
  <p id="{uid}-help" class="help">{m.points_colour_help()}</p>
  <div class="swatches">
    {#each palette as { colour, level, from, unlocked } (colour)}
      <label class={[!unlocked && 'locked']}>
        <input
          type="radio"
          name="{uid}-colour"
          value={colour}
          checked={colour === chosen}
          disabled={!unlocked}
          onchange={(): void => onChoose(colour)}
        />
        <span class="disc" style:background={`var(--position-${colour})`} aria-hidden="true"></span>
        <span class="name">{colourName(level)}</span>
        {#if !unlocked}
          <span class="from">{fromText(from)}</span>
        {/if}
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {
    display: grid;
    gap: var(--space-2);
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    padding: 0;
    font-weight: var(--font-weight-strong);
  }

  .help {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
    gap: var(--space-2);
  }

  label {
    display: grid;
    gap: var(--space-1);
    justify-items: center;
    padding: var(--space-2) var(--space-1);
    font-size: var(--font-size-meta);
    text-align: center;
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: var(--radius-s);
  }

  label:has(:checked) {
    border-color: var(--accent);
  }

  label:has(:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .locked {
    cursor: default;
  }

  input {
    position: absolute;
    opacity: 0;
  }

  .disc {
    inline-size: 2rem;
    block-size: 2rem;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: var(--shadow-chip);
  }

  .locked .disc {
    opacity: 0.55;
  }

  .from {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }
</style>
