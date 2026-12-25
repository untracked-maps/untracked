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
        <span class="place" aria-hidden="true"><span class="disc" style:background={`var(--position-${colour})`}></span></span>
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
    min-inline-size: 0;
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    padding: 0;
    font-size: var(--font-size-lead);
    font-weight: var(--font-weight-bold);
    line-height: 1.25;
  }

  .help {
    margin: 0.375rem 0 0.625rem;
    font-size: 0.875rem;
    line-height: 1.3;
    color: var(--text-muted);
  }

  .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(4.75rem, 1fr));
    gap: 0.625rem;
  }

  label {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    align-items: center;
    padding: 0.625rem 0.25rem 0.5rem;
    font-size: var(--font-size-small);
    line-height: 1.25;
    text-align: center;
    cursor: pointer;
    background: var(--surface-sunken);
    border: 2px solid transparent;
    border-radius: 1rem;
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

  .place {
    display: grid;
    place-items: center;
    inline-size: 2.375rem;
    block-size: 2.375rem;
    background: var(--surface);
    border-radius: 50%;
  }

  .disc {
    box-sizing: border-box;
    inline-size: 1.4375rem;
    block-size: 1.4375rem;
    border: 2.5px solid rgb(255 255 255);
    border-radius: 50%;
    box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
  }

  .locked .disc {
    opacity: 0.55;
  }

  .from {
    font-size: 0.6875rem;
    color: var(--text-muted);
  }
</style>
